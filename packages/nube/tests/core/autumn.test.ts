import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';

/**
 * Usage that Autumn counts. What stands in for Autumn here follows its documentation, and keeps what a batch
 * must never lose or count twice: who is registered, and which event was counted.
 */
import { autumnMeter } from '../../src/autumn';
import type { AutumnSettings } from '../../src/autumn';
import type { UsageEvent } from '../../src/core/execution/metering';
import { defineMeter } from '../../src/meter';

interface Env {
  AUTUMN_SECRET_KEY?: AutumnSettings['secretKey'];
}
const KEY = 'am_sk_test_invented';
const env: Env = { AUTUMN_SECRET_KEY: KEY };

/** One event, as Nube makes them. */
const createEvent = (id: string, subject = 'org_known', units = 1): UsageEvent<string> => ({
  specversion: '1.0',
  id,
  source: 'https://lookups.example.test',
  type: 'lookups',
  subject,
  time: '2026-12-21T10:00:00Z',
  datacontenttype: 'application/json',
  data: { value: units, operation: 'lookupRecords', requestId: 'req_1', properties: { source: 'registry' } },
});

/** Autumn for a test, which starts with one organization that has ten lookups left. */
const createAutumn = () => {
  const balances = new Map([['org_known', 10]]);
  const counted = new Set<string>();
  const asked: { path: string; key: string | null; version: string | null; body: Record<string, unknown> }[] =
    [];
  /** What it answers instead of counting for one organization, until the test takes it away. */
  const broken = new Map<string, Response>();
  const refuse = (status: number, code: string) => Response.json({ code, message: 'Invented.' }, { status });

  const answers: Record<string, (body: Record<string, unknown>) => Response> = {
    '/v1/customers.get_or_create': ({ customer_id: id }) => {
      balances.set(String(id), balances.get(String(id)) ?? 0);
      return Response.json({ id });
    },
    '/v1/balances.track': ({ customer_id: id, idempotency_key: key, value }) => {
      const balance = balances.get(String(id));
      if (balance === undefined) {
        return refuse(404, 'customer_not_found');
      }
      if (counted.has(String(key))) {
        return refuse(409, 'duplicate_idempotency_key');
      }
      counted.add(String(key));
      balances.set(String(id), balance - Number(value));
      return Response.json({ customer_id: id, value, balance: { remaining: balance - Number(value) } });
    },
    '/v1/balances.check': ({ customer_id: id, required_balance: needed }) => {
      const remaining = balances.get(String(id));
      return remaining === undefined
        ? refuse(404, 'customer_not_found')
        : Response.json({
            allowed: remaining >= Number(needed),
            customer_id: id,
            balance: { remaining, usage: 3 },
          });
    },
  };
  const answer = async (request: Request): Promise<Response> => {
    const path = new URL(request.url).pathname;
    const body = (await request.json()) as Record<string, unknown>;
    const { headers } = request;
    asked.push({ path, key: headers.get('authorization'), version: headers.get('x-api-version'), body });
    return broken.get(String(body.customer_id))?.clone() ?? answers[path]?.(body) ?? refuse(404, 'not_found');
  };
  return { asked, balances, broken, refuse, answer };
};

let autumn = createAutumn();
beforeEach(() => {
  autumn = createAutumn();
  spyOn(globalThis, 'fetch').mockImplementation(
    (async (input: RequestInfo | URL, init?: RequestInit) =>
      await autumn.answer(new Request(input, init))) as typeof fetch,
  );
});
afterEach(() => {
  (globalThis.fetch as unknown as ReturnType<typeof spyOn>).mockRestore();
});

const meter = defineMeter({
  features: ['lookups'],
  ...autumnMeter((bound: Env) => ({
    secretKey: bound.AUTUMN_SECRET_KEY,
    properties: { integration: 'invented' },
  })),
});

describe('usage that Autumn counts', () => {
  it('spends each event from the balance of its organization, and says what it was', async () => {
    await meter.send([createEvent('event_1', 'org_known', 3)], env);
    expect(autumn.asked).toStrictEqual([
      {
        path: '/v1/balances.track',
        key: `Bearer ${KEY}`,
        version: '2.8.0',
        body: {
          customer_id: 'org_known',
          feature_id: 'lookups',
          value: 3,
          timestamp: Temporal.Instant.from('2026-12-21T10:00:00Z').epochMilliseconds,
          idempotency_key: 'org_known:event_1',
          overage_behavior: 'overflow',
          async: false,
          properties: { source: 'registry', integration: 'invented', operation: 'lookupRecords' },
        },
      },
    ]);
    expect(autumn.balances.get('org_known')).toBe(7);
  });

  it('counts an event once, however many times its batch is delivered', async () => {
    const batch = [createEvent('event_1'), createEvent('event_2')];
    await meter.send(batch, env);
    await meter.send([...batch, createEvent('event_3')], env);
    expect(autumn.balances.get('org_known')).toBe(7);
  });

  it('registers an organization Autumn does not know, and counts what it used', async () => {
    await meter.send([createEvent('event_1', 'org_new'), createEvent('event_2', 'org_new')], env);
    expect(autumn.balances.get('org_new')).toBe(-2);
  });

  it('counts the others when one cannot be counted, and fails so that the batch is sent again', async () => {
    autumn.broken.set('org_broken', new Response(null, { status: 500 }));
    const batch = [createEvent('event_1', 'org_broken'), createEvent('event_2')];
    const failure = await meter.send(batch, env).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(AggregateError);
    expect(String(failure)).toBe('AggregateError: Autumn did not count 1 of 2 events.');
    expect(autumn.balances.get('org_known')).toBe(9);

    autumn.broken.clear();
    await meter.send(batch, env);
    expect([autumn.balances.get('org_broken'), autumn.balances.get('org_known')]).toStrictEqual([-1, 9]);
  });

  it('takes no other conflict for an event counted before', async () => {
    autumn.broken.set('org_known', autumn.refuse(409, 'another_conflict'));
    await expect(meter.send([createEvent('event_1')], env)).rejects.toThrow(
      'Autumn did not count 1 of 1 events.',
    );
  });

  it('reads the key from a Secrets Store, and is off in an environment without one', async () => {
    await meter.send([createEvent('event_1')], {
      AUTUMN_SECRET_KEY: { get: () => Promise.resolve('am_sk_stored') },
    });
    expect(autumn.asked[0]?.key).toBe('Bearer am_sk_stored');
    const isOn = meter.enabled as (bound: Env) => boolean;
    expect([isOn(env), isOn({})]).toStrictEqual([true, false]);
  });

  it('says which key is empty instead of asking without one', async () => {
    await expect(meter.send([createEvent('event_1')], { AUTUMN_SECRET_KEY: '' })).rejects.toThrow(
      'autumnMeter: secretKey answered no secret.',
    );
    expect(autumn.asked).toStrictEqual([]);
  });
});

describe('the balance Autumn keeps', () => {
  const ask = async (organizationId: string, units: number) =>
    await meter.check?.(
      { organizationId, feature: 'lookups', value: units, operation: 'lookupRecords' },
      env,
    );

  it('says whether an organization can spend, and what it has left', async () => {
    expect(await ask('org_known', 10)).toStrictEqual({ allowed: true, balance: 10 });
    expect(await ask('org_known', 11)).toStrictEqual({ allowed: false, balance: 10 });
  });

  it('registers an organization Autumn does not know before it answers for it', async () => {
    expect(await ask('org_new', 1)).toStrictEqual({ allowed: false, balance: 0 });
    expect(autumn.balances.has('org_new')).toBe(true);
  });

  it('decides nothing by an answer that says nothing', async () => {
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    autumn.broken.set('org_known', Response.json({ balance: null }));
    await expect(ask('org_known', 1)).rejects.toThrow('unreadable 200 undeclared');
    logged.mockRestore();
  });
});

describe('the settings of autumnMeter', () => {
  it('refuses one it does not have', () => {
    // @ts-expect-error: the key is `secretKey`.
    const misspelled = autumnMeter((bound: Env) => ({ secretKey: bound.AUTUMN_SECRET_KEY, propertys: {} }));
    expect(() => (misspelled.enabled as (bound: Env) => boolean)(env)).toThrow('propertys');
  });
});
