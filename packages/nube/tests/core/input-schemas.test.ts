/**
 * Input codecs on TypeBox's native codecs and refinements: each runs wherever a schema is decoded, refuses with
 * issues at their paths, and publishes the JSON Schema of what the wire sends.
 */
import { describe, expect, it } from 'vite-plus/test';

import { wireInput } from '../../src/core/schemas/input';
import {
  checkSchema,
  decodeInput,
  defaultSchema,
  inputSchema,
  LooseObject,
  normalizeSchema,
  pipeSchema,
  readSchema,
  refineSchema,
  StripObject,
  t,
  transformSchema,
  urlSchema,
} from '../../src/schemas';

const Email = normalizeSchema(t.String({ format: 'email', maxLength: 254 }), (email) =>
  email.trim().toLowerCase()
);

describe('input codecs', () => {
  it('normalizes before the text checks and refuses what stays invalid', () => {
    expect(readSchema(t.Object({ email: Email }), { email: '  Ada@Example.TEST ' })).toStrictEqual({
      email: 'ada@example.test',
    });
    const refused = checkSchema(t.Object({ email: Email }), { email: 'not an email' });
    expect(refused.success).toBe(false);
    expect(refused.error?.issues).toStrictEqual([
      { code: 'custom', message: 'The normalized value does not match its schema.', path: ['email'] },
    ]);
  });

  it('transforms a checked value and pipes a wire shape into a canonical one', () => {
    const Tags = transformSchema(t.String({ maxLength: 100 }), (text) => text.split(','));
    expect(readSchema(t.Object({ tags: Tags }), { tags: 'a,b' })).toStrictEqual({ tags: ['a', 'b'] });
    const Range = pipeSchema(
      t.String({ pattern: '^[0-9]+-[0-9]+$' }),
      transformSchema(t.String(), (text) => text.split('-').map(Number))
    );
    expect(readSchema(Range, '1-5')).toStrictEqual([1, 5]);
    const Count = inputSchema(
      t.Object({ count: t.Integer({ maximum: 3 }) }),
      t.Object({ count: t.Integer() })
    );
    expect(checkSchema(Count, { count: 9 }).error?.issues[0]?.path).toStrictEqual(['count']);
  });

  it('refines with an issue at the path it names', () => {
    const Period = refineSchema(
      t.Object({ from: t.Integer(), to: t.Integer() }),
      (range) => range.from <= range.to,
      { message: 'must end after it starts', path: ['to'] }
    );
    const input = decodeInput(t.Object({ period: Period }), { period: { from: 5, to: 1 } });
    expect(input).toMatchObject({
      ok: false,
      error: { data: { issues: [{ path: '/period/to', message: 'must end after it starts' }] } },
    });
    const Link = urlSchema({ protocol: /^https$/ });
    expect(checkSchema(Link, 'http://example.test').success).toBe(false);
    expect(checkSchema(Link, 'https://example.test').success).toBe(true);
  });

  it('fills a default, which the wire form leaves optional', () => {
    const Query = t.Object({ limit: defaultSchema(t.Integer(), 10), q: t.String() });
    expect(readSchema(Query, { q: 'x' })).toStrictEqual({ limit: 10, q: 'x' });
    expect((wireInput(Query) as unknown as { required: string[] }).required).toStrictEqual(['q']);
    expect(wireInput(t.Object({ q: t.String() }))).toStrictEqual(t.Object({ q: t.String() }));
  });

  it('drops unknown keys when reading, refuses them in input and keeps them in a loose object', () => {
    const Note = StripObject({ title: t.String() });
    expect(readSchema(Note, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a' });
    expect(decodeInput(Note, { title: 'a', extra: 1 }).ok).toBe(false);
    const Loose = LooseObject(t.Object({ title: t.String() }));
    expect(readSchema(Loose, { title: 'a', extra: 1 })).toStrictEqual({ title: 'a', extra: 1 });
  });
});
