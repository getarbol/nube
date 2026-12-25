/**
 * Schemas as a caller sends them against what a handler reads: TypeBox's own codecs and refinements run wherever a schema
 * is decoded, and a field with a default may be left out.
 */
import { describe, expect, it } from 'vite-plus/test';

import { schemaOf } from '../../src/core/schemas/contract';
import { wireInput } from '../../src/core/schemas/input';
import { decodeInput } from '../../src/core/schemas/validation';
import { checkSchema, readSchema, t, withDefault } from '../../src/schemas';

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
      () => 'must end after it starts'
    );
    const refused = checkSchema(t.Object({ period: Period }), { period: { from: 5, to: 1 } });
    expect(refused.error?.issues).toStrictEqual([
      { code: 'custom', message: 'must end after it starts', path: ['period'] },
    ]);
  });

  it('fills a default, which the wire form leaves optional', () => {
    const Query = t.Object({ limit: withDefault(t.Integer(), 10), q: t.String() });
    expect(readSchema(Query, { q: 'x' })).toStrictEqual({ limit: 10, q: 'x' });
    expect((wireInput(Query) as unknown as { required: string[] }).required).toStrictEqual(['q']);
    expect(wireInput(t.Object({ q: t.String() }))).toStrictEqual(t.Object({ q: t.String() }));
  });

  it('fills the defaults around a map whose keys follow a pattern, whichever other keys come', () => {
    const Positions = t.Record(t.String({ pattern: '^note_' }), t.Integer(), { additionalProperties: false });
    const Page = t.Object({ size: withDefault(t.Integer(), 10) }, { additionalProperties: true });
    const Query = t.Object({ by: t.Union([Positions, Page]), q: withDefault(t.String(), '') });
    expect(decodeInput(Query, { by: { note_1: 1 } })).toStrictEqual({
      ok: true,
      value: { by: { note_1: 1 }, q: '' },
    });
    expect(decodeInput(Query, { by: { cursor: 'c' } })).toStrictEqual({
      ok: true,
      value: { by: { cursor: 'c', size: 10 }, q: '' },
    });
  });

  it('drops unknown keys when reading, refuses them in input and keeps them where the schema admits them', () => {
    const Note = t.Object({ title: t.String() }, { additionalProperties: false });
    expect(readSchema(Note, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a' });
    expect(decodeInput(Note, { title: 'a', extra: 1 }).ok).toBe(false);
    const Loose = t.Object({ title: t.String() }, { additionalProperties: true });
    expect(readSchema(Loose, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a', extra: 1 });
  });
});

describe('the issues of a refused value', () => {
  const issuesOf = (schema: Parameters<typeof decodeInput>[0], value: unknown) => {
    const decoded = decodeInput(schema, value);
    return decoded.ok ? [] : decoded.error.data.issues.map(({ path, message }) => `${path} ${message}`);
  };

  it('name in an intersection what is wrong, never the fields beside it', () => {
    const Priced = t.Intersect([
      t.Object({ id: t.String(), quantity: t.Integer() }),
      t.Object({ price: t.Number() }),
    ]);
    const Order = schemaOf({ lines: t.Array(Priced) });
    const line = { id: 'line_1', quantity: 1, price: 2 };
    const wrong = { ...line, quantity: 'one', price: 'two' };
    expect(issuesOf(Order, { lines: [wrong, line, { ...line, note: '' }] })).toStrictEqual([
      '/lines/0/quantity must be integer',
      '/lines/0/price must be number',
      '/lines/2/note must not be present',
    ]);
  });
});
