/** A GET's query as its declared fields: each read as its kind, and a refusal that names the field and no value. */
import { expect, it } from 'vite-plus/test';

import { queryInput } from '../../src/core/http/query';
import type { QueryKind } from '../../src/core/http/query';

const kinds = new Map<string, QueryKind>([
  ['active', 'boolean'],
  ['limit', 'integer'],
  ['ratio', 'number'],
  ['tags', 'list'],
]);
const queried = (query: string) => queryInput(kinds, new URLSearchParams(query));

it('reads each field as its kind', () => {
  expect(queried('active=true&limit=2&ratio=0.5&tags=a,b&note=x')).toEqual({
    ok: true,
    value: { active: true, limit: 2, ratio: 0.5, tags: ['a', 'b'], note: 'x' },
  });
});

it.each([
  ['active=yes', 'active', 'must be boolean: true or false'],
  ['limit=two', 'limit', 'must be integer'],
  ['ratio=.5', 'ratio', 'must be number'],
  ['tags=a,,b', 'tags', 'must be values separated by commas'],
  ['limit=1&limit=2', 'limit', 'must be sent once'],
])('names the field of %s', (query, field, message) => {
  expect(queried(query)).toEqual({ ok: false, error: { field, message } });
});
