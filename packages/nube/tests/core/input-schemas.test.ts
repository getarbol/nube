/**
 * Schemas as a caller sends them against what a handler reads: TypeBox's own codecs and refinements run wherever a schema
 * is decoded, and a field with a default may be left out.
 */
import { describe, expect, it } from 'vite-plus/test';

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

  it('drops unknown keys when reading, refuses them in input and keeps them where the schema admits them', () => {
    const Note = t.Object({ title: t.String() }, { additionalProperties: false });
    expect(readSchema(Note, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a' });
    expect(decodeInput(Note, { title: 'a', extra: 1 }).ok).toBe(false);
    const Loose = t.Object({ title: t.String() }, { additionalProperties: true });
    expect(readSchema(Loose, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a', extra: 1 });
  });
});
