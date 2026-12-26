/** A query string as an operation's declared fields: each read as its kind, and a refusal that names the field and no value. */
import { describe, expect, it } from 'vite-plus/test';

import { t } from '../../src';
import type { TSchema } from '../../src';
import type { OperationShape } from '../../src/core/application/manifest';
import { checkQueryFields, queryFields, queryInput, queryKind } from '../../src/core/http/query';

/** A GET, or the upload of a file, that takes these fields. */
const operation = (fields: Record<string, TSchema>, http: object = { method: 'GET' }) =>
  ({
    http: { path: '/v1/shelves/{shelfId}/notes', ...http },
    input: t.Object({ shelfId: t.String(), ...fields }),
  }) as unknown as OperationShape;

const declared = queryFields(
  operation({
    active: t.Boolean(),
    limit: t.Integer(),
    ratio: t.Number(),
    tags: t.Array(t.String()),
    years: t.Optional(t.Array(t.Integer())),
    size: t.Enum([1, 2]),
    owner: t.Union([t.String(), t.Null()]),
    page: { type: ['integer', 'null'] },
    states: t.Union([t.Array(t.Enum(['open', 'closed'])), t.Enum(['open', 'closed'])]),
    anything: t.Unknown(),
  })
);
const queried = (query: string) => queryInput(declared, new URLSearchParams(query));

describe('a query string', () => {
  it('reads each field, and each entry of a list, as its kind', () => {
    expect(
      queried(
        'active=true&limit=2&ratio=0.5&tags=a,b&years=2025,2026&size=1&owner=ana&page=3&states=open&anything=1&note=x'
      )
    ).toEqual({
      ok: true,
      value: {
        active: true,
        limit: 2,
        ratio: 0.5,
        tags: ['a', 'b'],
        years: [2025, 2026],
        size: 1,
        owner: 'ana',
        page: 3,
        states: ['open'],
        anything: '1',
        note: 'x',
      },
    });
  });

  it.each([
    ['active=yes', 'active', 'must be boolean: true or false'],
    ['limit=two', 'limit', 'must be integer'],
    ['ratio=.5', 'ratio', 'must be number'],
    ['tags=a,,b', 'tags', 'must be values separated by commas'],
    ['years=2025,soon', 'years', 'must be integers separated by commas'],
    ['limit=1&limit=2', 'limit', 'must be sent once'],
    ['__proto__=1', '__proto__', 'must not be present'],
  ])('names the field of %s', (query, field, message) => {
    expect(queried(query)).toEqual({ ok: false, error: { field, message } });
  });
});

it("says how a gateway's client writes each field", () => {
  const schemas = { Year: t.Integer() } as Record<string, TSchema>;
  const resolve = (reference: string) => schemas[reference.replace('#/components/schemas/', '')];
  const year = { $ref: '#/components/schemas/Year' };
  expect(queryKind(t.Array(t.String()))).toBe('list');
  expect(queryKind({ type: 'array', items: year }, resolve)).toBe('list');
  expect(queryKind(year, resolve)).toBe('integer');
  expect(queryKind(year)).toBeNull();
  expect(queryKind(t.Object({}))).toBeNull();
  expect(queryKind(t.Array(t.Array(t.String())))).toBeNull();
  expect(queryKind(t.Union([t.String(), t.Integer()]))).toBeNull();
});

describe('a build', () => {
  /** What the check says of an operation that takes these fields, or undefined when it accepts them. */
  const refusal = (fields: Record<string, TSchema>, http?: object) => {
    try {
      checkQueryFields('listNotes', operation(fields, http));
      return undefined;
    } catch (error) {
      return (error as Error).message;
    }
  };

  it('names every field of a GET that no query string carries, and what to write', () => {
    expect(
      refusal({
        limit: t.Integer(),
        filter: t.Optional(t.Object({ status: t.String() })),
        points: t.Array(t.Object({ x: t.Integer() })),
        when: t.Union([t.Integer(), t.Boolean()]),
      })
    ).toBe(
      [
        'Operation "listNotes": a GET reads its input from the query string, which carries text, numbers, booleans and lists of them.',
        '  input.filter: an object. Write one flat field for each thing it compares, such as status or ownerId.',
        '  input.points: a list of something else. Write a list of ids or of other plain values, such as t.Array(t.String()).',
        '  input.when: no single kind of value. Write the one kind it takes, such as t.Integer(), or t.String().',
        "Or take the input as a JSON body: a POST, with effect: 'read' when it changes nothing.",
        'The API conventions cover this under "Query".',
      ].join('\n')
    );
  });

  it('asks the same of the fields beside a byte body, and nothing of a JSON body', () => {
    const fields = { options: t.Object({ keep: t.Boolean() }) };
    expect(refusal(fields, { method: 'PUT', body: 'bytes' })).toBe(
      [
        'Operation "listNotes": a byte body reads its other fields from the query string, which carries text, numbers, booleans and lists of them.',
        '  input.options: an object. Write one flat field for each thing it compares, such as status or ownerId.',
        'The API conventions cover this under "Query".',
      ].join('\n')
    );
    expect(refusal(fields, { method: 'POST' })).toBeUndefined();
  });

  it('accepts what a query string carries, and what may be text', () => {
    expect(
      refusal({
        anything: t.Unknown(),
        either: t.Union([t.String(), t.Integer()]),
        text: t.Intersect([t.String(), t.String({ minLength: 2 })]),
        mixed: t.Unsafe({ enum: ['all', 1] }),
        elsewhere: t.Unsafe({ $ref: 'Elsewhere' }),
        years: t.Array(t.Integer()),
      })
    ).toBeUndefined();
  });
});
