# Give each record a prefixed id

An id that names its kind reads well in a URL, a log line and a support ticket. `defineId` makes
ids such as `note_01jfw8c3zqe5s9t0hbg2mz8x4k`: a prefix, `_` and 26 characters. As in Stripe's
`cus_…` and `ch_…`, the prefix says what the id points at. Unlike a random suffix, the 26 characters
encode a UUIDv7, in the [TypeID](https://github.com/jetify-com/typeid) format, so ids sort by when
they were made and each converts to the UUID it holds.

## Define a kind

Define each kind once, beside the resource it names.

```ts
import { defineId } from '@arbol-ai/nube/schemas';

export const NoteId = defineId('note');

const id = NoteId.create(); // 'note_01jfw8c3zqe5s9t0hbg2mz8x4k'
NoteId.is(id); // true
NoteId.is('invoice_01jfw8c3zqe5s9t0hbg2mz8x4k'); // false
```

A prefix is lowercase letters, with `_` only between them, up to 63 characters: `note`,
`invoice_line`. Anything else throws when the module loads. `create()` returns the type
`` `note_${string}` ``, so an invoice id cannot be passed where a note id is expected.

## Use it in an operation

`NoteId.schema` is a string with the id's pattern, a description and an example. Use it for a
path field, an input field or an output field. A wrong kind, an uppercase id or a cut-off id is
refused as `INVALID_INPUT` before the handler runs.

```ts
// routes/v1/notes/$noteId/index.get.ts
export default defineHandler({
  description: 'Read one note in the current organization.',
  permissions: [Scope.NOTES_READ],
  mcp: 'get_note',
  input: { noteId: NoteId.schema },
  output: Note,
  handler: ({ note }) => note,
});
```

The schema is a plain string with a `pattern`, so every MCP host reads it in a tool input. The
[route reference](../../.agents/skills/nube/references/routes.md) shows the middleware that
loads `note`.

The same kind names the resource and its lists. `NoteId.object` is the literal `'note'`, the
`object` field every note carries after its `id`; `ListQuery(NoteId)` makes `startingAfter` and
`endingBefore` take note ids only:

```ts
export const Note = t.Object(
  { id: NoteId.schema, object: NoteId.object, title: t.String({ description: 'The title.' }) },
  { $id: 'Note', additionalProperties: false }
);

// routes/v1/notes/index.get.ts
input: ListQuery(NoteId, { q: t.Optional(t.String({ maxLength: 80, description: 'Text to find.' })) }),
output: List(Note), // NoteList
```

## Store it

In a `text` column, store the id as it is, typed by its kind, and let Drizzle make it:

```ts
import type { TypeId } from '@arbol-ai/nube';
import { pgTable, text } from 'drizzle-orm/pg-core';

export const notes = pgTable('notes', {
  id: text()
    .$type<TypeId<'note'>>()
    .primaryKey()
    .$defaultFn(() => NoteId.create()),
  organizationId: text().notNull(),
  title: text().notNull(),
});
```

A row's `id` is then a `note_…` id, which `listRange(query)` bounds as it is when the query is a
`ListQuery<TypeId<'note'>>`. The [database guide](database.md) shows the list.

In a `uuid` column, which takes 16 bytes, convert at the edge of the database:
`NoteId.toUuid(id)` before you write or filter, and `NoteId.fromUuid(row.id)` when you read.
Postgres 18 makes the same kind of UUID with `uuidv7()`, so a row the database created converts too.
Any TypeID library (JavaScript, Go, Python, Rust and others) reads these ids and makes ones this
function reads.

## What an id promises

- Ids made in one isolate sort in the order they were made, also within one millisecond: each UUIDv7
  carries a 12-bit counter (RFC 9562, method 1) that starts at a random value each millisecond. Ids from
  different isolates sort by the millisecond of each machine's clock.
- Each id has 62 random bits beside the time and the counter, drawn from `crypto.getRandomValues`, as is
  the counter's start.

An id is not a secret and not a permission. Anyone who holds one learns when the record was
made, to the millisecond. Check the organization on every read, as for any id. For an invitation
link, a reset link or a token, use 128 random bits that carry no time, such as `crypto.randomUUID()`.
