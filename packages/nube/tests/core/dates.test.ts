/** A date is `Temporal` in a handler and text for its caller, whichever of the two the handler answers. */
import { expect, it } from 'bun:test';

import { Bounds, Day, defineErrors, defineHandler, isInBounds, nube, t, Timestamp } from '../../src';
import type { Static, StaticEncode } from '../../src';
import { bindRoute } from '../../src/bind';
import { workerConfig } from '../../src/config/options';
import { checkSchema } from '../../src/schemas';
import { createTestHandler } from '../../src/testing';

const Visit = t.Object({ day: Day, startedAt: Timestamp }, { $id: 'Visit' });
/** A visit as a database of text keeps it. */
const STORED: StaticEncode<typeof Visit> = { day: '2026-12-20', startedAt: '2026-12-20T15:00:00Z' };

const errors = defineErrors({
  DAY_TAKEN: {
    status: 409,
    dataSchema: { next: t.Array(Day, { maxItems: 5 }) },
  },
});
const routes = {
  stored: defineHandler({
    description: 'Read the visit as it is stored.',
    permissions: false,
    output: Visit,
    handler: () => STORED,
  }),
  next: defineHandler({
    description: 'Read the visit a week later.',
    permissions: false,
    input: { day: Day },
    output: Visit,
    handler: ({ input }): Static<typeof Visit> => ({
      day: input.day.add({ days: 7 }),
      startedAt: Temporal.Instant.from(STORED.startedAt),
    }),
  }),
  opened: defineHandler({
    description: 'Answer the instant it is asked.',
    permissions: false,
    input: { startedAt: Timestamp },
    output: { startedAt: Timestamp },
    handler: ({ input }) => input,
  }),
  found: defineHandler({
    description: 'Count the visits of some days.',
    permissions: false,
    input: { day: t.Optional(Bounds(Day)) },
    output: { count: t.Integer() },
    handler: ({ input }) => ({ count: Number(isInBounds(Temporal.PlainDate.from(STORED.day), input.day)) }),
  }),
  taken: defineHandler({
    description: 'Take a day.',
    permissions: false,
    errors: ['DAY_TAKEN'] as never,
    handler(call) {
      const { DAY_TAKEN } = call.errors as unknown as Record<'DAY_TAKEN', (data: object) => Error>;
      throw DAY_TAKEN({ next: [Temporal.PlainDate.from('2026-12-28')] });
    },
  }),
};

const base = nube({
  name: 'visits',
  namespace: 'visits',
  title: 'Visits',
  version: '1',
  origin: 'https://visits.example.test',
  tokens: {},
  errors,
});
const app = base
  .mount(
    bindRoute(base, routes.stored, { method: 'GET', path: '/v1/stored', name: 'readStored' }),
    bindRoute(base, routes.next, { method: 'GET', path: '/v1/next', name: 'readNext' }),
    bindRoute(base, routes.opened, { method: 'GET', path: '/v1/opened', name: 'readOpened' }),
    bindRoute(base, routes.found, { method: 'GET', path: '/v1/found', name: 'countVisits' }),
    bindRoute(base, routes.taken, { method: 'POST', path: '/v1/taken', name: 'takeDay' }),
  )
  .build();
const dispatch = createTestHandler(app, {
  basePath: '/api',
  verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope: '' }),
});
const headers = { authorization: 'Bearer token' };
const call = async (path: string, method = 'GET') => {
  const response = await dispatch(
    new Request(`https://visits.example.test/api${path}`, { method, headers }),
    {},
  );
  return (await response.json()) as Record<string, unknown>;
};

it('answers what a store holds as it is', async () => {
  expect(await call('/v1/stored')).toEqual(STORED);
});

it('gives a handler a Temporal date and its caller a text', async () => {
  expect(await call('/v1/next?day=2026-12-28')).toEqual({ ...STORED, day: '2027-01-04' });
  expect(await call('/v1/next?day=28/12/2026')).toMatchObject({
    code: 'INVALID_INPUT',
    errors: [{ pointer: '/day' }],
  });
});

it('refuses an instant that leaves the years of RFC 3339 once in UTC, which no answer could carry', async () => {
  const ask = (text: string) => call(`/v1/opened?startedAt=${encodeURIComponent(text)}`);
  expect(await ask('9999-12-31T18:59:59-05:00')).toEqual({ startedAt: '9999-12-31T23:59:59Z' });
  for (const text of ['9999-12-31T23:59:59-05:00', '0000-01-01T00:00:00+14:00']) {
    expect(await ask(text)).toMatchObject({ code: 'INVALID_INPUT', errors: [{ pointer: '/startedAt' }] });
  }
  expect(checkSchema(Timestamp, '9999-12-31T23:59:59-05:00').error?.issues).toEqual([
    { code: 'custom', message: 'must be between the years 0000 and 9999 in UTC', path: [] },
  ]);
  expect(checkSchema(Timestamp, '9999-12-31T25:00:00Z').error?.issues).toHaveLength(1);
});

it('filters by the days a caller asks', async () => {
  expect(await call('/v1/found?day[gte]=2026-12-20&day[lte]=2026-12-20')).toEqual({ count: 1 });
  expect(await call('/v1/found?day[gt]=2026-12-20')).toEqual({ count: 0 });
  expect(await call('/v1/found')).toEqual({ count: 1 });
});

it('answers the dates of an error', async () => {
  expect(await call('/v1/taken', 'POST')).toMatchObject({
    code: 'DAY_TAKEN',
    data: { next: ['2026-12-28'] },
  });
});

it('asks Cloudflare for Temporal where it is not the default yet', () => {
  const readFlags = (compatibilityDate: string) => {
    const options = { name: 'visits', origin: 'https://visits.example.test', compatibilityDate };
    const worker = { crons: [], queues: [], mcp: false, plainRoutes: [] };
    return workerConfig('/nonexistent/visits', options, worker).compatibilityFlags;
  };
  expect(readFlags('2026-11-30')).toEqual(['nodejs_compat', 'temporal']);
  expect(readFlags('2026-12-01')).toEqual(['nodejs_compat']);
});
