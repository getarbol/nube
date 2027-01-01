/**
 * The span of each query to Postgres: what it is named, what it says of the answer, and that nothing a query
 * holds of a person reaches it.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { observeThrough } from '../../src/core/observability/telemetry';
import type { SpanAttributes } from '../../src/core/observability/telemetry';
import { querySummary, tracePostgres } from '../../src/project/postgres';

const PERSON = 'Ana Rojas';

/** The spans a runtime was asked for, each with all it was told. */
const traced = () => {
  const spans: { name: string; attributes: SpanAttributes; error?: string }[] = [];
  observeThrough({
    development: false,
    enterSpan: (name, work, attributes = {}) => {
      spans.push({ name, attributes });
      return work();
    },
    annotateSpan: ({ attributes, error }) => {
      const span = spans.at(-1);
      Object.assign(span ?? {}, {
        attributes: { ...span?.attributes, ...attributes },
        ...(error ? { error } : {}),
      });
    },
    recordException: () => {},
  });
  return spans;
};

/** A client that answers as `pg`'s does, to a promise or to a callback, and keeps what it was given. */
const createClient = (answer: () => unknown) => {
  const asked: unknown[][] = [];
  class Client {
    async query(...given: unknown[]): Promise<unknown> {
      asked.push(given);
      return await answer();
    }
  }
  tracePostgres(Client);
  return { client: new Client(), asked };
};
const found = { rows: [{ id: 1 }, { id: 2 }], fields: [{ name: 'id' }] };

afterEach(() => {
  observeThrough(undefined);
});

describe('querySummary', () => {
  it.each([
    ['select "id" from "notes" where "id" = $1', 'SELECT notes'],
    ['select * from notes n join "clinic"."authors" a on a.id = n.author_id', 'SELECT notes clinic.authors'],
    ['insert into "notes" ("title") values ($1) on conflict do update set "title" = $1', 'INSERT notes'],
    ['update "notes" set "title" = $1 where "id" = $2', 'UPDATE notes'],
    ['delete from only notes', 'DELETE notes'],
    [
      'select "d0"."id" from "notes" as "d0" left join lateral (select 1 from "authors") a on true',
      'SELECT notes authors',
    ],
    ['with recent as (select * from notes) select * from recent', 'WITH notes recent'],
    ['BEGIN; SELECT id FROM notes; COMMIT', 'BEGIN SELECT notes COMMIT'],
    ['select * from notes for update skip locked', 'SELECT notes'],
    ['', ''],
  ])('names what %s does and its tables', (sql, summary) => {
    expect(querySummary(sql)).toBe(summary);
  });

  it.each([
    `select 'from Ana' from notes`,
    `select 'it''s from Ana' from notes`,
    `select E'it\\'s from Ana' from notes`,
    `select $$from Ana$$ from notes`,
    `select $body$ from Ana; from Ana $body$ from notes`,
    `select 1 /* from Ana */ from notes -- from Ana`,
    `select 1 from notes where name = 'from Ana`,
  ])('leaves out the text of %s', (sql) => {
    expect(querySummary(sql)).toBe('SELECT notes');
  });
});

describe('tracePostgres', () => {
  it('gives a query its span and its answer', async () => {
    const spans = traced();
    const { client, asked } = createClient(() => found);
    await expect(client.query('select id from notes where name = $1', [PERSON])).resolves.toBe(found);
    await expect(client.query({ text: 'select id from notes', values: [PERSON] })).resolves.toBe(found);
    expect(asked[0]).toEqual(['select id from notes where name = $1', [PERSON]]);
    const attributes = {
      'db.system.name': 'postgresql',
      'db.query.summary': 'SELECT notes',
      'db.response.returned_rows': 2,
    };
    expect(spans).toEqual([
      { name: 'SELECT notes', attributes },
      { name: 'SELECT notes', attributes },
    ]);
  });

  it('answers the callback of a pool', async () => {
    const spans = traced();
    const { client, asked } = createClient(() => found);
    const reply = vi.fn<(error: unknown, answer?: unknown) => void>();
    expect(client.query('select id from notes', [], reply)).toBeUndefined();
    await vi.waitFor(() => {
      expect(reply).toHaveBeenCalledWith(null, found);
    });
    expect(asked).toEqual([['select id from notes', []]]);
    expect(spans).toHaveLength(1);
  });

  it('counts the rows of several statements, and none of a write that returns nothing', async () => {
    const spans = traced();
    const written = { rows: [], fields: [] };
    await createClient(() => [written, found, found]).client.query(
      'BEGIN; SELECT id FROM notes; SELECT id FROM notes',
    );
    await createClient(() => written).client.query('update notes set title = $1', [PERSON]);
    expect(spans.map(({ attributes }) => attributes['db.response.returned_rows'])).toEqual([4, undefined]);
  });

  it('says the code of a refusal and never its message', async () => {
    const spans = traced();
    const refusal = Object.assign(new Error(`Key (name)=(${PERSON}) already exists.`), {
      code: '23505',
      constraint: 'notes_name_key',
    });
    const { client } = createClient(() => {
      throw refusal;
    });
    await expect(client.query('insert into notes values ($1)', [PERSON])).rejects.toBe(refusal);
    const reply = vi.fn<(error: unknown) => void>();
    void client.query('insert into notes values ($1)', [PERSON], reply);
    await vi.waitFor(() => {
      expect(reply).toHaveBeenCalledWith(refusal);
    });
    expect(spans[0]).toMatchObject({
      name: 'INSERT notes',
      error: '23505',
      attributes: { 'error.type': '23505', 'db.constraint': 'notes_name_key' },
    });
    expect(JSON.stringify(spans)).not.toContain(PERSON);
  });

  it('says the class of a failure that never reached Postgres', async () => {
    const spans = traced();
    const { client } = createClient(() => {
      throw new RangeError(`no connection for ${PERSON}`);
    });
    await expect(client.query('select id from notes')).rejects.toThrow(RangeError);
    expect(spans[0]).toMatchObject({ error: 'RangeError', attributes: { 'error.type': 'RangeError' } });
    expect(JSON.stringify(spans)).not.toContain(PERSON);
  });

  it('leaves a cursor as it is', () => {
    const spans = traced();
    const cursor = { text: 'select id from notes', submit: () => {} };
    const { client, asked } = createClient(() => cursor);
    void client.query(cursor);
    expect(asked).toEqual([[cursor]]);
    expect(spans).toEqual([]);
  });
});
