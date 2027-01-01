import { expect, expectTypeOf, it } from 'bun:test';

/**
 * What the compiler says about a contract as a person writes it: `tsc` checks this file, and each
 * `@ts-expect-error` fails it once the mistake below it compiles.
 */
import type { TObject, TProperties } from 'typebox';

import { routeDeclarations } from '../../src/core/application/handler';
import type { OperationErrors } from '../../src/core/application/handler';
import type { StandardCode } from '../../src/core/errors/standard';
import { defineHandler, defineTool, List, Nullable, t } from '../../src/index';
import type { EventSink, Invocation } from '../../src/index';
import { known, NoteId } from '../ids';

const Note = t.Object(
  { id: t.String(), object: t.Literal('note'), title: t.String(), pinned: t.Optional(t.Boolean()) },
  { $id: 'Note', additionalProperties: false },
);
const contract = { description: 'Read a note.', input: { noteId: NoteId.schema } };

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
    [one, many, either, tool, withoutArguments].every(({ handler }) => typeof handler === 'function'),
  ).toBe(true);
});

it('types a choice written in the contract itself by the values it lists', () => {
  const choice = defineHandler({
    ...contract,
    input: { state: t.Enum(['open', 'done']), size: t.Optional(t.Enum([1, 2])) },
    output: { state: t.Enum(['open', 'done']) },
    handler: ({ input }) => {
      const chosen: { state: 'open' | 'done'; size?: 1 | 2 } = input;
      return { state: chosen.state };
    },
  });
  const wrong = defineHandler({
    ...contract,
    output: { state: t.Enum(['open', 'done']) },
    // @ts-expect-error -- `closed` is not one of the states.
    handler: () => ({ state: 'closed' }),
  });
  expect([choice, wrong].every(({ handler }) => typeof handler === 'function')).toBe(true);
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
      ({ handler }) => typeof handler === 'function',
    ),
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

it('lets a project write its own helper around a contract, generic in its fields', () => {
  const saves = <I extends TProperties>(input: I) =>
    defineHandler({
      description: 'Save a note.',
      input,
      output: { saved: t.Boolean() },
      handler: () => ({ saved: true }),
    });
  const reads = <I extends TObject>(input: I) =>
    defineTool({
      description: 'Read a note.',
      effect: 'read',
      input,
      output: Note,
      handler: () => ({}) as never,
    });
  const saved = saves({ title: t.String() });
  const title: Parameters<typeof saved.handler>[0]['input']['title'] = 'Milk';
  expect([saved.input, reads(t.Object({ noteId: NoteId.schema })).input, title]).toHaveLength(3);
});

it('refuses a field of a contract that holds no schema, and says what to write', () => {
  const handler = () => undefined as never;
  const nested = defineHandler({
    ...contract,
    // @ts-expect-error -- the fields of `note` go inside t.Object({ … }).
    output: { note: { id: t.String() } },
    handler,
  });
  const text = defineHandler({
    ...contract,
    // @ts-expect-error -- a type is t.String(), not its name.
    output: { id: 'string' },
    handler,
  });
  const constructor = defineHandler({
    ...contract,
    // @ts-expect-error -- `String` is a function of JavaScript.
    output: { id: String },
    handler,
  });
  const uncalled = defineHandler({
    ...contract,
    // @ts-expect-error -- `t.String` was not called.
    output: { id: t.String },
    handler,
  });
  const nestedInput = defineTool({
    description: 'Read a note.',
    effect: 'read',
    // @ts-expect-error -- the fields of `filter` go inside t.Object({ … }).
    input: { filter: { title: t.String() } },
    handler,
  });
  const written = defineHandler({
    ...contract,
    input: { ...contract.input, any: t.Any(), note: { ...Note, description: 'The note.' } },
    output: { note: Note, notes: t.Array(Note), raw: t.Unsafe<string>({ type: 'string' }) },
    handler,
  });
  const foreign = defineHandler({
    ...contract,
    // @ts-expect-error -- the schema of another library.
    output: { id: { '~standard': { version: 1, vendor: 'other' }, type: 'string' } },
    handler,
  });
  const declarations = [nested, text, constructor, uncalled, nestedInput, written, foreign];
  expect(declarations.every((declaration) => typeof declaration.handler === 'function')).toBe(true);
});

it('refuses what a contract leaves out, misspells or never declared', () => {
  const handler = () => ({ id: '', object: 'note' as const, title: '' });
  // @ts-expect-error -- every route says what it does.
  const undescribed = () => defineHandler({ input: contract.input, output: Note, handler });
  expect(undescribed).toThrow('defineHandler needs a description');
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
  const declarations = [misspelledHint, misplaced, undeclared, unlisted];
  expect(declarations.every((declaration) => typeof declaration.handler === 'function')).toBe(true);
});

it('types the events a handler sends with those its contract declares', () => {
  const progress = defineHandler({
    ...contract,
    output: Note,
    events: {
      step: t.Union([t.Literal('read'), t.Literal('sent')]),
      color: t.Optional(t.Enum(['red', 'blue'])),
    },
    handler: ({ input, events }) => {
      events?.send({ step: 'read' });
      events?.send({ step: 'sent', color: 'blue' });
      const stopped: boolean | undefined = events?.signal.aborted;
      return { id: input.noteId, object: 'note', title: String(stopped) };
    },
  });
  const either = defineHandler({
    ...contract,
    events: t.Union([t.Object({ read: t.Integer() }), t.Object({ sent: t.Integer() })]),
    handler: async ({ events }) => {
      events?.send({ read: 1 });
      events?.send(await Promise.resolve({ sent: 1 }));
      return {};
    },
  });
  const mistaken = defineHandler({
    ...contract,
    events: {
      step: t.Union([t.Literal('read'), t.Literal('sent')]),
      color: t.Optional(t.Enum(['red', 'blue'])),
    },
    handler: ({ events }) => {
      // @ts-expect-error -- `events` declares no step 'stopped'.
      events?.send({ step: 'stopped' });
      // @ts-expect-error -- nor a color 'green'.
      events?.send({ step: 'read', color: 'green' });
      // @ts-expect-error -- nor the field `stop`.
      events?.send({ step: 'read', stop: 1 });
      // @ts-expect-error -- the caller may have asked for no events, and then there is nowhere to send them.
      events.send({ step: 'read' });
      return {};
    },
  });
  const undeclared = defineHandler({
    ...contract,
    handler: (args) => {
      // @ts-expect-error -- the contract declares no events, so nobody would read one.
      args.events?.send({ step: 'read' });
      return {};
    },
  });
  const tool = () =>
    defineTool({
      ...contract,
      effect: 'read',
      // @ts-expect-error -- only a route sends events.
      events: { step: t.String() },
      handler: () => ({}),
    });
  expect(tool).toThrow('defineTool does not take events.');
  const declarations = [progress, either, mistaken, undeclared];
  expect(declarations.every((declaration) => typeof declaration.handler === 'function')).toBe(true);
});

it("leaves alone what context.ts prepares under the name `events`, which is a project's own", () => {
  const withCalendar = routeDeclarations<{ events: { listEvents: (day: string) => string[] } }>();
  const agenda = withCalendar({
    ...contract,
    handler: ({ events }) => {
      const names: string[] = events.listEvents('2026-12-24');
      return names.length > 0 ? {} : {};
    },
  });
  expect(typeof agenda.handler).toBe('function');
});

it('hands the events of a handler to a helper of the project, by their own type or with the whole call', () => {
  const send = (events: EventSink<{ step: string }> | undefined) => events?.send({ step: 'read' });
  const audit = (call: Invocation<unknown>) => call.principal.organizationId;
  const progress = defineHandler({
    ...contract,
    events: { step: t.String() },
    handler: (args) => {
      send(args.events);
      return audit(args) ? {} : {};
    },
  });
  expect(typeof progress.handler).toBe('function');
});

it('reports a mistake in a handler where it is, and nowhere else', () => {
  const route = defineHandler({
    ...contract,
    output: Note,
    handler: ({ input }) => {
      // @ts-expect-error -- the input has `noteId`.
      const id = input.noteID;
      return { id, object: 'note', title: 'Milk' };
    },
  });
  expect(route.handler).toBeTypeOf('function');
});

it('hands every handler the standard errors an operation may answer, each with the data it takes', () => {
  // Routing, admission and reading a body answer these, before a handler could.
  type AnsweredBefore =
    | 'NOT_FOUND'
    | 'HTTP_METHOD_NOT_ALLOWED'
    | 'UNAUTHORIZED'
    | 'REQUEST_TOO_LARGE'
    | 'UNSUPPORTED_MEDIA_TYPE';
  expectTypeOf<keyof OperationErrors<never>>().toEqualTypeOf<Exclude<StandardCode, AnsweredBefore>>();
  const route = defineHandler({
    ...contract,
    handler: ({ input, errors }) => {
      if (input.noteId === known.note(1)) {
        throw errors.FEATURE_NOT_ENABLED({ features: ['locks'] });
      }
      if (input.noteId === known.note(2)) {
        // @ts-expect-error -- it says which features are missing.
        throw errors.FEATURE_NOT_ENABLED();
      }
      throw errors.FORBIDDEN();
    },
  });
  expect(route.handler).toBeTypeOf('function');
});
