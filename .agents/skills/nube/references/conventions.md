# API conventions

One house style for every route, so that a client, an agent and a reviewer can guess the next
route from the last one. The model is Stripe's API: plural resources, objects that say what they
are, lists paged by ids, and errors with a stable code. Nube derives most names from the file's
path and method: keep the derived name unless an existing contract fixes another.

## Paths and files

| Rule                                                                            | Example                                    |
| ------------------------------------------------------------------------------- | ------------------------------------------ |
| The version comes first, under the base path (`/api` by default)                | `GET /api/v1/notes`                        |
| A resource is a plural, kebab-case noun                                         | `routes/v1/care-plans/`                    |
| A path parameter is the resource's ID in camelCase                              | `$noteId` (or `[noteId]`), never `$id`     |
| List and create share the collection's `index`                                  | `index.get.ts`, `index.post.ts`            |
| One item is `$<id>.<method>.ts`, or a folder when it has children               | `$noteId.get.ts`, `$noteId/index.patch.ts` |
| A state change with its own effect is a POST to a verb under the item           | `$noteId/archive.post.ts` → `archiveNote`  |

Methods are `get`, `post`, `put`, `patch` and `delete`. One method and path has one file.
A route is published in OpenAPI only when it says `openapi: true`, as it is an MCP tool only when it
says `mcp: '<name>'`. Leave `openapi` off to keep a route, such as a staff-only one, unpublished: it is
still served, scope-checked, in the generated client and in the API's `scopes_supported`. Publishing is not
authorization: the scope is, whether the route is listed or not.

## Names

| What                | Convention                                                   | Example                              |
| ------------------- | ------------------------------------------------------------ | ------------------------------------ |
| Operation ID        | Verb and resource in camelCase, derived from method and path | `listNotes`, `getNote`, `createNote` |
| Title (summary)     | Declared, or the first sentence of the description           | `title: 'Get a note'`                |
| Group (OpenAPI tag) | The first segment after the version, in words                | `Notes`                              |
| MCP tool            | The operation ID in snake_case, with `mcp: true`             | `get_note`                           |
| Scope value         | `<namespace>:<resource>:<action>`, lowercase                 | `notebook:notes:read`                |
| Scope key           | Resource and action in UPPER_SNAKE_CASE, from `defineScopes` | `Scope.NOTES_READ`                   |
| Failure code        | UPPER_SNAKE_CASE, resource then state                        | `NOTE_NOT_FOUND`, `NOTE_ARCHIVED`    |
| Schema `$id`        | A PascalCase noun; a list is `<Item>List`                    | `Note`, `NoteList`                   |
| Schema constant     | The same PascalCase name as its `$id`, without `Schema`      | `const Note`, `type Note`            |
| Schema builder      | PascalCase, as `t.Object`: what it makes is a schema         | `List(Note)`, `Deleted(NoteId)`      |
| Value helper        | camelCase: what it makes is a value, as a `Reference` is     | `referenceTo('Patient', patientId)`  |
| Input of a write    | `Create<Item>`, `Update<Item>`, from the item's projection   | `CreateNote`, `UpdateNote`           |
| Object type         | `object`: the kind in snake_case, the same as the id prefix  | `object: 'note'`, `'care_plan'`      |
| Field               | camelCase; an ID crossing a boundary names its resource      | `noteId`, `createdAt`                |
| ID value            | `defineId('note')`: the kind, then a UUIDv7                  | `note_01jfw8c3zqe5s9t0hbg2mz8x4k`    |

The verbs are `list`, `get`, `create`, `update` and `delete`, plus a domain verb (`cancel`,
`archive`, `publish`) for a transition with its own effect. [Code and performance](code.md)
names private helpers.

### Choose a new name

A small set of plain words, each with one meaning, as Google asks of its own APIs in [AIP-190](https://google.aip.dev/190) and
[AIP-140](https://google.aip.dev/140). Before you add a name:

1. **Use the word that exists**: FHIR's, then [the one below](#one-name-for-each-thing), then the project's. Two words for one thing
   are a mistake, and so is one word for two.
2. **Name what it is, and take what varies as a field.** A country, a payer or a provider in a name asks for one more function each time.
3. **Leave out what is always true.** `documentNumber`, not `patientDocumentNumber`, where every document is a patient's.
4. **Say whose it is when a word fits anything**: `payerStatus` beside `status`, never `status2` or `info`.
5. **Prefer the everyday word**, `delete` over `erase`: English is a second language for many who read it.

| Instead of                               | Write                                               |
| ---------------------------------------- | --------------------------------------------------- |
| `colombianIdentifier`, `usIdentifier`    | `documentIdentifier({ documentType: 'CC', … })`     |
| `colombianInsurer`, `usInsurer`          | `payerReference({ country: 'US', … })`              |
| `toDocument(AmbulatoryRDA, visit)`       | `output: AmbulatoryRDA`, and the handler returns the visit |

## Fields

A field has one name everywhere: camelCase in TypeScript, in JSON, in the path and in the query string, and the same words
in snake_case in its [column](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#name-tables-and-columns).
The end of the name says what the value is, so nobody opens the schema to find out:

| Ends in                  | Holds                                                  | Example                                 |
| ------------------------ | ------------------------------------------------------ | --------------------------------------- |
| `Id`                     | The ID of another resource; its own is `id`            | `ownerId`                               |
| `At`                     | An instant, RFC 3339                                   | `createdAt`, `archivedAt`               |
| `On`                     | A `Day`, `YYYY-MM-DD`; `birthDate` keeps its usual name | `dueOn`                                 |
| `By`                     | The ID of who did it                                   | `createdBy`                             |
| `Count`                  | How many                                               | `attemptCount`                          |
| A unit                   | A quantity in that unit                                | `sizeBytes`, `timeoutMs`, `ttlSeconds`  |
| `Percent`                | 0 to 100                                               | `discountPercent`                       |
| `Minor`                  | Money, an integer in the minor unit of its `currency`  | `priceMinor`                            |
| `Url`, `Sha256`          | An absolute URL; a hash, with its algorithm            | `sourceUrl`, `contentSha256`            |

- A plural is an array: `notes` holds notes, and `noteCount` says how many there are.
- A boolean is an adjective, without `is` or `has`: `active`, `pinned`. When the moment matters too, it is an optional
  instant: `archivedAt`, not `archived`. `hasMore`, in lists, is the exception.
- `status` is where something is in its life, and `kind` which sort of thing it is. Their values are lowercase, in
  snake_case.
- A value out of a few is `t.Enum([…], { $id: 'NoteStatus' })`, declared once and named, so every field, filter and client shares it. A choice
  among objects is a `t.Union` of named ones, told apart by a required `type`: see
  [Choices](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#choices).
- A chat, a thread or a call is a `Conversation`, and what is said in it a list of `Message`, both from `@arbol-ai/nube/schemas`.
- `startsAt` and `endsAt` are planned; `startedAt` and `endedAt` happened.
- An ID that another system gave is `externalId`, beside the `source` that gave it.
- What is not there yet is left out, `t.Optional`, and what somebody has to know is missing has a code: `not_reported`. Never `null`,
  an empty string or a 0.
- A name that a provider fixes stays in the file that reads it, which translates it once.
- A published field never changes its name in place: a new version of the route answers the new one.

### One name for each thing

A fact about a person, their health, their insurer or their care is written in one of two ways, and never in a third:

- **A record is the whole FHIR resource**, from `@arbol-ai/nube/fhir`: a patient, a condition, an encounter. It is stored, taken in and
  answered as it is.
- **A field on its own**, in a filter, a tool's input or an object of yours, has the name in the third column.

| The fact                   | In a FHIR resource                  | On its own                                                       | Never                               |
| -------------------------- | ----------------------------------- | ---------------------------------------------------------------- | ----------------------------------- |
| First name, and the others | `name[].given`, a list              | `givenName`, one text                                            | `firstName`, `givenNames`           |
| Family name, one or two    | `name[].family`, one text           | `familyName`, one text                                           | `lastName`, `familyNames`           |
| The name in one piece      | `name[].text`                       | `fullName`, only when its source does not split it               | `displayName`                       |
| Date of birth              | `birthDate`                         | `birthDate`                                                      | `dateOfBirth`, `dob`, `bornOn`      |
| Sex                        | `gender`, the administrative one    | `sex`, of the clinical record: `female`, `male`, `intersex`      | One of the two in place of the other |
| Phone, email               | `telecom[]`, by its `system`        | `phone`, `email`                                                 | `mobilePhone`, `mail`               |
| Address                    | `address[]`                         | `address`, a `PostalAddress`                                     | `location`                          |
| Country                    | `address[].country`                 | `countryCode`                                                    | `country`                           |
| Identity document          | `identifier[]`                      | `documentType`, `documentNumber`                                 | `idType`, `nationalId`              |
| A code and its list        | `coding[]`: `system`, `code`        | `diagnosis`, a `Diagnosis`; `diagnosisCode` in a filter          | `icd10`, `cie10`                    |
| An amount and its unit     | `valueQuantity`: `quantity(95, 'mg/dL')` | `sizeBytes`, the unit in the name; `weight`, a `Quantity`, when it varies | `value` and `unit` apart |
| Who pays                   | `payor`, `insurer`                  | `payerId`, `payerCode`, `payerName`                                           | `eps`, `insurance`                  |
| Who attends, and where     | `Practitioner`, `Location`          | `practitionerId`, `siteId`                                       | `doctorId`, `branch`                |
| What an insurer authorized | `ClaimResponse.preAuthRef`          | `authorizationNumber`                                            | `authNumber`                        |
| How it stands with a payer | `Coverage.status`                   | `status`, a code; `payerStatus`, the payer's word                | `state`, `estado`, `active`         |
| Which service it is        | `coding[]`: `system`, `code`        | `serviceCode` and `serviceCodeSystem`; `payerServiceCode`, the payer's own | `cups`, `internalCode`       |
| When it began and ended    | `period.start`, `period.end`        | `startedAt`, `endedAt`                                           | `finishedAt`                        |
| Which resource it is       | `resourceType`                      | `resourceType`, a `ResourceType`                                 | `fhirType`, `entity`                |

One file turns a record into fields, or the reverse, and it is the only one that knows both columns. What another system writes its own way
becomes a record with `readResource`, which keeps in an extension what FHIR has no field for. What is not on this page takes the word FHIR
has for it, such as a `Location`'s `hoursOfOperation`: search its [resources](https://hl7.org/fhir/R4/resourcelist.html) first, and name it in plain English
only when FHIR has none. The ending still says what the value is.

## Method, input and status

| Method   | Input from                                            | Default effect | Success                                       |
| -------- | ----------------------------------------------------- | -------------- | --------------------------------------------- |
| `GET`    | The path and the query string                         | `read`         | 200                                           |
| `POST`   | The path and a JSON body                              | `write`        | 200; `http: { successStatus: 201 }` to create |
| `PUT`    | The path and a JSON body that replaces the resource   | `write`        | 200                                           |
| `PATCH`  | The path and a JSON body of `t.Partial` fields        | `write`        | 200                                           |
| `DELETE` | The path and the query string                         | `delete`       | 200                                           |

A path parameter comes only from the path, never also from the query or the body. A route with
`task: true` answers 202 and its task when the caller sends `Prefer: respond-async` and the call
outlasts the wait. A route with no `output` answers `{}`.

### Query

- A GET or a DELETE reads every declared input field outside the path from the query string, once, as its
  kind: `?limit=2&active=true&tags=a,b` is `{ limit: 2, active: true, tags: ['a', 'b'] }`.
- A field is text, an integer, a number, a boolean, one of several literals, a list of one of them, or a range of one of them:
  `years: t.Array(t.Integer())` reads `?years=2025,2026` as numbers. A build refuses what no query
  string carries, such as any other object or a list of objects, and names the field.
- A list is one comma-separated value, `tags=a,b`, or its key with brackets, once for each value: `tags[]=a&tags[]=b`. Any other repeated key,
  or a value that does not read as its kind, answers `INVALID_INPUT` (400), with the field and what was expected in `errors`.
- A POST, a PUT and a PATCH read nothing from the query. A field of its input sent there is refused, never ignored; any
  other key, such as `utm_source`, passes.
- Search text is `q`, with a `maxLength`. A filter is a flat field named after what it compares:
  `status=open`, `ownerId=user_…`. Give each a description and its limits.
- A range of a date or a number is `Bounds`, under the name of the field it filters: `createdAt: t.Optional(Bounds(Moment))` reads
  `createdAt[gte]=2026-01-01&createdAt[lt]=2026-02-01`. `Moment` takes a day or an instant, and `instantBounds(input.createdAt, timeZone)` turns the
  days into instants of the organization's time zone before the query. Never `createdAfter`, nor `from` and `to`. A field
  of the resource has its own schema: `status: t.Optional(Encounter.properties.status)`.
- A route that reads one resource takes its id and, when it has related objects to bring, `expand`. Nothing else.
- A lookup by sensitive data, such as a patient's document, is a GET too, with the field in the query and never in the path:
  mark it `secret: true`. The Worker's logs and traces keep the whole URL, unless `redactQueryString` is `true`. It is a POST with
  `effect: 'read'` only when its input does not fit in a URL, such as nested objects or a long list.

### Body

- One JSON object, sent as `application/json`. Every object of a contract admits the fields it declares and no
  other, at any depth: write no `additionalProperties: false`, and `additionalProperties: true` on one that admits
  others. Another media type answers `UNSUPPORTED_MEDIA_TYPE` (415); an empty body with no content type is `{}`.
- A body over `maxBodyBytes`, or the application's limit, answers `REQUEST_TOO_LARGE` (413). An
  upload sets `http: { body: 'bytes' }` and calls `body.read()`. Its other fields travel in the query
  string, or in the header `http.headers` names for one, and read as a GET's do. The field that reads `content-type` lists the
  media types it takes with `t.Enum`.
- Derive the input from the resource's projection with `t.Pick`, `t.Omit` and `t.Partial`.
- A missing field and a null are different: `t.Optional(t.String())` may be absent;
  `t.Union([t.String(), t.Null()])` clears a value.

### Output

- Return the resource itself: one item is its schema, never `{ data: item }`; a list is a `List`.
- A resource is an object, as in Stripe: `id` first, then `object` with its kind, then its fields:
  `{ id: 'note_01jfw8c3zqe5s9t0hbg2mz8x4k', object: 'note', title: '…', createdAt: '…' }`. A client
  and an agent tell objects apart by `object` without knowing which route answered.
- Declare both from the id kind, so the prefix lives in one place:
  `t.Object({ id: NoteId.schema, object: NoteId.object, … }, { $id: 'Note' })`.
- A delete answers what it deleted, `output: Deleted(NoteId)`, named `DeletedNote`:
  `{ id: 'note_…', object: 'note', deleted: true }`.
- Times are `Timestamp`, named `<event>At` (`createdAt`, `archivedAt`), and days `Day`: text in JSON, `Temporal` in code. Never a `Date`, nor Unix seconds.
- A related resource is one field that holds its id, or the whole of it when the caller asks: `author: Expandable(UserId, User)` in the output, and
  `expand: Expand({ author: Scope.USERS_READ })` in the input, `data.author` in a list. The scope is what a caller needs to read it, `false` for none besides the
  route's. The handler reads `input.expand.includes('author')`, and loads what it brings in one query for the page. The web client types the answer by what was
  asked: answer the id without it and an object with it, `{ id, object, deleted: true }` when it is gone, `Expandable(UserId, t.Union([User, Deleted(UserId)]))`.
- Every output is a named, strict projection. Never spread a database row or a provider response
  into it. Mark credentials `secret: true` and keep them out of outputs.

## Lists

Every list is newest first and paged by the ids the client already holds.
There is no offset, page number, opaque cursor or total. What needs them, or combines conditions, is a [search](#searches).

| Query field     | Meaning                                                                       |
| --------------- | ----------------------------------------------------------------------------- |
| `limit`         | 1 to 100 items, 10 by default; `ListQuery(NoteId, {}, { maximum: 20 })` lowers the cap |
| `startingAfter` | An item id: the page starts after it. Send a page's last id for the next one  |
| `endingBefore`  | An item id: the page ends before it. Send a page's first id for the previous |

The answer is `{ object: 'list', url, data, hasMore }`, where `url` is the path that was read. Ids from `defineId` sort by the time they were
made, so ordering by id is ordering by time, and `id < startingAfter` still finds the next page
after that item was deleted. A malformed id is `INVALID_INPUT` from its schema: there is no
cursor failure to declare. Filters are flat query fields beside these three (`status`, `q`).

The handler answers the rows, and Nube makes the page. The route is one line; the query lives in a named function of the resource.

```ts
// routes/v1/notes/index.get.ts → GET /api/v1/notes
import { defineHandler, List } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { listNotes } from '#lib/notes/notes';
import { ListNotes, Note } from '#lib/notes/schemas';

export default defineHandler({
  description: 'List the notes of the current organization, newest first.',
  permissions: [Scope.NOTES_READ],
  mcp: true,
  input: ListNotes, // ListQuery(NoteId)
  output: List(Note), // NoteList, named after Note
  handler: ({ page, ...context }) => listNotes(context, page),
});
```

```ts
// lib/notes/notes.ts
export const listNotes = ({ auth, db }: Context, page: Page<NoteId>) =>
  db.query.notes.findMany({
    ...page,
    columns: { id: true, title: true, createdAt: true },
    where: { ...page.where, organizationId: auth.organizationId },
  });
```

The [database guide](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#list) has the schemas too:

- `...page` has the order and `limit + 1` rows to read, and `...page.where` the id bounds. A list whose query leaves one out fails at its first rows, and the log says
  what to write. Nube writes `object`, `url` and `hasMore`, the `object` of each row and its dates, and puts a page read backward in order.
- `columns` says what goes out: one that the output does not have does not compile.
- Index the tenant and the id together: `index().on(table.organizationId, table.id)`.
- A list held whole in memory, such as a provider's complete answer, is `sliceList(items, input)`, which orders it by
  id, newest first, and cuts the page. [Workers KV](https://github.com/getarbol/nube/blob/main/docs/guides/bindings.md#keep-a-small-list-in-kv)
  pages its keys this way.
- A page that another API cut is `{ data, hasMore }`, or `{ data, nextPage }` with `SearchResult(Note)` when that API has a cursor of its own.
  Nube writes the rest. Never answer its rows alone: they do not say whether there are more.
- `ListQuery(NoteId, {}, { order: 'asc' })` lists oldest first, for a thread or a timeline.
- Filters are the second argument: `input: ListQuery(NoteId, { status: t.Optional(NoteStatus) })`, and the handler takes them from `input`.
  A filter named `limit`, `startingAfter` or `endingBefore` throws.
- `ListQuery` takes the id kind, so `startingAfter` and `endingBefore` accept only `note_…` ids, and
  `List(Note)` takes its name, `NoteList`, from the item's `$id`.
- The generated client's `infiniteQueryOptions` asks each next page with the last item's id, and its `allQueryOptions` reads a short list whole.
- Behind a gateway that serves a list elsewhere, the gateway rewrites its `url`. An agent gets none over MCP.

## Searches

`GET /v1/notes/search`, beside the list, combines conditions in one text: `query=status:'open' AND createdAt>='2026-01-31'`.

```ts
export const SearchNotes = SearchQuery(
  { status: NoteStatus, createdAt: Moment, assignee: Nullable(UserId.schema), text: SearchText },
  { expand: Expand({ totalCount: false, 'data.author': Scope.USERS_READ }) }
);
// routes/v1/notes/search.get.ts
input: SearchNotes,
output: SearchResult(Note), // { object: 'search_result', url, data, hasMore, nextPage, totalCount? }
handler: ({ input, ...context }) => searchNotes(context, input),
```

- The schema of a field says what a query may ask of it: `SearchText` takes `~`, an instant `>`, `>=`, `<` and `<=`, a day or a number those and `:`, and
  anything else `:`. A comma gives several values, `null` none, a `-` the opposite, and `AND` or `OR` joins them, never both.
- `input.query` is `{ match: 'all' | 'any', conditions }`. Each condition is told apart by its `field`, then by its `operator`, and holds values already checked. Turn each into your
  store's own expression, with the tenant outside of them, as the
  [database guide](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#search-with-searchrange-and-searchpage) does. Never build SQL from text.
- `searchRange(input)` answers `after` and `limit`, and `searchPage(rows, input)` the page. The caller sends `nextPage` as `page` with the same query. For an order that is not the
  id's, a field named `sort` names it and `position` says where a row is: what it compares, then the id, with no personal data.
- Answer `totalCount` only when `expand` asks for it, and stop counting at a number you document.

## Stripe, side by side

| Stripe                                      | Nube                                                       |
| ------------------------------------------- | ------------------------------------------------------------- |
| `GET /v1/customers/{id}`                    | `GET /api/v1/patients/{patientId}`, operation `getPatient`    |
| `POST /v1/setup_intents/{id}/cancel`        | `POST /api/v1/service-requests/{serviceRequestId}/cancel`     |
| `POST /v1/customers/{id}` to update         | `PATCH`, the HTTP method for a partial update                 |
| `cus_NffrFeUfNV2Hib`                        | `visit_01jfw8c3zqe5s9t0hbg2mz8x4k`: a TypeID, sorts by time   |
| `"object": "customer"`                      | `object: 'visit'`                                             |
| `limit`, `starting_after`, `ending_before`  | `limit`, `startingAfter`, `endingBefore`                      |
| `{ object: 'list', data, has_more }`        | `{ object: 'list', data, hasMore }`                           |
| `{ id, object, deleted: true }`             | The same, `Deleted(NoteId)`                                   |
| `{ error: { type, code, message, param } }` | RFC 9457: `code`, `title`, `errors[].pointer`, `retryable`    |
| `Request-Id` header                         | `x-request-id`, and `requestId` in every failure              |
| Restricted keys: read or write per resource | Scopes: `<namespace>:<resource>:<action>`                     |

Field names are camelCase, the house standard, where Stripe uses snake_case.

## One route, end to end

```ts
// routes/v1/notes/$noteId/archive.post.ts → POST /api/v1/notes/{noteId}/archive
import { Scope } from '#auth';
import { archiveNote } from '#lib/notes/notes';
import { Note, NoteId } from '#lib/notes/schemas';
import { defineHandler } from '#nube/routes/v1/notes/$noteId';

export default defineHandler({
  description: 'Archive a note so that it leaves the default list.',
  permissions: [Scope.NOTES_WRITE],
  mcp: true,
  input: { noteId: NoteId.schema },
  output: Note,
  errors: ['NOTE_ARCHIVED', 'NOTE_NOT_FOUND'],
  handler({ note, ...context }) {
    if (note.archivedAt) {
      throw context.errors.NOTE_ARCHIVED();
    }
    // It throws NOTE_NOT_FOUND when the note was deleted after the middleware loaded it.
    return archiveNote(context, note.id);
  },
});
```

Every field is typed from the declaration: `input` from the schemas, `note` from the folder's
the codes of `errors` from the ones it lists, the client method from the path. `description`
is required. Declare `permissions` with `Scope` keys; without them, the path's
`<namespace>:<resource>:read` or `:write` applies. `permissions: false` opens the route to any
caller and needs a reason in review.

## Errors

An error is RFC 9457 problem details, and a client branches on `code` alone:

```json
{
  "type": "…",
  "status": 404,
  "title": "The note does not exist.",
  "code": "NOTE_NOT_FOUND",
  "retryable": false,
  "requestId": "…"
}
```

Any operation may answer the standard errors: `INVALID_INPUT` (400, `detail` and `errors` say
where), `UNAUTHORIZED` (401), `USAGE_LIMIT_REACHED` (402), `FORBIDDEN` and `FEATURE_NOT_ENABLED`
(403), `NOT_FOUND` (404, no route answers the path), `HTTP_METHOD_NOT_ALLOWED` (405),
`REQUEST_TOO_LARGE` (413), `UNSUPPORTED_MEDIA_TYPE` (415), `RATE_LIMITED` (429, retry after
`retryAfter`), `INTERNAL_ERROR` (500, its message is never sent), `OUTCOME_UNKNOWN` (502, an effect
may have happened: reconcile before retrying), and the retryable `UPSTREAM_UNAVAILABLE` (503) and
`UPSTREAM_TIMEOUT` (504). [Standard errors](https://github.com/getarbol/nube/blob/main/docs/reference/standard-errors.md) says when each is
answered and what a caller does.

- Declare an error of your own once in `errors.ts` with
  `defineErrors`, `NOTE_NOT_FOUND: 404` or its fields (`status`, `retryable`, `retryAfter`, `dataSchema`), list it in
  the route's `errors` and `throw errors.NOTE_NOT_FOUND()`. Never throw an `Error` for an
  expected outcome: it answers `INTERNAL_ERROR`.
- An error has no message, in any language: its code says what happened, and the app words it. A field to correct says what it
  takes, never what was sent.
- A code that Nube has is never declared again, and another system that does not answer is `UPSTREAM_UNAVAILABLE`, never a code of its own: the build refuses both.
  `VERSION_CONFLICT` (409) says that somebody changed the resource after the caller read it.
- Another tenant's private record answers exactly like a missing one.

## OpenAPI and discovery

- Both are opt-in per route. `openapi: true` lists the route in `/api/openapi.json` (OpenAPI 3.1)
  and `/api/llms.txt`; `mcp: '<name>'` makes it a tool. Without a published route the Worker serves
  no OpenAPI document (404). The project's own browser client calls every route.
  Generate public SDKs from OpenAPI only. Never redistribute the internal browser client as a public SDK.
- `resourceNames: true` in `nube.config.ts` names operations by resource, `notes.versions.get`, in OpenAPI and as `api.notes.versions.get()`. Choose it before an SDK is
  published: it renames every method.
- Both documents are generated from the declarations; never write either by hand. A named schema
  becomes one component; reuse a `$id` only for the same shape. The build refuses an object of four fields or more that two places
  say without a `$id`: name it once and use it in both.
- A schema that Nube exports is used, never written again: the build refuses a list of document types, a `sex` or a `regime` typed by hand, a shared `$id` with another
  shape, and a copy under another name. It says what to write in each place. See
  [One schema in every service](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#one-schema-in-every-service).
- `vp exec nube prepare` regenerates the types and client; `vp exec nube check --json` lists
  the tools and permissions to review.

## Review checklist

- The path, file, operation ID and tool name follow the tables, or keep an existing contract.
- Input fields have descriptions and limits; outputs are named strict projections.
- A field's name ends as [Fields](#fields) says, and matches its column.
- Resources carry `id` and `object` (`NoteId.schema`, `NoteId.object`); lists use `ListQuery` and `List`, searches `SearchQuery` and `SearchResult`; every expected refusal is a
  declared error.
- The permission is a `Scope` key; the route admits the intended actor kinds, credentials and tenant.
- Sensitive values stay out of URLs, messages and outputs.
