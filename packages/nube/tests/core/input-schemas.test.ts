/**
 * Schemas as a caller sends them against what a handler reads: TypeBox's own codecs and refinements run
 * wherever a schema is decoded, and a field with a default may be left out.
 */
import { describe, expect, expectTypeOf, it } from 'bun:test';

import { toContractSchema } from '../../src/core/schemas/contract';
import { wireInput } from '../../src/core/schemas/input';
import { decodeInput } from '../../src/core/schemas/validation';
import { checkSchema, Day, Nullable, readSchema, t, withDefault } from '../../src/schemas';

describe('schemas read', () => {
  it('runs the codecs and the refinements of TypeBox', () => {
    const Tags = t
      .Codec(t.String({ maxLength: 100 }))
      .Decode((text) => text.split(','))
      .Encode((tags) => tags.join(','));
    expect(readSchema(t.Object({ tags: Tags }), { tags: 'a,b' })).toStrictEqual({ tags: ['a', 'b'] });
    const Period = t.Refine(
      t.Object({ from: t.Integer(), to: t.Integer() }),
      ({ from, to }) => from <= to,
      () => 'must end after it starts',
    );
    const refused = checkSchema(t.Object({ period: Period }), { period: { from: 5, to: 1 } });
    expect(refused.error?.issues).toStrictEqual([
      { code: 'custom', message: 'must end after it starts', path: ['period'] },
    ]);
  });

  it('gives a refinement the text of a date, as its type says, and the handler the date', () => {
    const Stay = t.Refine(
      t.Object({ from: Day, to: Day }),
      ({ from, to }) => {
        expectTypeOf(from).toEqualTypeOf<string>();
        return from <= to;
      },
      () => 'must end on the day it starts or later',
    );
    const { from, to } = readSchema(Stay, { from: '2026-02-01', to: '2026-02-03' });
    expect(from.until(to).days).toBe(2);
    expect(checkSchema(Stay, { from: '2026-02-03', to: '2026-02-01' }).error?.issues).toMatchObject([
      { message: 'must end on the day it starts or later' },
    ]);
  });

  it('refuses a list where a map belongs, as PHP writes an empty one, and says where', () => {
    const Stock = t.Object({ units: t.Record(t.String({ pattern: '^sku_' }), t.Integer()) });
    expect(readSchema(Stock, { units: { sku_1: 3, other: 2 }, note: 'x' })).toStrictEqual({
      units: { sku_1: 3 },
    });
    for (const units of [[], [1]]) {
      expect(checkSchema(Stock, { units }).error?.issues).toMatchObject([
        { message: 'must be object', path: ['units'] },
      ]);
    }
  });

  it('fills a default, which the wire form leaves optional', () => {
    const Query = t.Object({ limit: withDefault(t.Integer(), 10), q: t.String() });
    expect(readSchema(Query, { q: 'x' })).toStrictEqual({ limit: 10, q: 'x' });
    expect((wireInput(Query) as unknown as { required: string[] }).required).toStrictEqual(['q']);
    expect(wireInput(t.Object({ q: t.String() }))).toStrictEqual(t.Object({ q: t.String() }));
  });

  it('fills the defaults of what a list, a map, a tuple, a union and an intersection hold', () => {
    const Share = t.Object({ share: withDefault(t.Integer(), 100) });
    const Shelf = t.Object({
      owners: t.Record(t.String(), Share),
      byNote: withDefault(t.Record(t.String({ pattern: '^note_' }), Share), { note_1: {} }),
      list: t.Array(Share),
      pair: t.Tuple([t.Integer(), Share]),
      either: t.Union([t.Null(), Share]),
      both: t.Intersect([Share, t.Object({ tall: t.Integer() })]),
    });
    const full = { share: 100 };
    expect(
      decodeInput(toContractSchema(Shelf), {
        owners: { ana: {} },
        list: [{}],
        pair: [1, {}],
        either: {},
        both: { tall: 2 },
      }).value,
    ).toStrictEqual({
      owners: { ana: full },
      byNote: { note_1: full },
      list: [full],
      pair: [1, full],
      either: full,
      both: { tall: 2, ...full },
    });
  });

  it('fills the defaults around a map whose keys follow a pattern, whichever other keys come', () => {
    const Positions = t.Record(t.String({ pattern: '^note_' }), t.Integer(), { additionalProperties: false });
    const Page = t.Object({ size: withDefault(t.Integer(), 10) }, { additionalProperties: true });
    const Query = t.Object({ by: t.Union([Positions, Page]), q: withDefault(t.String(), '') });
    expect(decodeInput(Query, { by: { note_1: 1 } })).toStrictEqual({
      ok: true,
      value: { by: { note_1: 1 }, q: '' },
    });
    expect(decodeInput(Query, { by: { cursor: 'c' } })).toStrictEqual<unknown>({
      ok: true,
      value: { by: { cursor: 'c', size: 10 }, q: '' },
    });
  });

  it('drops unknown keys when reading, refuses them in input and keeps them where the schema admits them', () => {
    const Note = t.Object({ title: t.String() }, { additionalProperties: false });
    expect(readSchema(Note, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a' });
    expect(decodeInput(Note, { title: 'a', extra: 1 }).ok).toBe(false);
    const Loose = t.Object({ title: t.String() }, { additionalProperties: true });
    expect(readSchema(Loose, { title: 'a', extra: 1 })).toStrictEqual<unknown>({ title: 'a', extra: 1 });
  });

  it('drops at any depth what an older version left in a stored record, and changes nothing in it', () => {
    const Limits = t.Partial(t.Object({ perHour: t.Integer(), perDay: t.Integer() }));
    const Settings = t.Object({
      limits: Nullable(Limits),
      byChannel: t.Record(t.String(), Limits),
      notices: t.Array(t.Object({ kind: t.String() })),
    });
    const stored = {
      limits: { perHour: 3, hourly: 9 },
      byChannel: { voice: { perDay: 1, daily: 2 } },
      notices: [{ kind: 'mail', to: 'desk' }],
      theme: 'dark',
    };
    const before = structuredClone(stored);
    expect(readSchema(Settings, stored)).toStrictEqual({
      limits: { perHour: 3 },
      byChannel: { voice: { perDay: 1 } },
      notices: [{ kind: 'mail' }],
    });
    expect(stored).toStrictEqual(before);
    expect(readSchema(Settings, { ...stored, limits: null }).limits).toBeNull();
  });
});

describe('the issues of a refused value', () => {
  const listIssues = (schema: Parameters<typeof decodeInput>[0], value: unknown) => {
    const decoded = decodeInput(schema, value);
    return decoded.ok ? [] : decoded.error.data.issues.map(({ path, message }) => `${path} ${message}`);
  };

  const closed = { additionalProperties: false };
  const Status = t.Enum(['open', 'done']);
  const Note = t.Object({ title: t.String(), status: Status }, closed);
  const Text = t.Object({ kind: t.Literal('text'), body: t.String(), tone: Status }, closed);
  const Image = t.Object({ kind: t.Literal('image'), url: t.String() }, closed);
  const Block = t.Union([Text, Image]);
  const Color = t.Union([t.Literal('red'), t.Literal('blue')]);
  const Author = t.Union([t.Object({ id: t.String() }, closed), t.Object({ email: t.String() }, closed)]);

  it.each([
    [
      'a wrong field of an object that may be null',
      Nullable(Note),
      { title: 1, status: 'open' },
      '/title must be string',
    ],
    ['an undeclared one', Nullable(Note), { title: '', status: 'open', id: '' }, '/id must not be present'],
    ['a value of neither type', Nullable(Note), 'Milk', ' must be either object or null'],
    ['a format', Nullable(t.String({ format: 'date' })), 'soon', ' must match format "date"'],
    ['a value out of a few', Nullable(Status), 'late', ' must be one of "open", "done"'],
    ['literals', Color, 'green', ' must be one of "red", "blue"'],
    ['the choice of its kind', Block, { kind: 'image' }, '/url must be present'],
    [
      'the choice of its kind, not of another literal',
      Block,
      { kind: 'text', body: '', tone: 'late' },
      '/tone must be one of "open", "done"',
    ],
    ['a kind no choice has', Block, { kind: 'video' }, '/kind must be one of "text", "image"'],
    ['a union in another', Nullable(Block), { kind: 'image', url: 1 }, '/url must be string'],
    ['one no kind tells apart', Author, { id: 1 }, ' must match a schema in anyOf'],
    [
      'oneOf',
      t.Unsafe({ oneOf: [Note, t.Null()] }),
      { title: '', status: '' },
      '/status must be one of "open", "done"',
    ],
  ])('point in a union at %s', (_, schema, row, issue) => {
    expect(listIssues(t.Object({ rows: t.Array(schema) }), { rows: [row] })).toStrictEqual([
      `/rows/0${issue}`,
    ]);
  });

  it('name the values a field takes, the one it takes and as many as fit', () => {
    const many = Array.from({ length: 60 }, (_, index) => `status_${index}`);
    const LabRequest = t.Object({ status: Status, kind: t.Literal('request'), code: t.Enum(many) }, closed);
    const [status, kind, code = ''] = listIssues(LabRequest, { status: 'late', kind: 'note', code: 'none' });
    expect(status).toBe('/status must be one of "open", "done"');
    expect(kind).toBe('/kind must be "request"');
    expect(code).toMatch(/^\/code must be one of "status_0", .*"status_\d+", …$/v);
    expect(code.length).toBeLessThan(256);
  });

  it('name in an intersection what is wrong, never the fields beside it', () => {
    const Measured = t.Intersect([
      t.Object({ code: t.String(), repeats: t.Integer() }),
      t.Object({ value: t.Number() }),
    ]);
    const LabReport = toContractSchema({ results: t.Array(Measured) });
    const measured = { code: '2345-7', repeats: 1, value: 95 };
    const wrong = { ...measured, repeats: 'one', value: 'high' };
    expect(listIssues(LabReport, { results: [wrong, measured, { ...measured, note: '' }] })).toStrictEqual([
      '/results/0/repeats must be integer',
      '/results/0/value must be number',
      '/results/2/note must not be present',
    ]);
  });

  it('are at most ten, and name what is wrong however much of it there is', () => {
    const LabReport = t.Object({ results: t.Array(t.Integer()), author: t.Optional(Author) }, closed);
    const many = Array.from({ length: 2000 }, (_unused, index) => [`field${index}`, index]);
    expect(listIssues(LabReport, { results: many.map(() => 'one') })).toHaveLength(10);
    expect(listIssues(LabReport, { results: [], ...Object.fromEntries(many) })).toStrictEqual(
      Array.from({ length: 10 }, (_unused, index) => `/field${index} must not be present`),
    );
  });
});
