# Typed HTTP routes

## Start with a resource

For a note, put list and create in `routes/v1/notes/index.get.ts` and `index.post.ts`.
Use `$noteId.get.ts` for one item, or `$noteId/index.get.ts` when the item has children.
Choose one spelling. A duplicate verb and path fails generation. The default base is `/api`.
Review `http.basePath` before documenting a URL. Quote paths with `$` in a shell.

Use `list`, `get`, `create`, `update` and `delete` consistently. An action such as `cancel`
can deserve a separate route when it changes business state. Include path parameters in
the input. GET reads remaining values from the query. Writes normally read JSON. A lookup is a
GET, also by a patient's document: mark that field `secret: true` and never put it in the path.
Preserve the original operation ID, path, status and effect on a migration.
Both `$noteId` and `[noteId]` denote `{noteId}`. The note route below maps to
`GET /api/v1/notes/{noteId}`, operation `getNote`, client method `api.notes.get`
and MCP tool `get_note`.

## One projection

```ts
// lib/notes/schemas.ts
import { defineId, t } from '@arbol-ai/nube/schemas';
import type { Static, TypeId } from '@arbol-ai/nube/schemas';

// note_01jfw8c3zqe5s9t0hbg2mz8x4k: the kind, then a time-ordered UUIDv7 in the TypeID format.
export const NoteId = defineId('note');
export type NoteId = TypeId<'note'>;
export const Note = t.Object(
  {
    id: NoteId.schema,
    object: NoteId.object,
    title: t.String({ minLength: 1, maxLength: 120, description: 'The title shown to readers.' }),
  },
  { $id: 'Note' }
);
export type Note = Static<typeof Note>;
export const CreateNote = t.Pick(Note, ['title']);
export type CreateNote = Static<typeof CreateNote>;
```

Use `t` from the root for Worker-only modules. Use the runtime-free schemas entry when a
browser shares the module. A public field needs a meaningful description, limits and explicit
nullability. Distinguish a missing property from a supplied null. Reuse a schema name only for
the same shape. Mark credentials `secret: true` and exclude them from result projections.
Health data is HL7 FHIR: a patient, a condition, an encounter or a diagnosis comes from `@arbol-ai/nube/fhir`, and is stored and answered in that
shape. Never write a second shape for one of them, nor for a country: `output: PatientRDA` takes the `Patient` you keep and `output: AmbulatoryRDA` the visit, both of `@arbol-ai/nube/fhir/colombia`, as do those of `/fhir/united-states` and `/fhir/international`, and what the record lacks answers 409 `RECORD_INCOMPLETE` by itself: read [the guide](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md) first; for a tool's input, take the few fields it needs with `t.Pick`. An object of your own takes the
[names](conventions.md#one-name-for-each-thing) that FHIR gives its fields. What a payer's portal says of a person is
no FHIR: answer `Affiliation` or `List(Authorization)`, from the root, with the table of `payerMapping`: each field by the title it has in the portal. `status` is a code and
`payerStatus` the payer's word; two words that say different things never share a code. Nothing is `null`: `blankFields` names what the portal leaves blank. An instant goes out in UTC, with the payer's `timeZone` beside it. The input is `PayerDocument(['CC', 'TI', 'NU'])`, with the types that the portal can look for, and never a list typed by hand, which the build refuses; those that only payers have are never for FHIR. Two documents are the same one when `readDocument` answers the same of both, and two words when `comparableText` does. A word nobody mapped is `custom`, also for a `documentType` and a `sex`, and a field nobody named
goes in `customFields`: name them in the table, never in another field. Read days with `readDay`, names in `details` with `readName`, phone numbers with `readPhone`, results with `readObservedValue`, and codes with `Cups.read`; an amount is `quantity(95, 'mg/dL')`. A code of the payer's own is `payerServiceCode`; never derive `serviceCode` from it.

For Drizzle, take column schemas from `createSelectSchema(notes, { title: (title) => t.String({ ...title, description }) })`
of `drizzle-orm/typebox` and build `Note` with `t.Object({ id: NoteId.schema, object: NoteId.object, … }, { $id: 'Note' })`.
Declare a timestamp as `Timestamp` and a day as `Day`: text in JSON, `Temporal` in code. Answer a column with `row.createdAt.toTemporalInstant()`.
Derive input with `t.Pick`, `t.Omit` and `t.Partial`. Never spread a database row into a response, and read a JSON column with
`readSchema`, which drops the fields its schema does not name: one left there by an older version fails the answer.
For lists use `ListQuery` and `List`, and answer the rows of `findMany({ ...page, where: { ...page.where, organizationId } })` (or `sliceList` in memory); for a search `SearchQuery`, `SearchResult`
and `searchRange` with `searchPage`; the [API conventions](conventions.md#lists) show the route and the query.

## Choose the narrowest place to load data

| Where | When it runs | What to return |
| --- | --- | --- |
| `context.ts` with `defineContext` | Every admitted operation, before folder middleware | A small set of request dependencies shared across operations, or a supported failure |
| `_middleware.ts` with `defineMiddleware` | Only operations under its folder, from outer to inner | A declared error or `next({ note })` with the loaded parent |
| `defineHandler` | One operation after the applicable checks | The projected resource or a thrown `errors.CODE()` |

Nube authenticates, checks permission and validates input before preparing operation
context. Put request-wide dependencies in `context.ts`. For Postgres, prepare a Drizzle database on the
Hyperdrive binding per operation, as the [database guide](https://github.com/getarbol/nube/blob/main/docs/guides/database.md) shows:

```ts
// context.ts
import { defineContext } from '@arbol-ai/nube';

import { database } from '#database';

export default defineContext(({ env }) => {
  const db = database(env.DATABASE);
  return { db };
});
```

`database` passes a request-local `pg.Pool` with `max: 1` to `drizzle({ client, relations })`.
The first query opens the connection. Inside `db.transaction`, query through `tx` only.

Keep a single-use query in the function of its operation. For several children sharing one parent, use
folder middleware. A private note lookup there will never slow down an unrelated collection
or force a collection route to provide an item ID.

```ts
// routes/v1/notes/$noteId/_middleware.ts
import { defineMiddleware } from '@arbol-ai/nube';

import type { Note } from '#lib/notes/schemas';

export default defineMiddleware({
  errors: ['NOTE_NOT_FOUND'],
  async handler({ auth, db, input, errors }, next) {
    const row = await db.query.notes.findFirst({
      where: { organizationId: auth.organizationId, id: input.noteId },
      columns: { id: true, title: true },
    });
    if (!row) {
      throw errors.NOTE_NOT_FOUND();
    }
    const note: Note = { id: row.id, object: 'note', title: row.title };
    return next({ note });
  },
});
```

Register `NOTE_NOT_FOUND` in `errors.ts`. The query assumes a registered `notes` table.
Middleware runs outermost first. Throw one of its errors or return the result of one `next` call. Add
only new fields. A missing record and another tenant's private record look the same.

`next` throws what failed behind it unexpectedly, such as a driver's error; an `errors.CODE()` thrown there is already an
answer. A middleware may catch such a failure and throw one of its errors in its place, which is what the caller reads.
Nothing logs the failure then, so report it with `reportUnexpected`. One that catches it and returns nothing answers
`INTERNAL_ERROR`.

```ts
// routes/v1/notes/$noteId/index.get.ts
import { Scope } from '#auth';
import { Note, NoteId } from '#lib/notes/schemas';
import { defineHandler } from '#nube/routes/v1/notes/$noteId';

export default defineHandler({
  description: 'Read one note in the current organization.',
  permissions: [Scope.NOTES_READ],
  mcp: true,
  input: { noteId: NoteId.schema },
  output: Note,
  handler: ({ note }) => note,
});
```

The import from the nearest generated ancestor infers `note`. For `routes/_middleware.ts`
use `#nube/routes/index`. With no folder middleware, import from `@arbol-ai/nube`.
The child still declares its path fields. The folder's errors are added automatically.
Declare the operation's own beside them. The permission above is a scope the token's
issuer grants. Name scopes once with `defineScopes` in `auth.ts` and import `Scope` from `#auth`.
Declare `actorKinds` when only people or only services may call, or `credentials` when only
some may be presented, such as `['session']`. The operation's page, `llms.txt` and `permissions.md`
say it in words, so the description need not. A route that needs a feature the organization enables declares
`requires: Feature.CALENDAR_SYNC`, with `Feature` from `#features`; the handler asks
`await features.has(Feature.ANALYTICS)`. See [identity](identity.md#require-a-feature-the-organization-enabled).

## Read what the compiler says

The contract types its handler, so write the contract first and answer plain literals:

- `object: 'note'` needs no `as const`, in the answer or in a `.map()` inside it. A value built before the `return`, such
  as a `const note = { object: 'note' }`, is typed on its own: annotate it, `const note: Note = …`, or return it directly.
- `'declare this field in output'` means the route answers a value and declares no `output`.
- `'fields the output does not declare': "ownerEmail"` means the answer has a field `output` lacks, often a column of a
  query's row, and `"note.ownerEmail"` one inside it. Declare it, or select the columns the caller needs. At run time it
  would be `INTERNAL_ERROR`.
- `has no properties in common with type 'TypeBoxType'`, or `does not exist in type 'TypeBoxType'`, means a field of `input`
  or `output` holds no schema: `{ id: 'string' }` is `{ id: t.String() }`, and `{ note: { id: t.String() } }` is
  `{ note: t.Object({ id: t.String() }) }`.
- `'declare the error in errors.ts first'` means the project's catalog lacks the code. A code that `errors` leaves out is
  not on the handler's `errors` either.

`vp exec nube check` finds what types cannot, such as a path parameter its input lacks, or a rule of a schema that nothing
keeps: `maxLenght`, a `maximum` on a text, `format: 'datetime'`, a default its own schema refuses. It names the file, the
operation and the field, and says what to write there: write that, and run it again. A keyword of your own in a schema
starts with `x-`.

## Move a route

When a route changes its method or its path, rename its file and leave one at the former address that exports it:

```ts
// routes/v1/notes/search.post.ts, now search.get.ts
export { default } from './search.get';
```

It is the same operation with the same scope, effect and errors, for whoever still calls it there, and every rule reads its
own name, `getNotesSearch`. OpenAPI and MCP name only the new address, and traces name this one `getNotesSearchByPost`. Never
copy the contract. Delete the file when nobody calls it.

## Answer a caller without a token

Everything HTTP lives in `routes/`, and the version says which kind a file is:

| | `routes/v1/visits/index.post.ts` | `routes/hooks/lab-results.post.ts` |
| --- | --- | --- |
| Address | `POST /api/v1/visits` | `POST /hooks/lab-results`; `$name` segments below the first are in `context.params` |
| Default export | `defineHandler({ … })` | A function `(request, env, context)` that answers a `Response` |
| Caller | Verified by Nube before the handler | **Anyone.** Verify it yourself, before anything else |
| Input and output | Checked against the contract | Whatever the function reads and answers |
| MCP, OpenAPI, typed client, middleware | Yes | No |

Write one outside the version only for a caller that cannot send a token of yours: a provider's webhook, a sign-in
callback, a landing page. Never put business data there. `defineHandler` outside a version, and a plain function inside
one, stop the build. The folder is the address, below `/api` too: a webhook a provider already calls at
`/api/webhooks/lab-results` stays there as `routes/api/webhooks/lab-results.post.ts`.

For a webhook, export `webhook({ secret, event, handle })` from `@arbol-ai/nube/webhook`: it verifies the Standard Webhooks
signature and checks the body against `event` before `handle` runs. For a sender with a signature of its own, give `verify`
in place of `secret`, with `verifyHmacSignature` or `verifyTimestampedSignature`. For a private file, export the `serve` of
`privateFiles` from `@arbol-ai/nube/files`.

## Review the boundary

Run `nube prepare` and check the inferred input, context and client method. Use `nube check`
and typecheck. Nube enforces the operation result once. Validate untrusted provider responses,
stored rows and independently callable entrypoints where they enter. Keep protocol parsing out
of the public schema. For an upload set `http.body` to `'bytes'` and call `body.read()`,
and for a download state `output: Attachment`: see
[files](https://github.com/getarbol/nube/blob/main/docs/guides/files.md). For a stream declare in `events` what one event is,
and send each with `events?.send(event)`: it is undefined for a caller that asked for the answer alone. Declare `task` for
asynchronous work.

For a WebSocket use a file such as `routes/v1/notes/$noteId/live.upgrade.ts`.
Export a function taking `(request, env, params)` and returning the upgrade response.
Verify a short-lived, single-use ticket bound to the target before accepting. An upgrade
bypasses operation middleware and adds no OpenAPI or MCP operation. For a separate browser origin, set `http.cors.origin` to an
exact allowlist in `nube.config.ts`. It covers HTTP operations only. Continue to check
the token and enforce permissions on each operation.
