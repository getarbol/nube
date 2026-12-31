import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import { t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { createOpenApi } from '../../src/core/documents/openapi';
import { defineErrors, standardErrors } from '../../src/core/errors/errors';
import { err, ok } from '../../src/core/errors/result';
import type { MeterConfig, OperationMeterInput, UsageEvent } from '../../src/core/execution/metering';
/**
 * Metering: a billable call becomes CloudEvents usage events after its answer: its operation's declared
 * `meter` and what its handler tracks with `usage.track()`. By default every event of the call goes to `send`
 * in one batch inside `waitUntil`. With a queue, the consumer retries with the same event ids. The meter's
 * `check` runs before a call that asks it and refuses with `USAGE_LIMIT_REACHED`.
 */
import { readInstant } from '../../src/core/internal/clock';
import { delay } from '../../src/core/internal/wait';
import { observeThrough } from '../../src/core/observability/telemetry';
import type { BackgroundContext, SpanAttributes } from '../../src/core/observability/telemetry';
import { mcp } from '../../src/mcp';
import { defineMeter, deliverUsage } from '../../src/meter';
import type { UsageMessage } from '../../src/meter';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://lookups.example.test';
const SCOPE = 'lookups:records:read';
const TOKEN = 'reader-token-0123456789';

type QueueBinding = {
  send: (body: unknown, options?: unknown) => Promise<unknown>;
  sendBatch: (messages: { body: unknown }[]) => Promise<unknown>;
};
type Env = { NUBE_USAGE?: QueueBinding };

/** Background work, as a Worker's `waitUntil` keeps it, that a test can wait for. */
const backgroundWork = () => {
  const pending: Promise<unknown>[] = [];
  const background: BackgroundContext = { waitUntil: (promise) => pending.push(promise) };
  return {
    background,
    settled: async () => {
      // Usage is built on a timer after the answer: let it run, then wait for every send.
      await delay(5);
      await Promise.all(pending);
    },
  };
};

/** A `send` that keeps each batch it receives. */
const provider = () => {
  const batches: UsageEvent<string>[][] = [];
  const send = vi.fn(async (events: UsageEvent<string>[]) => {
    batches.push(events);
  });
  return { batches, send, sent: () => batches.flat() };
};

/** A queue binding that keeps each body it is sent. */
const memoryQueue = () => {
  const sent: UsageEvent<string>[] = [];
  const queue: QueueBinding = {
    send: (body) => {
      sent.push(body as UsageEvent<string>);
      return Promise.resolve();
    },
    sendBatch: (messages) => {
      sent.push(...messages.map(({ body }) => body as UsageEvent<string>));
      return Promise.resolve();
    },
  };
  return { sent, queue };
};

/** The queue `meter: { queue: true }` gives the lookup service. */
const QUEUE = { binding: 'NUBE_USAGE', name: 'lookups-usage' };

/** The declared meter of the lookup operation, unless a test gives another. */
const lookupMeter = (balanceCheck?: true | ((input: { ids: string[] }) => number)) => ({
  feature: 'lookups',
  value: (output: { found: number }) => output.found,
  when: (output: { found: number }) => output.found > 0,
  properties: () => ({ region: 'eu' }),
  ...(balanceCheck === undefined ? {} : { check: balanceCheck }),
});

/** A lookup service that meters its calls as `meter` says. */
const application = (
  meter: Partial<MeterConfig<Env>> = {},
  declared: OperationMeterInput<{ found: number }, { ids: string[] }> = lookupMeter(),
) =>
  registerOperation(
    nube<Env>({
      name: 'lookups',
      namespace: 'lookups',
      title: 'Lookups',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
      meter: { features: ['lookups', 'ai_tokens'], send: async () => {}, ...meter },
    }),
    'lookupRecords',
    {
      scope: SCOPE,
      title: 'Look up records',
      description: 'Look up records by id.',
      effect: 'read',
      input: t.Object({ ids: t.Array(t.String(), { maxItems: 10 }) }, { additionalProperties: false }),
      output: t.Object({ found: t.Number() }, { additionalProperties: false }),
      http: { method: 'POST', path: '/v1/lookups' },
      mcp: { name: 'lookup_records', idempotent: true },
      openapi: true,
      meter: declared,
    },
    async (context, { ids }) => {
      if (ids.includes('model')) {
        context.usage.track('ai_tokens', { value: 1520, properties: { model: 'small' } });
      }
      if (ids.includes('tokens')) {
        context.usage.track('ai_tokens', 300);
        context.usage.track('ai_tokens', 200);
      }
      if (ids.includes('boom')) {
        return err(standardErrors.upstreamUnavailable.create());
      }
      if (ids.includes('unlisted')) {
        context.usage.track('pages' as 'lookups');
      }
      if (ids.includes('ask')) {
        const verdict = await context.usage.check('ai_tokens', 900);
        return ok({ found: verdict.allowed ? (verdict.balance ?? 1) : -1 });
      }
      return ok({ found: ids.length });
    },
  ).build();

/** The handler of a metered application, whose verifier admits TOKEN for org_1. */
const metered = (
  meter: Partial<MeterConfig<Env>> = {},
  declared?: OperationMeterInput<{ found: number }, { ids: string[] }>,
) =>
  createTestHandler(application(meter, declared), {
    verify: async (token) =>
      token === TOKEN ? { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: SCOPE } : null,
  });

/** A lookup of `ids`, sent with TOKEN. */
const lookup = (ids: string[]) =>
  new Request(`${ORIGIN}/v1/lookups`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${TOKEN}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ ids }),
  });

/** A queue message that records how it was settled. */
const message = (body: unknown) => {
  const settled: string[] = [];
  const entry: UsageMessage = { body, ack: () => settled.push('ack'), retry: () => settled.push('retry') };
  return { entry, settled };
};

describe('meter', () => {
  it('sends one CloudEvents usage event to send after a billable answer', async () => {
    const { batches, send } = provider();
    const dispatch = metered({ send });
    const { background, settled } = backgroundWork();
    const response = await dispatch(lookup(['a', 'b', 'c']), {}, background);
    expect(response.status).toBe(200);
    await settled();
    expect(batches).toHaveLength(1);
    const [event] = batches[0] ?? [];
    expect(event).toMatchObject({
      specversion: '1.0',
      source: ORIGIN,
      type: 'lookups',
      subject: 'org_1',
      datacontenttype: 'application/json',
      data: {
        value: 3,
        operation: 'lookupRecords',
        requestId: response.headers.get('x-request-id'),
        properties: { region: 'eu' },
      },
    });
    expect(event?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/v);
    expect(readInstant(event?.time ?? '')).toBeDefined();
    expect(send).toHaveBeenCalledWith(batches[0], {});
  });

  it("sends every event of a call in one batch: the declared meter, then the handler's", async () => {
    const { batches, send } = provider();
    const dispatch = metered({ send });
    const { background, settled } = backgroundWork();
    await dispatch(lookup(['tokens']), {}, background);
    await settled();
    expect(batches).toHaveLength(1);
    expect(batches[0]?.map((event) => [event.type, event.data.value])).toEqual([
      ['lookups', 1],
      ['ai_tokens', 300],
      ['ai_tokens', 200],
    ]);
  });

  it('takes a feature name alone for one unit per successful call', async () => {
    const { sent, send } = provider();
    const dispatch = metered({ send }, 'lookups');
    const { background, settled } = backgroundWork();
    await dispatch(lookup(['a', 'b']), {}, background);
    await settled();
    expect(sent().map((event) => [event.type, event.data.value])).toEqual([['lookups', 1]]);
  });

  it('gives repeated calls in one MCP request distinct event ids', async () => {
    const { sent, send } = provider();
    const dispatch = createTestHandler(application({ send }), {
      transports: [mcp({ scope: false })],
      verify: async () => ({ sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: SCOPE }),
    });
    const { background, settled } = backgroundWork();
    const batch = [1, 2].map((id) => ({
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: { name: 'lookup_records', arguments: { ids: ['model'] } },
    }));
    const request = new Request(`${ORIGIN}/mcp`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${TOKEN}`,
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify(batch),
    });
    const response = await dispatch(request, {}, background);
    expect(response.status).toBe(200);
    await response.text();
    await settled();
    const events = sent();
    expect(events).toHaveLength(4);
    expect(new Set(events.map(({ data }) => data.requestId)).size).toBe(1);
    expect(new Set(events.map(({ id }) => id)).size).toBe(4);
  });

  it("sends a handler's usage whatever the call answers, and nothing a failure or `when` declines", async () => {
    const { sent, send } = provider();
    const dispatch = metered({ send });
    const { background, settled } = backgroundWork();
    expect((await dispatch(lookup(['boom']), {}, background)).status).toBe(503);
    expect((await dispatch(lookup([]), {}, background)).status).toBe(200);
    expect((await dispatch(lookup(['boom', 'model']), {}, background)).status).toBe(503);
    await settled();
    expect(sent().map((event) => event.type)).toEqual(['ai_tokens']);
  });

  it('sends nothing and allows every call while the meter is off', async () => {
    const { send } = provider();
    const balanceCheck = vi.fn(async () => ({ allowed: false }));
    const dispatch = metered(
      { send, check: balanceCheck, enabled: (env: Env) => env.NUBE_USAGE !== undefined },
      lookupMeter(true),
    );
    const { background, settled } = backgroundWork();
    expect((await dispatch(lookup(['a']), {}, background)).status).toBe(200);
    await settled();
    expect(send).not.toHaveBeenCalled();
    expect(balanceCheck).not.toHaveBeenCalled();
  });

  it('sends once without a queue, and logs the ids of what it could not send', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let calls = 0;
    const down = metered({
      send: async () => {
        calls += 1;
        throw new Error('provider down');
      },
    });
    const { background, settled } = backgroundWork();
    expect((await down(lookup(['a']), {}, background)).status).toBe(200);
    await settled();
    expect(calls).toBe(1);
    const logged = errors.mock.calls.flat().join('\n');
    expect(logged).toContain('nube.meter.delivery_failed');
    expect(logged).toMatch(/"ids":\["[0-9a-f\-]{36}"\]/v);
    errors.mockRestore();
  });

  it("enqueues a call's events in one batch when the env binds the meter's queue", async () => {
    const { send } = provider();
    const { sent, queue } = memoryQueue();
    const sendBatch = vi.spyOn(queue, 'sendBatch');
    const dispatch = metered({ send, queue: QUEUE });
    const { background, settled } = backgroundWork();
    await dispatch(lookup(['model']), { NUBE_USAGE: queue }, background);
    await settled();
    expect(sendBatch).toHaveBeenCalledTimes(1);
    expect(sent.map((event) => event.type)).toEqual(['lookups', 'ai_tokens']);
    expect(send).not.toHaveBeenCalled();
    const messages = sent.map((event) => message(structuredClone(event)).entry);
    const delivery = { queue: QUEUE.name, messages };
    await deliverUsage(delivery, {}, { send });
    await deliverUsage(delivery, {}, { send });
    expect(send).toHaveBeenNthCalledWith(1, sent, {});
    expect(send).toHaveBeenNthCalledWith(2, sent, {});
  });

  it('sends after the response when the env does not bind the queue, and logs a queue that refuses', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { sent, send } = provider();
    const dispatch = metered({ send, queue: QUEUE });
    const { background, settled } = backgroundWork();
    await dispatch(lookup(['a']), {}, background);
    const refusing: QueueBinding = {
      send: async () => {
        throw new Error('queue unavailable');
      },
      sendBatch: vi.fn(async () => {
        throw new Error('queue unavailable');
      }),
    };
    await dispatch(lookup(['b']), { NUBE_USAGE: refusing }, background);
    await settled();
    expect(refusing.sendBatch).toHaveBeenCalledTimes(1);
    expect(sent()).toHaveLength(1);
    const logged = errors.mock.calls.flat().join('\n');
    expect(logged).toContain('nube.meter.enqueue_failed');
    expect(logged).toMatch(/"ids":\["[0-9a-f\-]{36}"/v);
    errors.mockRestore();
  });

  it('refuses a feature the project does not list', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { send } = provider();
    const dispatch = metered({ send });
    const { background, settled } = backgroundWork();
    expect((await dispatch(lookup(['unlisted']), {}, background)).status).toBe(500);
    await settled();
    expect(send).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('asks check before the call runs and answers 402 when it refuses', async () => {
    const balanceCheck = vi.fn(async () => ({ allowed: false, balance: 0 }));
    const { send } = provider();
    const dispatch = metered(
      { send, check: balanceCheck },
      lookupMeter((input) => input.ids.length * 10),
    );
    const { background, settled } = backgroundWork();
    // `model` makes the handler track usage: nothing sent shows it never ran.
    const response = await dispatch(lookup(['model', 'b']), {}, background);
    expect(response.status).toBe(402);
    expect(await response.json()).toMatchObject({ code: 'USAGE_LIMIT_REACHED', retryable: false });
    expect(balanceCheck).toHaveBeenCalledWith(
      { organizationId: 'org_1', feature: 'lookups', value: 20, operation: 'lookupRecords' },
      {},
    );
    await settled();
    expect(send).not.toHaveBeenCalled();
  });

  it('lets the call run when check allows it', async () => {
    const dispatch = metered({ check: async () => ({ allowed: true }) }, lookupMeter(true));
    expect((await dispatch(lookup(['a']), {}, backgroundWork().background)).status).toBe(200);
  });

  it('follows onCheckError when check fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const failing = async (): Promise<never> => {
      throw new Error('provider down');
    };
    const allowing = metered({ check: failing }, lookupMeter(true));
    expect((await allowing(lookup(['a']), {}, backgroundWork().background)).status).toBe(200);
    const denying = metered({ check: failing, onCheckError: 'deny' }, lookupMeter(true));
    expect((await denying(lookup(['a']), {}, backgroundWork().background)).status).toBe(402);
    expect(errors.mock.calls.flat().join('\n')).toContain('nube.meter.check_failed');
    errors.mockRestore();
  });

  it('follows onCheckError when check outlasts three seconds', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const deadline = new AbortController();
    deadline.abort(new DOMException('The operation timed out.', 'TimeoutError'));
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal);
    const slow = async () => {
      await delay(60_000);
      return { allowed: true };
    };
    const denying = metered({ check: slow, onCheckError: 'deny' }, lookupMeter(true));
    expect((await denying(lookup(['a']), {}, backgroundWork().background)).status).toBe(402);
    expect(timeout).toHaveBeenCalledWith(3000);
    expect(errors.mock.calls.flat().join('\n')).toContain('nube.meter.check_failed');
    timeout.mockRestore();
    errors.mockRestore();
  });

  it("answers a handler's usage.check with the verdict and balance", async () => {
    const balanceCheck = vi.fn(async () => ({ allowed: true, balance: 41 }));
    const dispatch = metered({ check: balanceCheck });
    const response = await dispatch(lookup(['ask']), {}, backgroundWork().background);
    expect(await response.json()).toEqual({ found: 41 });
    expect(balanceCheck).toHaveBeenCalledWith(
      { organizationId: 'org_1', feature: 'ai_tokens', value: 900, operation: 'lookupRecords' },
      {},
    );
  });

  it('documents 402 only for an operation that meters its calls', () => {
    const document = createOpenApi(application()) as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>;
    };
    expect(document.paths['/v1/lookups']?.post?.responses).toHaveProperty('402');
    const plain = registerOperation(
      nube<Env>({
        name: 'plain',
        namespace: 'plain',
        title: 'Plain',
        version: '1',
        origin: ORIGIN,
        tokens: { audience: `${ORIGIN}/mcp` },
        errors: defineErrors({}),
      }),
      'ping',
      {
        scope: 'plain:ping:read',
        title: 'Ping',
        description: 'Answer.',
        effect: 'read',
        input: t.Object({}, { additionalProperties: false }),
        output: t.Object({}, { additionalProperties: false }),
        http: { method: 'GET', path: '/v1/ping' },
        openapi: true,
      },
      async () => ok({}),
    ).build();
    const unmetered = createOpenApi(plain) as typeof document;
    expect(unmetered.paths['/v1/ping']?.get?.responses).not.toHaveProperty('402');
  });

  it('refuses a meter without send, a check it lacks, an unlisted feature or a bad option', () => {
    expect(() => application({ send: undefined as never })).toThrow(/send as a function/v);
    expect(() => application({}, lookupMeter(true))).toThrow(/state check in meter\.ts/v);
    expect(() => application({ features: ['ai_tokens'] })).toThrow(/not one meter\.ts lists/v);
    expect(() => application({}, 'pages')).toThrow(/not one meter\.ts lists/v);
    expect(() => application({ onCheckError: 'maybe' as 'deny' })).toThrow(/onCheckError as allow or deny/v);
    expect(() => application({ queue: { binding: 'NUBE_USAGE' } as never })).toThrow(
      /queue as \{ binding, name \}/v,
    );
  });
});

/** A usage event as the queue holds it. */
const queued = (id: string, subject = 'org_1'): UsageEvent<string> => ({
  specversion: '1.0',
  id,
  source: ORIGIN,
  type: 'lookups',
  subject,
  time: '2026-12-21T10:00:00.000Z',
  datacontenttype: 'application/json',
  data: { value: 2, operation: 'lookupRecords', requestId: 'req_1' },
});

describe('how usage is checked', () => {
  /** Observes as a Worker does: each span with what it says, and the lines `vp dev` prints. */
  const observed = () => {
    const spans: { name: string; said: SpanAttributes }[] = [];
    const lines = vi.spyOn(console, 'info').mockImplementation(() => {});
    observeThrough({
      development: true,
      enterSpan: (name, work, attributes) => {
        spans.push({ name, said: { ...attributes } });
        return work();
      },
      annotateSpan: ({ attributes }) => {
        const [usage] = spans.filter(({ name }) => name.endsWith(' usage')).slice(-1);
        Object.assign(usage?.said ?? {}, attributes);
      },
      recordException: () => {},
    });
    return {
      usage: () => spans.filter(({ name }) => name.endsWith(' usage')),
      printed: () => lines.mock.calls.flat().map((line) => String(line).replace(/\d+ ms$/v, 'N ms')),
    };
  };

  // What an earlier test left in the background ends unobserved.
  beforeEach(async () => await delay(5));
  afterEach(() => {
    observeThrough(undefined);
    vi.restoreAllMocks();
  });

  it('shows what a call sent in a span and a line, by feature', async () => {
    const { usage, printed } = observed();
    const { background, settled } = backgroundWork();
    await metered({ send: async () => {} })(lookup(['model']), {}, background);
    await settled();
    expect(usage()).toEqual([
      {
        name: 'send usage',
        said: {
          'usage.events': 2,
          'usage.lookups': 1,
          'usage.ai_tokens': 1520,
          'usage.sent': 2,
          'nube.outcome': 'success',
        },
      },
    ]);
    expect(printed()).toContain('send usage lookups 1, ai_tokens 1520  ok  N ms');
  });

  it('shows the hand-over to the queue and the send of its consumer', async () => {
    const { usage, printed } = observed();
    const { sent, queue } = memoryQueue();
    const { background, settled } = backgroundWork();
    await metered({ queue: QUEUE })(lookup(['a', 'b']), { NUBE_USAGE: queue }, background);
    await settled();
    const messages = sent.map((event) => message(event).entry);
    await deliverUsage({ queue: QUEUE.name, messages }, {}, { send: async () => {}, onEvent: () => null });
    expect(usage().map(({ name, said }) => [name, said['usage.lookups'], said['usage.sent']])).toEqual([
      ['queue usage', 2, 1],
      ['send usage', 2, 0],
    ]);
    expect(printed().filter((line) => line.includes('usage'))).toEqual([
      'queue usage lookups 2  ok  N ms',
      'send usage lookups 2  ok  N ms',
    ]);
  });

  it('marks what the provider refused as failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { usage, printed } = observed();
    const refused = message(queued('a'));
    const send = async () => {
      throw new Error('provider down');
    };
    await deliverUsage({ queue: QUEUE.name, messages: [refused.entry] }, {}, { send });
    expect(usage()[0]?.said).toMatchObject({ 'usage.sent': 0, 'nube.outcome': 'failure' });
    expect(printed()).toEqual(['send usage lookups 2  failed  N ms']);
    expect(refused.settled).toEqual(['retry']);
  });
});

describe('usage consumer', () => {
  it('runs onEvent on each event, sends the batch and acknowledges every message', async () => {
    const first = message(queued('a'));
    const dropped = message(queued('b', 'org_internal'));
    const send = vi.fn(async () => {});
    await deliverUsage(
      { queue: 'usage', messages: [first.entry, dropped.entry] },
      { CUSTOMERS: 'kv' },
      {
        onEvent: (usage) => (usage.subject === 'org_internal' ? null : { ...usage, subject: 'cus_1' }),
        send,
      },
    );
    expect(send).toHaveBeenCalledWith([{ ...queued('a'), subject: 'cus_1' }], { CUSTOMERS: 'kv' });
    expect(first.settled).toEqual(['ack']);
    expect(dropped.settled).toEqual(['ack']);
  });

  it('retries the whole batch when send rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const first = message(queued('a'));
    const second = message(queued('b'));
    await deliverUsage(
      { queue: 'usage', messages: [first.entry, second.entry] },
      {},
      {
        send: async () => {
          throw new Error('provider down');
        },
      },
    );
    expect(first.settled).toEqual(['retry']);
    expect(second.settled).toEqual(['retry']);
    expect(errors.mock.calls.flat().join('\n')).toContain('nube.meter.delivery_failed');
    errors.mockRestore();
  });

  it('retries a body that is not a usage event on its own', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const good = message(queued('a'));
    const bad = message({ hello: 'world' });
    const send = vi.fn(async () => {});
    await deliverUsage({ queue: 'usage', messages: [good.entry, bad.entry] }, {}, { send });
    expect(send).toHaveBeenCalledWith([queued('a')], {});
    expect(good.settled).toEqual(['ack']);
    expect(bad.settled).toEqual(['retry']);
    errors.mockRestore();
  });
});

describe('defineMeter', () => {
  it('takes features, enabled, send, onEvent, check and onCheckError alone', () => {
    const meter = defineMeter({ features: ['lookups', 'ai_tokens'], send: async () => {} });
    expect(meter.features).toEqual(['lookups', 'ai_tokens']);
    expect(() => defineMeter({ send: async () => {}, binding: 'USAGE' } as never)).toThrow(
      /does not take binding/v,
    );
    expect(() => defineMeter({} as never)).toThrow(/send forwards usage/v);
    expect(() => defineMeter({ send: async () => {}, check: 'yes' } as never)).toThrow(
      /check is a function/v,
    );
    expect(() => defineMeter({ send: async () => {}, features: ['2fast'] })).toThrow(/features are names/v);
    expect(() => defineMeter({ send: async () => {}, enabled: 'on' } as never)).toThrow(
      /enabled is a boolean/v,
    );
  });

  it('types the features it lists', () => {
    const meter = defineMeter({ features: ['lookups'], send: async () => {} });
    // @ts-expect-error -- a feature the meter does not list.
    const unlisted: NonNullable<typeof meter.features>[number] = 'pages';
    expect(unlisted).toBe<unknown>('pages');
    // A meter typed by its features fits an application's meter, as the generated base.ts joins them.
    const joined: MeterConfig<Env> = {
      ...defineMeter<Env, 'lookups'>({ features: ['lookups'], send: async () => {} }),
      queue: QUEUE,
    };
    expect(joined.queue).toBe(QUEUE);
  });
});
