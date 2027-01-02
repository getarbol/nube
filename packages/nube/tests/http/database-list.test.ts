import { afterEach, beforeAll, describe, expect, it, vi } from 'bun:test';

/**
 * A list whose handler answers the rows of its query: what Drizzle reads of a Postgres, and the page that
 * goes out.
 */
import { PGlite } from '@electric-sql/pglite';
import { defineRelations, sql } from 'drizzle-orm';
import { integer, snakeCase, text, timestamp } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/pglite';

import {
  defineErrors,
  defineHandler,
  defineId,
  List,
  ListQuery,
  nube,
  Nullable,
  t,
  Timestamp,
} from '../../src';
import type { Page, TypeId } from '../../src';
import { bindRoute } from '../../src/bind';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';

const PaymentId = defineId('payment');
const PatientId = defineId('patient');
const SiteId = defineId('site');

const patients = snakeCase.table('patients', {
  id: text().$type<TypeId<'patient'>>().primaryKey(),
  fullName: text().notNull(),
});
const sites = snakeCase.table('sites', {
  id: text().$type<TypeId<'site'>>().primaryKey(),
  name: text().notNull(),
});
const payments = snakeCase.table('payments', {
  id: text().$type<TypeId<'payment'>>().primaryKey(),
  organizationId: text().notNull(),
  patientId: text().$type<TypeId<'patient'>>().notNull(),
  siteId: text().$type<TypeId<'site'>>(),
  amount: integer().notNull(),
  status: text({ enum: ['open', 'paid'] }).notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull(),
});
const relations = defineRelations({ patients, sites, payments }, (one) => ({
  payments: {
    patient: one.one.patients({ from: one.payments.patientId, to: one.patients.id, optional: false }),
    site: one.one.sites({ from: one.payments.siteId, to: one.sites.id }),
  },
}));
const db = drizzle({ client: new PGlite(), relations });

const Patient = t.Object(
  { id: PatientId.schema, object: PatientId.object, fullName: t.String() },
  { $id: 'Patient' },
);
const Site = t.Object({ id: SiteId.schema, object: SiteId.object, name: t.String() }, { $id: 'Site' });
const Status = t.Enum(['open', 'paid'], { $id: 'PaymentStatus' });
const Payment = t.Object(
  {
    id: PaymentId.schema,
    object: PaymentId.object,
    amount: t.Integer(),
    createdAt: Timestamp,
    patient: Patient,
    site: Nullable(Site),
  },
  { $id: 'Payment' },
);
const PaymentLine = t.Object({ id: PaymentId.schema, object: PaymentId.object }, { $id: 'PaymentLine' });

const organizationId = 'org_clinic';
const ana = { id: PatientId.create(), fullName: 'Ana Prueba' };
const north = { id: SiteId.create(), name: 'Norte' };
const firstDay = Temporal.Instant.from('2026-01-01T15:00:00Z');
/** Twelve payments, the oldest first, of which every third is of another organization. */
const stored = Array.from({ length: 12 }, (_, index) => ({
  id: PaymentId.create(),
  organizationId: index % 3 === 2 ? 'org_other' : organizationId,
  patientId: ana.id,
  siteId: index % 2 === 0 ? north.id : null,
  amount: index,
  status: index % 2 === 0 ? ('paid' as const) : ('open' as const),
  createdAt: new Date(firstDay.add({ hours: 24 * index }).epochMilliseconds),
}));
const newestFirst = stored
  .filter((row) => row.organizationId === organizationId)
  .map(({ id }) => id)
  .toReversed();

const paidIds = new Set(stored.filter(({ status }) => status === 'paid').map(({ id }) => id));

const contract = { description: 'List the payments.', permissions: ['billing:payments:read'] } as const;
/** As a project writes it in `lib/payments/payments.ts`. */
const listPayments = (page: Page<TypeId<'payment'>>, status?: 'open' | 'paid') =>
  db.query.payments.findMany({
    ...page,
    columns: { id: true, amount: true, createdAt: true },
    with: { patient: true, site: true },
    where: { ...page.where, organizationId, ...(status && { status }) },
  });
const routes = {
  payments: defineHandler({
    ...contract,
    mcp: 'list_payments',
    input: ListQuery(PaymentId, { status: t.Optional(Status) }),
    output: List(Payment),
    handler: ({ page, input }) => listPayments(page, input.status),
  }),
  // The fields of a list, in an input written by hand.
  copied: defineHandler({
    ...contract,
    input: { ...ListQuery(PaymentId).properties, status: Status },
    output: List(PaymentLine),
    handler: async ({ page, input }) => {
      const rows = await listPayments(page, input.status);
      return rows.map(({ id }) => ({ id }));
    },
  }),
  oldest: defineHandler({
    ...contract,
    input: ListQuery(PaymentId, {}, { order: 'asc', maximum: 50 }),
    output: List(PaymentLine),
    handler: ({ page }) =>
      db.query.payments.findMany({
        ...page,
        columns: { id: true },
        where: { ...page.where, organizationId },
      }),
  }),
  'without-page': defineHandler({
    ...contract,
    input: ListQuery(PaymentId),
    output: List(PaymentLine),
    handler: () => db.query.payments.findMany({ columns: { id: true }, limit: 1 }),
  }),
  'without-where': defineHandler({
    ...contract,
    input: ListQuery(PaymentId),
    output: List(PaymentLine),
    handler: ({ page }) =>
      db.query.payments.findMany({ ...page, columns: { id: true }, where: { organizationId } }),
  }),
  'another-order': defineHandler({
    ...contract,
    input: ListQuery(PaymentId),
    output: List(PaymentLine),
    handler: ({ page }) =>
      db.query.payments.findMany({ ...page, columns: { id: true }, orderBy: { amount: 'asc' } }),
  }),
  'another-limit': defineHandler({
    ...contract,
    input: ListQuery(PaymentId),
    output: List(PaymentLine),
    handler: ({ page }) => db.query.payments.findMany({ ...page, columns: { id: true }, limit: 12 }),
  }),
  'every-column': defineHandler({
    ...contract,
    input: ListQuery(PaymentId),
    output: List(PaymentLine),
    // @ts-expect-error -- every column goes out, such as `organizationId`, and the output declares two.
    handler: ({ page }) => db.query.payments.findMany({ ...page }),
  }),
  none: defineHandler({
    ...contract,
    mcp: 'list_none',
    input: ListQuery(PaymentId),
    output: List(PaymentLine),
    handler: () => [],
  }),
};
const base = nube({
  name: 'billing',
  namespace: 'billing',
  title: 'Billing',
  version: '1',
  origin: 'https://billing.example.test',
  tokens: { issuer: 'https://issuer.example.test' },
  mcp: {},
  errors: defineErrors({}),
});
const bind = (path: keyof typeof routes) =>
  bindRoute(base, routes[path] as (typeof routes)['none'], {
    method: 'GET',
    path: `/v1/${path}`,
    name: `list-${path}`.replaceAll(/-(?<letter>[a-z])/gv, (_, letter: string) => letter.toUpperCase()),
  });
const app = base.mount(...(Object.keys(routes) as (keyof typeof routes)[]).map(bind)).build();
const dispatch = createTestHandler(app, {
  basePath: '/api',
  transports: [mcp({ scope: false })],
  verify: async () => ({
    sub: 'user_1',
    client_id: 'web',
    org_id: organizationId,
    scope: 'billing:payments:read',
  }),
});

interface Answer {
  data: { id: string }[];
  hasMore: boolean;
  url: string;
}
const askPage = async (path: string) => {
  const headers = { authorization: 'Bearer token' };
  const response = await dispatch(
    new Request(`https://billing.example.test/api/v1/${path}`, { headers }),
    {},
  );
  return { status: response.status, body: (await response.json()) as Answer };
};
const readIds = async (path: string) => (await askPage(path)).body.data.map(({ id }) => id);

beforeAll(async () => {
  await db.execute(sql`CREATE TABLE patients (id text PRIMARY KEY, full_name text NOT NULL)`);
  await db.execute(sql`CREATE TABLE sites (id text PRIMARY KEY, name text NOT NULL)`);
  await db.execute(
    sql`CREATE TABLE payments (id text PRIMARY KEY, organization_id text NOT NULL, patient_id text NOT NULL, site_id text, amount integer NOT NULL, status text NOT NULL, created_at timestamptz NOT NULL)`,
  );
  await db.insert(patients).values(ana);
  await db.insert(sites).values(north);
  await db.insert(payments).values(stored);
});
afterEach(() => void vi.restoreAllMocks());

describe('the rows of a query', () => {
  it('go out as a page: with the object of each thing, its dates as text and where it was read', async () => {
    const { status, body } = await askPage('payments?limit=2');
    expect(status).toBe(200);
    const patient = { id: ana.id, object: 'patient', fullName: 'Ana Prueba' };
    expect(body).toStrictEqual<unknown>({
      object: 'list',
      url: '/api/v1/payments',
      data: [
        {
          id: newestFirst[0],
          object: 'payment',
          amount: 10,
          createdAt: '2026-01-11T15:00:00Z',
          patient,
          site: { id: north.id, object: 'site', name: 'Norte' },
        },
        {
          id: newestFirst[1],
          object: 'payment',
          amount: 9,
          createdAt: '2026-01-10T15:00:00Z',
          patient,
          site: null,
        },
      ],
      hasMore: true,
    });
    expect(Object.keys(body.data[0] ?? {}).slice(0, 2)).toEqual(['id', 'object']);
  });

  it('go on after an item and back before one, of one organization', async () => {
    const walk = async (after = ''): Promise<string[]> => {
      const { body } = await askPage(`payments?limit=3${after && `&startingAfter=${after}`}`);
      const ids = body.data.map(({ id }) => id);
      return body.hasMore ? [...ids, ...(await walk(ids.at(-1)))] : ids;
    };
    expect(await walk()).toEqual(newestFirst);
    const { body } = await askPage(`payments?limit=3&endingBefore=${newestFirst[4]}`);
    expect(body.data.map(({ id }) => id)).toEqual(newestFirst.slice(1, 4));
    expect(body.hasMore).toBe(true);
    expect(await readIds(`payments?limit=3&endingBefore=${newestFirst[2]}`)).toEqual(newestFirst.slice(0, 2));
  });

  it('take the filters of the list and its order', async () => {
    const paid = stored.filter((row) => row.status === 'paid' && row.organizationId === organizationId);
    expect(await readIds('payments?status=paid')).toEqual(paid.map(({ id }) => id).toReversed());
    const oldestFirst = newestFirst.toReversed();
    expect(await readIds('oldest?limit=3')).toEqual(oldestFirst.slice(0, 3));
    expect(await readIds(`oldest?limit=3&startingAfter=${oldestFirst[2]}`)).toEqual(oldestFirst.slice(3, 6));
    expect(await readIds(`oldest?limit=3&endingBefore=${oldestFirst[4]}`)).toEqual(oldestFirst.slice(1, 4));
  });

  it('are a page for an input that has the fields of a list, and for an agent', async () => {
    expect(await readIds('copied?status=paid&limit=2')).toEqual(
      newestFirst.filter((id) => paidIds.has(id)).slice(0, 2),
    );
    const response = await dispatch(
      new Request('https://billing.example.test/mcp', {
        method: 'POST',
        headers: {
          authorization: 'Bearer token',
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'list_payments', arguments: { limit: 1, startingAfter: newestFirst[0] } },
        }),
      }),
      {},
    );
    const sentText = await response.text();
    const line = sentText.split('\n').find((sent) => sent.startsWith('data:'));
    const { result } = JSON.parse(line?.slice('data:'.length) ?? sentText) as {
      result: { structuredContent: Answer };
    };
    expect(result.structuredContent).toMatchObject({ hasMore: true, data: [{ id: newestFirst[1] }] });
    expect(result.structuredContent).not.toHaveProperty('url');
  });

  it('may be none, which need no query', async () => {
    expect((await askPage('none')).body).toMatchObject({ data: [], hasMore: false });
  });
});

describe('a query that leaves out a part of the page', () => {
  const mistake = async (path: string) => {
    const said: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => void said.push(String(line)));
    const { status } = await askPage(path);
    expect(status).toBe(500);
    return said.join('\n');
  };

  it('fails its first call, and says what to write', async () => {
    expect(await mistake('without-page')).toContain(
      'findMany({ ...page, where: { ...page.where, organizationId } })',
    );
    expect(await mistake('without-where')).toContain('where: { ...page.where, organizationId }');
    expect(await mistake('another-order')).toContain('Leave orderBy out');
    expect(await mistake('another-limit?limit=5')).toContain('answered 12 rows and its page asked for 6');
  });

  it('never lets out a column that the output does not declare', async () => {
    expect(await mistake('every-column')).toContain('must not be present');
  });
});
