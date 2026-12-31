/**
 * What a page may send: a field with a default may be left out wherever it is, as the published contract and
 * the Worker have it.
 */
import { expectTypeOf } from 'bun:test';

import { defineHandler, t } from '../../src';
import type { ClientRoute } from '../../src/client';
import { NoteId } from '../ids';

const createShelf = defineHandler({
  description: 'Create a shelf.',
  permissions: false,
  input: {
    shelfId: t.String({ pattern: '^shelf_' }),
    size: t.Integer({ default: 3 }),
    label: t.Optional(t.String()),
    look: t.Object({ color: t.String({ default: 'red' }), depth: t.Integer() }),
    lamp: t.Union([
      t.Object({ kind: t.Literal('led'), watts: t.Integer({ default: 5 }) }),
      t.Object({ kind: t.Literal('none') }),
    ]),
    books: t.Optional(t.Array(t.Object({ title: t.String(), copies: t.Integer({ default: 1 }) }))),
    owners: t.Record(t.String(), t.Object({ share: t.Integer({ default: 100 }) })),
    corner: t.Tuple([t.Integer(), t.Object({ height: t.Integer({ default: 0 }) })]),
    both: t.Intersect([t.Object({ wide: t.Integer({ default: 1 }) }), t.Object({ tall: t.Integer() })]),
    tags: t.Array(t.String()),
  },
  output: { shelfId: t.String() },
  handler: ({ input }) => ({ shelfId: input.shelfId }),
});
const written = {
  type: 'object',
  properties: {
    shelfId: { type: 'string', pattern: '^shelf_' },
    size: { type: 'integer', default: 3 },
    label: { type: 'string' },
    look: {
      type: 'object',
      properties: { color: { type: 'string', default: 'red' }, depth: { type: 'integer' } },
    },
    lamp: {
      anyOf: [
        { type: 'object', properties: { kind: { const: 'led' }, watts: { type: 'integer', default: 5 } } },
        { type: 'object', properties: { kind: { const: 'none' } } },
      ],
    },
    books: {
      type: 'array',
      items: {
        type: 'object',
        properties: { title: { type: 'string' }, copies: { type: 'integer', default: 1 } },
      },
    },
    owners: {
      type: 'object',
      patternProperties: {
        '^.*$': { type: 'object', properties: { share: { type: 'integer', default: 100 } } },
      },
    },
    corner: {
      type: 'array',
      items: [
        { type: 'integer' },
        { type: 'object', properties: { height: { type: 'integer', default: 0 } } },
      ],
    },
    both: {
      allOf: [
        { type: 'object', properties: { wide: { type: 'integer', default: 1 } } },
        { type: 'object', properties: { tall: { type: 'integer' } } },
      ],
    },
    tags: { type: 'array', items: { type: 'string' } },
  },
} as const;
interface Described {
  name: 'createShelf';
  method: 'PUT';
  path: '/v1/shelves/{shelfId}';
  input: typeof written;
  invalidates: readonly [];
  errors: readonly [];
  effect: 'write';
}

expectTypeOf<ClientRoute<typeof createShelf, Described>['input']>().toEqualTypeOf<{
  shelfId: string;
  size?: number;
  label?: string;
  look: { color?: string; depth: number };
  lamp: { kind: 'led'; watts?: number } | { kind: 'none' };
  books?: { title: string; copies?: number }[];
  owners: Record<string, { share?: number }>;
  corner: [number, { height?: number }];
  both: { wide?: number } & { tall: number };
  tags: string[];
}>();

const filed = defineHandler({
  description: 'File a note.',
  permissions: false,
  input: t.Union([
    t.Object({ noteId: NoteId.schema, by: t.Literal('date'), days: t.Integer({ default: 7 }) }),
    t.Object({ noteId: NoteId.schema, by: t.Literal('name') }),
  ]),
  output: {},
  handler: () => ({}),
});
interface DescribedUnion extends Omit<Described, 'path' | 'input'> {
  path: '/v1/notes/{noteId}/file';
  input: {
    readonly anyOf: readonly [
      { readonly properties: { noteId: object; by: object; days: { default: 7 } } },
      { readonly properties: { noteId: object; by: object } },
    ];
  };
}
expectTypeOf<ClientRoute<typeof filed, DescribedUnion>['input']>().toEqualTypeOf<
  { noteId: string; by: 'date'; days?: number } | { noteId: string; by: 'name' }
>();
