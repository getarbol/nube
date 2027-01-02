import { describe, expect, it } from 'vite-plus/test';

import { t } from '../../src';
import { withoutSecrets } from '../../src/capture';

const text = { type: 'string' };
const secret = { type: 'string', secret: true };
/** A schema written by hand or imported from a document, in keywords that `t` has no function for. */
const written = (schema: object) => t.Unsafe(schema);

describe('withoutSecrets', () => {
  it('leaves out what a tuple marks, and keeps the other positions', () => {
    const sent = ['ana', 'invented-password'];
    expect(withoutSecrets(t.Tuple([t.String(), t.String({ secret: true })]), sent)).toEqual(['ana', null]);
    const standard = { type: 'array', prefixItems: [text, secret] };
    expect(withoutSecrets(written(standard), sent)).toEqual(['ana', null]);
    expect(
      withoutSecrets(written({ type: 'object', properties: { pair: standard } }), { pair: sent }),
    ).toEqual({
      pair: ['ana', null],
    });
  });

  it('reads what follows the positions of a standard tuple', () => {
    const sent = ['ana', 'one', 'two'];
    const rest = (items?: unknown) => written({ type: 'array', prefixItems: [text], items });
    expect(withoutSecrets(rest(), sent)).toEqual(sent);
    expect(withoutSecrets(rest(text), sent)).toEqual(sent);
    expect(withoutSecrets(rest(secret), sent)).toEqual(['ana', null, null]);
    expect(withoutSecrets(rest(false), sent)).toEqual(['ana', null, null]);
  });

  it.each([
    ['then', { properties: { key: secret } }],
    ['else', { properties: { key: secret } }],
    ['dependentSchemas', { kind: { properties: { key: secret } } }],
    ['unevaluatedProperties', secret],
    ['then', { $ref: '#/$defs/Login' }],
    ['then', { $ref: '#/$defs/Gone' }],
  ])('leaves out the whole value when its secret is in a rule it does not follow: %s %j', (keyword, rule) => {
    const $defs = { Login: { properties: { key: secret } } };
    const login = { type: 'object', properties: { kind: text }, if: { required: ['kind'] }, [keyword]: rule };
    const sent = { kind: 'basic', key: 'invented-password' };
    expect(withoutSecrets(written({ ...login, $defs }), sent)).toBeUndefined();
    const holder = written({ type: 'object', properties: { login, note: text }, $defs });
    expect(withoutSecrets(holder, { login: sent, note: 'kept' })).toEqual({ note: 'kept' });
  });

  it.each(['contains', 'unevaluatedItems'])('leaves out a list whose %s marks a secret', (keyword) => {
    const list = written({ type: 'array', [keyword]: secret });
    expect(withoutSecrets(list, ['invented-password'])).toBeUndefined();
  });

  it('keeps a value whose rules mark nothing', () => {
    const order = {
      type: 'object',
      properties: { kind: text, key: text, password: secret },
      if: { properties: { kind: { const: 'express' } } },
      else: { required: ['key'] },
      dependentSchemas: { key: { required: ['kind'] } },
    };
    expect(withoutSecrets(written(order), { kind: 'express', key: 'k', password: 'invented' })).toEqual({
      kind: 'express',
      key: 'k',
    });
  });
});
