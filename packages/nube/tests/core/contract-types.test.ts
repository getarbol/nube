/**
 * What the compiler says about a contract as a person writes it: `tsc` checks this file, and each
 * `@ts-expect-error` fails it once the mistake below it compiles.
 */
import { expect, it } from 'vite-plus/test';

import { defineHandler, defineTool, List, Nullable, t } from '../../src/index';

const Note = t.Object(
  { id: t.String(), object: t.Literal('note'), title: t.String(), pinned: t.Optional(t.Boolean()) },
  { $id: 'Note', additionalProperties: false }
);
const contract = { description: 'Read a note.', input: { noteId: t.String() } };

it('types what a handler answers with its output, so a literal needs no `as const`', () => {
  const one = defineHandler({
    ...contract,
    output: Note,
    handler: ({ input }) => ({ id: input.noteId, object: 'note', title: 'Milk' }),
  });
  const many = defineHandler({
    ...contract,
    output: List(Note),
    async handler({ input }) {
      const titles = await Promise.resolve([input.noteId]);
      return {
        object: 'list',
        hasMore: false,
        data: titles.map((title) => ({ id: title, object: 'note', title, pinned: true })),
      };
    },
  });
  const either = defineHandler({
    ...contract,
    output: t.Union([Note, t.Object({ object: t.Literal('gone') })]),
    handler: ({ input }) =>
      input.noteId ? { id: input.noteId, object: 'note', title: 'Milk' } : { object: 'gone' },
  });
  const tool = defineTool({
    ...contract,
    effect: 'read',
    output: Note,
    handler: ({ input }) => ({ id: input.noteId, object: 'note', title: 'Milk' }),
  });
  const withoutArguments = defineHandler({
    description: 'Say how the service is.',
    output: {
      object: t.Literal('health'),
      up: t.Literal(true),
      retries: t.Union([t.Literal(0), t.Literal(1)]),
      regions: t.Array(t.Union([t.Literal('eu'), t.Literal('us')])),
      database: t.Object({ status: t.Literal('ok') }),
    },
    handler: () => ({ object: 'health', up: true, retries: 1, regions: ['eu'], database: { status: 'ok' } }),
  });
  expect(
    [one, many, either, tool, withoutArguments].every(({ handler }) => typeof handler === 'function')
  ).toBe(true);
});

it('refuses an answer its output does not declare, which would be a 500', () => {
  const wrong = defineHandler({
    ...contract,
    output: Note,
    // @ts-expect-error -- `titel` is misspelled.
    handler: ({ input }) => ({ id: input.noteId, object: 'note', titel: 'Milk' }),
  });
  const extra = defineHandler({
    ...contract,
    output: Note,
    // @ts-expect-error -- the output declares no `ownerEmail`.
    handler: ({ input }) => ({ id: input.noteId, object: 'note', title: 'Milk', ownerEmail: input.noteId }),
  });
  const extraRow = defineTool({
    ...contract,
    effect: 'read',
    output: Note,
    // @ts-expect-error -- a row with more columns than the output, from a query.
    async handler({ input }) {
      const row = await Promise.resolve({ id: input.noteId, object: 'note' as const, title: '', secret: 1 });
      return row;
    },
  });
  const extraInList = defineHandler({
    ...contract,
    output: List(Note),
    // @ts-expect-error -- `data.secret`: the rows of a query, with a column the note does not have.
    async handler({ input }) {
      const row = { id: input.noteId, object: 'note' as const, title: '', secret: 1 };
      const rows = await Promise.resolve([row]);
      return { object: 'list', hasMore: false, data: rows };
    },
  });
  const extraInMap = defineHandler({
    ...contract,
    output: { byId: t.Record(t.String(), Note) },
    // @ts-expect-error -- `byId.….secret`: a row under each key.
    handler: ({ input }) => {
      const row = { id: input.noteId, object: 'note' as const, title: '', secret: 1 };
      return { byId: Object.fromEntries([[row.id, row]]) };
    },
  });
  const extraBelow = defineHandler({
    ...contract,
    output: { found: t.Object({ note: Nullable(Note), related: t.Array(t.Object({ note: Note })) }) },
    // @ts-expect-error -- `found.related.note.secret` and `found.note.secret`: a row inside what the route answers.
    async handler({ input }) {
      const row = { id: input.noteId, object: 'note' as const, title: '', secret: 1 };
      const note = await Promise.resolve(input.noteId ? row : null);
      return { found: { note, related: [{ note: row }] } };
    },
  });
  const literal = defineHandler({
    ...contract,
    output: Note,
    // @ts-expect-error -- the object is a note.
    handler: () => ({ id: '', object: 'page', title: '' }),
  });
  const undeclared = defineHandler({
    ...contract,
    // @ts-expect-error -- the route declares no output.
    handler: ({ input }) => ({ id: input.noteId }),
  });
  expect(
    [wrong, extra, extraRow, extraInList, extraInMap, extraBelow, literal, undeclared].every(
      ({ handler }) => typeof handler === 'function'
    )
  ).toBe(true);
});

/** The JSON type database clients generate, which holds itself. */
type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
/** A value of a class, of which JSON sends the fields. */
class Price {
  readonly amount = 5;
  readonly currency = 'COP';
  format() {
    return `${this.amount} ${this.currency}`;
  }
}

it('takes an answer the compiler cannot see into, and one that carries what JSON never sends', () => {
  const parsed = defineHandler({
    ...contract,
    output: Note,
    handler: ({ input }) => JSON.parse(input.noteId),
  });
  const optional = defineHandler({
    ...contract,
    output: {
      author: t.Union([t.Object({ name: t.String() }), t.Null()]),
      counts: t.Record(t.String(), t.Integer()),
      at: t.Optional(t.Object({ zone: t.String(), offset: t.Optional(t.Integer()) })),
    },
    handler: ({ input }) => ({
      author: input.noteId ? { name: input.noteId } : null,
      counts: { notes: 1, [input.noteId]: 2 },
      at: { zone: 'UTC' },
    }),
  });
  const disposable = defineHandler({
    ...contract,
    output: Note,
    handler: ({ input }) => ({ id: input.noteId, object: 'note', title: '', [Symbol.dispose]: () => {} }),
  });
  const settings = { theme: 'dark', tabs: ['notes'] } as Json;
  const open = defineHandler({
    ...contract,
    output: { settings: t.Unsafe<Json>({}), meta: t.Unsafe<object>({ type: 'object' }) },
    handler: ({ input }) => ({ settings, meta: { read: input.noteId } }),
  });
  const instance = defineHandler({
    ...contract,
    output: { price: t.Object({ amount: t.Number(), currency: t.String() }) },
    handler: () => ({ price: new Price() }),
  });
  const refused = defineHandler({
    ...contract,
    output: Note,
    handler: ({ errors }) => {
      throw errors.FORBIDDEN();
    },
  });
  const declarations = [parsed, optional, disposable, open, instance, refused];
  expect(declarations.every(({ handler }) => typeof handler === 'function')).toBe(true);
});

it('refuses what a contract leaves out, misspells or never declared', () => {
  const handler = () => ({ id: '', object: 'note' as const, title: '' });
  // @ts-expect-error -- every route says what it does.
  const undescribed = defineHandler({ input: contract.input, output: Note, handler });
  const misspelledHint = defineHandler({
    ...contract,
    output: Note,
    // @ts-expect-error -- `idempotnt` is misspelled.
    mcp: { name: 'get_note', idempotnt: true },
    handler,
  });
  const misplaced = defineHandler({
    ...contract,
    output: Note,
    // @ts-expect-error -- the input has `noteId`.
    access: { action: 'read', resource: 'note', id: 'notId' },
    handler,
  });
  const undeclared = defineHandler({
    ...contract,
    output: Note,
    // @ts-expect-error -- errors.ts declares no NOTE_GONE.
    errors: ['NOTE_GONE'],
    handler,
  });
  const unlisted = defineHandler({
    ...contract,
    output: Note,
    handler: ({ errors }) => {
      // @ts-expect-error -- a handler answers the errors its contract lists, and the standard ones.
      throw errors.NOTE_GONE();
    },
  });
  const declarations = [undescribed, misspelledHint, misplaced, undeclared, unlisted];
  expect(declarations.every((declaration) => typeof declaration.handler === 'function')).toBe(true);
});
