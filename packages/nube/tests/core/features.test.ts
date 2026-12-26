/**
 * Features an organization has turned on: `defineFeatures` names them as an enum and says where the answer
 * comes from, an operation `requires` them and a handler asks `features.has`. `resolve` runs at most once per
 * request and only when something needs it; a missing feature answers `FEATURE_NOT_ENABLED` before the handler
 * runs, and a resolution that fails or outlasts three seconds fails the call closed. MCP lists only the tools
 * whose features are enabled, and the documents say what each operation requires.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { ok, t } from '../../src';
import { bindRoute, bindTool } from '../../src/bind';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineHandler, defineTool } from '../../src/core/application/handler';
import type { OperationShape } from '../../src/core/application/manifest';
import { createOpenApi } from '../../src/core/documents/openapi';
import { operationDocs } from '../../src/core/documents/operation-docs';
import { defineErrors } from '../../src/core/errors/errors';
import { defineFeatures, fromClaims } from '../../src/core/execution/features';
import type { FeatureResolver } from '../../src/core/execution/features';
import { delay } from '../../src/core/internal/wait';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://calendar.example.test';
const EVENTS_READ = 'calendar:events:read';
const USE = 'calendar:mcp:use';
const Empty = t.Object({}, { additionalProperties: false });

/** The claims each synthetic token stands for: the second organization has the calendar sync and analytics. */
const tokens: Record<string, Record<string, unknown>> = {
  'basic-token': {
    sub: 'user_1',
    client_id: 'client_app',
    org_id: 'org_basic',
    scope: `${USE} ${EVENTS_READ}`,
  },
  'plus-token': {
    sub: 'user_2',
    client_id: 'client_app',
    org_id: 'org_plus',
    scope: `${USE} ${EVENTS_READ}`,
    entitlements: ['calendar-sync'],
    feature_flags: ['analytics', 'calendar-sync'],
  },
};

/** How often each handler ran. */
const runs = { syncEvents: vi.fn(), weeklyReport: vi.fn() };

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  runs.syncEvents.mockClear();
  runs.weeklyReport.mockClear();
});

/** The calendar's features, answered by `resolve`. */
const calendarFeatures = (resolve: FeatureResolver<unknown> = fromClaims) =>
  defineFeatures({
    features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync', EXPORTS: 'exports' },
    resolve,
  });

/**
 * A calendar service: `syncEvents` requires the calendar sync, `exportReport` requires the sync and exports,
 * `weeklyReport` asks `features.has` itself and `listEvents` requires nothing.
 */
const application = (resolve?: FeatureResolver<unknown>) => {
  const Feature = calendarFeatures(resolve);
  const base = nube<Record<string, string>>({
    name: 'calendar',
    namespace: 'calendar',
    title: 'Calendar',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({}),
    features: Feature,
  });
  const withSyncEvents = registerOperation(
    base,
    'syncEvents',
    {
      scope: EVENTS_READ,
      title: 'Sync events',
      description: 'Sync the events of the connected calendar.',
      effect: 'write',
      requires: [Feature.CALENDAR_SYNC],
      input: Empty,
      output: t.Object({ synced: t.Boolean() }, { additionalProperties: false }),
      http: { method: 'POST', path: '/v1/events/sync' },
      openapi: true,
      mcp: { name: 'sync_events', idempotent: false },
    },
    async () => {
      runs.syncEvents();
      return ok({ synced: true });
    }
  );
  const withExportReport = registerOperation(
    withSyncEvents,
    'exportReport',
    {
      scope: EVENTS_READ,
      title: 'Export a report',
      description: 'Export the synced events as a report.',
      effect: 'read',
      requires: [Feature.CALENDAR_SYNC, Feature.EXPORTS],
      input: Empty,
      output: Empty,
      http: { method: 'GET', path: '/v1/reports/export' },
    },
    async () => ok({})
  );
  const withWeeklyReport = registerOperation(
    withExportReport,
    'weeklyReport',
    {
      scope: EVENTS_READ,
      title: 'Weekly report',
      description: 'Summarize the week, with charts when analytics is enabled.',
      effect: 'read',
      input: Empty,
      output: t.Object({ charts: t.Boolean(), again: t.Boolean() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/reports/weekly' },
    },
    async ({ features }) => {
      runs.weeklyReport();
      const charts = await features.has(Feature.ANALYTICS);
      const again = await features.has(Feature.CALENDAR_SYNC);
      return ok({ charts, again });
    }
  );
  const withListEvents = registerOperation(
    withWeeklyReport,
    'listEvents',
    {
      scope: EVENTS_READ,
      title: 'List events',
      description: 'List the events.',
      effect: 'read',
      input: Empty,
      output: Empty,
      http: { method: 'GET', path: '/v1/events' },
      mcp: { name: 'list_events', idempotent: true },
    },
    async () => ok({})
  );
  return withListEvents.build();
};

/** The service's HTTP and MCP handler, with features answered by `resolve`. */
const handler = (resolve?: FeatureResolver<unknown>) =>
  createTestHandler(application(resolve), {
    transports: [mcp()],
    verify: async (token) => tokens[token] ?? null,
  });

/** One request as `token`. */
const call = (method: string, path: string, token: string): Request =>
  new Request(`${ORIGIN}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(method === 'GET' ? {} : { 'content-type': 'application/json' }),
    },
    ...(method === 'GET' ? {} : { body: '{}' }),
  });

/** One JSON-RPC message to `/mcp` as `token`. */
const rpc = (method: string, params: Record<string, unknown>, token: string): Request =>
  new Request(`${ORIGIN}/mcp`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });

/** The JSON-RPC result of an MCP response, whether written as JSON or as a Server-Sent Event. */
const rpcResult = async (response: Response): Promise<Record<string, unknown>> => {
  const text = await response.text();
  const json = response.headers.get('content-type')?.includes('text/event-stream')
    ? (text
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice('data:'.length).trim())
        .at(-1) ?? 'null')
    : text;
  const message = JSON.parse(json) as { result: Record<string, unknown> };
  return message.result;
};

/** The tool names a `tools/list` result lists. */
const toolNames = (listing: Record<string, unknown>): string[] =>
  (listing.tools as { name: string }[]).map(({ name }) => name).toSorted();

describe('defineFeatures', () => {
  it('names each slug as a frozen enum and keeps its definition out of its keys', () => {
    const Feature = calendarFeatures();
    expect(Feature.CALENDAR_SYNC).toBe('calendar-sync');
    expect(Object.keys(Feature)).toEqual(['ANALYTICS', 'CALENDAR_SYNC', 'EXPORTS']);
    expect(Object.isFrozen(Feature)).toBe(true);
    expect(JSON.stringify(Feature)).toBe(
      '{"ANALYTICS":"analytics","CALENDAR_SYNC":"calendar-sync","EXPORTS":"exports"}'
    );
  });

  it('refuses a malformed definition, saying what to write', () => {
    const define = (config: unknown) => () => defineFeatures(config as never);
    expect(define({ features: { calendarSync: 'calendar-sync' }, resolve: fromClaims })).toThrow(
      'calendarSync is not UPPER_SNAKE_CASE; name it like CALENDAR_SYNC.'
    );
    expect(define({ features: { SYNC: 'calendar sync' }, resolve: fromClaims })).toThrow(
      'SYNC is "calendar sync"; a slug is'
    );
    expect(define({ features: { SYNC: 'sync', OTHER: 'sync' }, resolve: fromClaims })).toThrow(
      'OTHER repeats sync; give each feature its own slug.'
    );
    expect(define({ features: {}, resolve: fromClaims })).toThrow('name at least one feature');
    expect(define({ features: { SYNC: 'sync' } })).toThrow('resolve answers the slugs');
    expect(define({ features: { SYNC: 'sync' }, resolve: fromClaims, flags: [] })).toThrow(
      'defineFeatures does not take flags. It takes features, resolve.'
    );
    expect(define({ features: { SYNC: 'plan:sync.v2' }, resolve: fromClaims })).not.toThrow();
  });
});

describe('fromClaims', () => {
  it('answers the union of the entitlements and feature_flags string lists', () => {
    const enabled = fromClaims({
      claims: { entitlements: ['calendar-sync', 7], feature_flags: ['analytics', 'calendar-sync'] },
    });
    expect(enabled).toEqual(['calendar-sync', 'analytics']);
    expect(fromClaims({ claims: { entitlements: 'calendar-sync' } })).toEqual([]);
    expect(fromClaims({ claims: {} })).toEqual([]);
  });
});

describe('requires over HTTP', () => {
  it('refuses an organization without the feature with 403 FEATURE_NOT_ENABLED, before the handler', async () => {
    const response = await handler()(call('POST', '/v1/events/sync', 'basic-token'), {});
    expect(response.status).toBe(403);
    const problem = (await response.json()) as Record<string, unknown>;
    expect(problem).toMatchObject({
      code: 'FEATURE_NOT_ENABLED',
      status: 403,
      retryable: false,
      features: ['calendar-sync'],
    });
    expect(String(problem.detail)).toContain('An administrator of the organization can enable them');
    expect(runs.syncEvents).not.toHaveBeenCalled();
  });

  it('runs the handler for an organization that has the feature', async () => {
    const response = await handler()(call('POST', '/v1/events/sync', 'plus-token'), {});
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ synced: true });
    expect(runs.syncEvents).toHaveBeenCalledOnce();
  });

  it('needs every feature of a list, and names the missing ones', async () => {
    const response = await handler()(call('GET', '/v1/reports/export', 'plus-token'), {});
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ features: ['exports'] });
  });

  it('answers features.has in a handler, resolving once per request', async () => {
    const resolve = vi.fn(fromClaims);
    const plus = await handler(resolve)(call('GET', '/v1/reports/weekly', 'plus-token'), {});
    expect(await plus.json()).toEqual({ charts: true, again: true });
    expect(resolve).toHaveBeenCalledOnce();
    expect(resolve.mock.calls[0]?.[0]).toMatchObject({
      principal: { organizationId: 'org_plus', actorId: 'user_2' },
      features: ['analytics', 'calendar-sync', 'exports'],
    });
    const basic = await handler(resolve)(call('GET', '/v1/reports/weekly', 'basic-token'), {});
    expect(await basic.json()).toEqual({ charts: false, again: false });
    expect(resolve).toHaveBeenCalledTimes(2);
  });

  it('never resolves for an operation that requires nothing and asks nothing', async () => {
    const resolve = vi.fn(fromClaims);
    const response = await handler(resolve)(call('GET', '/v1/events', 'plus-token'), {});
    expect(response.status).toBe(200);
    expect(resolve).not.toHaveBeenCalled();
  });

  it('ignores a slug the application does not declare', async () => {
    const response = await handler(() => ['calendar-sync-beta'])(
      call('POST', '/v1/events/sync', 'plus-token'),
      {}
    );
    expect(response.status).toBe(403);
  });

  it('fails closed with 503 UPSTREAM_UNAVAILABLE when resolve throws or answers no list, logging no claims', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const logged = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const thrown = await handler(() => {
      throw new Error('flag service down: org_plus');
    })(call('POST', '/v1/events/sync', 'plus-token'), {});
    expect(thrown.status).toBe(503);
    expect(await thrown.json()).toMatchObject({ code: 'UPSTREAM_UNAVAILABLE', retryable: true });
    const malformed = await handler(() => 'calendar-sync' as never)(
      call('POST', '/v1/events/sync', 'plus-token'),
      {}
    );
    expect(malformed.status).toBe(503);
    expect(runs.syncEvents).not.toHaveBeenCalled();
    const lines = logged.mock.calls.map(([line]) => String(line));
    const failures = lines.filter((line) => line.includes('nube.features.resolve_failed'));
    expect(failures).toHaveLength(2);
    expect(JSON.parse(failures[0] ?? '{}')).toMatchObject({ reason: 'error', error: 'Error' });
    expect(JSON.parse(failures[1] ?? '{}')).toMatchObject({ reason: 'invalid_answer' });
    for (const line of failures) {
      expect(line).not.toContain('org_plus');
      expect(line).not.toContain('calendar-sync');
    }
  });

  it('fails closed with 504 UPSTREAM_TIMEOUT when resolve outlasts three seconds', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    // AbortSignal.timeout(3000) is the deadline; this one aborts when the test says the time is up.
    const deadline = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal);
    let received: AbortSignal | undefined;
    const slow = async ({ signal }: { signal: AbortSignal }) => {
      received = signal;
      await delay(60_000, signal);
      return ['calendar-sync'];
    };
    const pending = handler(slow)(call('POST', '/v1/events/sync', 'plus-token'), {});
    const early = await Promise.race([pending, delay(20).then(() => 'still waiting')]);
    expect(early).toBe('still waiting');
    expect(timeout).toHaveBeenCalledWith(3000);
    expect(received).toBe(deadline.signal);
    deadline.abort(new DOMException('The operation timed out.', 'TimeoutError'));
    const response = await pending;
    expect(response.status).toBe(504);
    expect(await response.json()).toMatchObject({ code: 'UPSTREAM_TIMEOUT', retryable: true });
  });
});

describe('requires over MCP', () => {
  it('lists only the tools whose features the organization has enabled', async () => {
    const basic = await rpcResult(await handler()(rpc('tools/list', {}, 'basic-token'), {}));
    expect(toolNames(basic)).toEqual(['list_events']);
    const plus = await rpcResult(await handler()(rpc('tools/list', {}, 'plus-token'), {}));
    expect(toolNames(plus)).toEqual(['list_events', 'sync_events']);
  });

  it('hides the tools that need features when resolve fails, and lists the rest', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing = handler(() => {
      throw new TypeError('lookup failed');
    });
    const listed = await rpcResult(await failing(rpc('tools/list', {}, 'plus-token'), {}));
    expect(toolNames(listed)).toEqual(['list_events']);
  });

  it('answers a call to a tool whose feature is off with FEATURE_NOT_ENABLED as a tool error', async () => {
    const response = await handler()(
      rpc('tools/call', { name: 'sync_events', arguments: {} }, 'basic-token'),
      {}
    );
    const outcome = (await rpcResult(response)) as { isError?: boolean; content: { text: string }[] };
    expect(outcome.isError).toBe(true);
    expect(JSON.parse(outcome.content[0]?.text ?? '{}')).toMatchObject({
      code: 'FEATURE_NOT_ENABLED',
      data: { features: ['calendar-sync'] },
    });
    expect(runs.syncEvents).not.toHaveBeenCalled();
  });
});

describe('one tool name for two operations', () => {
  const Feature = calendarFeatures();
  const booking = {
    scope: EVENTS_READ,
    title: 'Create a booking',
    description: 'Create a booking.',
    effect: 'write' as const,
    output: t.Object({ from: t.String() }, { additionalProperties: false }),
  };
  const Room = t.Object(
    { room: t.String({ maxLength: 20, description: 'The room.' }) },
    { additionalProperties: false }
  );
  const name = 'create_booking';
  /** An application with one tool for each of these declarations, all of the same name. */
  const named = (tools: { requires?: string[]; unless?: string }[], features = Feature) => {
    const base = nube<Record<string, string>>({
      name: 'calendar',
      namespace: 'calendar',
      title: 'Calendar',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
      features,
    });
    let built = base;
    for (const [index, { requires, unless }] of tools.entries()) {
      built = registerOperation(
        built,
        `book${index}`,
        {
          ...booking,
          input: requires ? Room : Empty,
          ...(requires ? { requires } : {}),
          mcp: { name, idempotent: false, ...(unless ? { unless } : {}) },
        },
        async () => ok({ from: `book${index}` })
      ) as unknown as typeof base;
    }
    return built.build();
  };
  const pair = [{ unless: 'calendar-sync' }, { requires: ['calendar-sync'] }];
  const served = (tools: typeof pair, features?: typeof Feature) =>
    createTestHandler(named(tools, features), {
      transports: [mcp()],
      verify: async (token) => tokens[token] ?? null,
    });
  const outcomeOf = async (dispatch: ReturnType<typeof served>, token: string, args = {}) => {
    const response = await dispatch(rpc('tools/call', { name, arguments: args }, token), {});
    return JSON.stringify(await rpcResult(response));
  };

  it('lists and calls the one each organization is offered', async () => {
    const dispatch = served(pair);
    for (const [token, field] of [
      ['basic-token', undefined],
      ['plus-token', 'room'],
    ] as const) {
      const listed = await rpcResult(await dispatch(rpc('tools/list', {}, token), {}));
      const [tool, ...others] = listed.tools as { inputSchema: { properties?: object } }[];
      expect(others).toEqual([]);
      expect(Object.keys(tool?.inputSchema.properties ?? {})).toEqual(field ? [field] : []);
    }
    expect(await outcomeOf(dispatch, 'basic-token')).toContain('book0');
    expect(await outcomeOf(dispatch, 'plus-token', { room: 'A' })).toContain('book1');
    expect(await outcomeOf(dispatch, 'plus-token')).toContain('INVALID_INPUT');
  });

  it('offers and runs neither while nobody can say which', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const failing = calendarFeatures(() => {
      throw new Error('flag service down');
    });
    const dispatch = served(pair, failing);
    expect(toolNames(await rpcResult(await dispatch(rpc('tools/list', {}, 'plus-token'), {})))).toEqual([]);
    expect(await outcomeOf(dispatch, 'plus-token', { room: 'A' })).toContain('UPSTREAM_UNAVAILABLE');
  });

  it('does not know a tool its organization is not offered, when no other has its name', async () => {
    const response = await served([{ unless: 'calendar-sync' }])(
      rpc('tools/call', { name, arguments: {} }, 'plus-token'),
      {}
    );
    expect(await response.text()).toContain('Tool not found');
  });

  it('is declared by a route and by a tool alike', () => {
    const base = nube<Record<string, string>>({
      name: 'calendar',
      namespace: 'calendar',
      title: 'Calendar',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
      features: Feature,
    });
    const contract = { description: 'Create a booking.', handler: () => ({}) };
    const asRoute = bindRoute(
      base,
      defineHandler({ ...contract, permissions: false, mcp: { name, unless: Feature.ANALYTICS } }),
      { method: 'POST', path: '/v1/bookings', name: 'createBooking' }
    );
    const asTool = bindTool(
      base,
      defineTool({ ...contract, effect: 'write', unless: Feature.ANALYTICS }),
      'create-booking'
    );
    for (const bound of [asRoute, asTool]) {
      const [operation] = Object.values<OperationShape>(bound.definition.operations);
      expect(operation?.mcp).toEqual({ name, idempotent: false, unless: 'analytics' });
    }
  });

  it('refuses two tools an organization could be offered together', () => {
    expect(() => named(pair)).not.toThrow();
    for (const tools of [
      [{}, {}],
      [{}, { requires: ['calendar-sync'] }],
      [{ unless: 'analytics' }, { requires: ['calendar-sync'] }],
      [{ unless: 'analytics' }, { unless: 'calendar-sync' }],
      [...pair, { requires: ['analytics'] }],
    ]) {
      expect(() => named(tools)).toThrow('another operation is the MCP tool create_booking');
    }
    expect(() => named([{ unless: 'rooms' }])).toThrow('which features.ts does not declare');
    expect(() => named([{ requires: ['analytics'], unless: 'analytics' }])).toThrow('nobody would be');
  });
});

describe('requires in the documents', () => {
  it('documents FEATURE_NOT_ENABLED and x-requires for an operation that requires features alone', () => {
    const document = createOpenApi(application()) as {
      paths: Record<string, Record<string, Record<string, unknown>>>;
      components: { schemas: Record<string, unknown> };
    };
    const sync = document.paths['/v1/events/sync']?.post ?? {};
    expect(sync['x-requires']).toEqual(['calendar-sync']);
    expect(JSON.stringify(sync.responses)).toContain('FeatureNotEnabledProblem');
    expect(document.components.schemas).toHaveProperty('FeatureNotEnabledProblem');
  });

  it('states the required features in the operation Markdown', () => {
    const docs = operationDocs(application(), '/api', (operation: OperationShape) => Boolean(operation.http));
    const page = String((docs as Record<string, string>)['/operations/exportReport.md']);
    expect(page).toContain('Features required');
    expect(page).toContain('calendar-sync and exports');
    expect(page).toContain('FEATURE_NOT_ENABLED');
    expect(docs['/llms.txt']).toContain('Requires the features calendar-sync and exports.');
    const weekly = String((docs as Record<string, string>)['/operations/weeklyReport.md']);
    expect(weekly).not.toContain('Features required');
    expect(weekly).not.toContain('FEATURE_NOT_ENABLED');
  });
});

describe('requires at build', () => {
  /** An application whose one operation requires `requires`, with `features` when given. */
  const build = (requires: unknown, features?: ReturnType<typeof calendarFeatures>) => () =>
    registerOperation(
      nube<Record<string, string>>({
        name: 'calendar',
        namespace: 'calendar',
        title: 'Calendar',
        version: '1',
        origin: ORIGIN,
        tokens: { audience: `${ORIGIN}/mcp` },
        errors: defineErrors({}),
        ...(features ? { features } : {}),
      }),
      'syncEvents',
      {
        scope: EVENTS_READ,
        title: 'Sync events',
        description: 'Sync the events.',
        effect: 'write',
        requires: requires as readonly string[],
        input: Empty,
        output: Empty,
        http: { method: 'POST', path: '/v1/events/sync' },
      },
      async () => ok({})
    ).build();

  it('refuses requires when the application declares no features', () => {
    expect(build(['calendar-sync'])).toThrow(
      'Operation "syncEvents" requires "calendar-sync", but the application declares no features: add features.ts with `export const Feature = defineFeatures({ features, resolve })`.'
    );
  });

  it('refuses a feature features.ts does not declare, naming the declared ones', () => {
    expect(build(['calendar-push'], calendarFeatures())).toThrow(
      'Operation "syncEvents" requires "calendar-push", which features.ts does not declare; the declared features are analytics, calendar-sync, exports.'
    );
  });

  it('refuses an empty, repeated or malformed list', () => {
    const Feature = calendarFeatures();
    for (const requires of [[], ['calendar-sync', 'calendar-sync'], [7], 'calendar-sync']) {
      expect(build(requires, Feature)).toThrow(
        'requires takes a feature, such as Feature.CALENDAR_SYNC, or a list'
      );
    }
    expect(build(['calendar-sync', 'exports'], Feature)).not.toThrow();
  });

  it('refuses features that defineFeatures did not return', () => {
    expect(build(['calendar-sync'], { CALENDAR_SYNC: 'calendar-sync' } as never)).toThrow(
      'features takes the object defineFeatures returns'
    );
  });

  it("turns a route's one feature into a list of one", () => {
    const Feature = calendarFeatures();
    const base = nube<Record<string, string>>({
      name: 'calendar',
      namespace: 'calendar',
      title: 'Calendar',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
      features: Feature,
    });
    const route = defineHandler({
      description: 'Sync the events.',
      requires: Feature.CALENDAR_SYNC,
      handler: () => ({}),
    });
    const app = bindRoute(base, route, {
      method: 'POST',
      path: '/v1/events/sync',
      name: 'syncEvents',
    }).build();
    expect(app.operations.syncEvents.requires).toEqual(['calendar-sync']);
  });
});
