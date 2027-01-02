# Derive a contract

Derive the public schema from a table with `drizzle-orm/typebox`, Drizzle's own TypeBox integration. Pick
the public fields, add what the table cannot say (a description, `minLength`, the id's pattern, a
`date-time` format), and keep internal columns out of the projection.

```ts
import { defineId, t } from '@arbol-ai/nube';
import { createSelectSchema } from 'drizzle-orm/typebox';

import { notes } from '#database/schema';

export const NoteId = defineId('note');

/** The columns of a note as Drizzle reads them, refined where the contract says more than the table. */
const NoteColumns = createSelectSchema(notes, {
  title: (title) => t.String({ ...title, minLength: 1, description: 'The title shown to readers.' }),
  body: (body) => t.String({ ...body, description: 'The text of the note.' }),
});

/** What a route answers about a note: the public fields alone. */
export const Note = t.Object(
  {
    id: NoteId.schema,
    object: NoteId.object,
    title: NoteColumns.properties.title,
    body: NoteColumns.properties.body,
  },
  { $id: 'Note' },
);
export const CreateNote = t.Pick(Note, ['title', 'body']);
export const UpdateNote = t.Partial(CreateNote);
```

`id` and `object` come first, from the id kind: `object` is not a column. A column's own limits carry over,
such as a `varchar`'s `maxLength`. A timestamp column is a [`Timestamp`](#dates). The [database guide](database.md) shows
the table and the function that turns a row into a `Note`.

Use `CreateNote` directly as `input` or spread `CreateNote.properties` alongside
another field. Use `t.Omit` to remove fields from a projection. Give a single shape one
`$id`. Two different schemas with the same name stop the build.

`nube check` reports a missing description on public fields. A tool that agents already use may have to keep its published
texts as they are: `undescribedFields: true` in that operation says that its fields go undescribed on purpose. Input and output are
checked against the same contracts used to generate OpenAPI. A refused field yields an
RFC 6901 pointer in `INVALID_INPUT`. Never echo rejected values into that correction. In a union it points inside the
choice the value is meant for, the only one of its type or of its literal: give each object of a union one, such as
`kind: t.Literal('image')`.

Lists (`ListQuery` and `List`), searches (`SearchQuery` and `SearchResult`), deletes (`Deleted(NoteId)`) and naming a schema as its type, one PascalCase
name without a `Schema` suffix that is also its `$id`, follow the [API conventions](../../.agents/skills/nube/references/conventions.md#names). The build refuses
an operation whose schemas carry a `$id` that is not PascalCase, since the `$id` is the schema's component
in OpenAPI and its type in every generated SDK.

## What an object admits

An object of a contract admits the fields it declares and no other, at any depth, with nothing to write for it. The rule is
the same for `input`, `output`, `events` and the `dataSchema` of an error:

- A field a caller invents answers `INVALID_INPUT`, whose pointer names it: `/note/ownerEmail`.
- A column the output does not declare never reaches a caller. The type check names it where it is answered,
  `'fields the output does not declare': "note.ownerEmail"`; past it, the call answers `INTERNAL_ERROR` and
  [the log says where](observability.md).

What the type check cannot name is a field kept in a JSON column, whose `$type` nothing checks. One written while the schema was
another, or while the object admitted any field, fails the call that answers it, and the whole list it is in. Read such a column
with `readSchema`, which drops it: see [Read what you did not write](#read-what-you-did-not-write).

An object that admits other fields says so with `additionalProperties`: `true`, or the schema of their values. The compiler
does not see that option, so answer such an object as its `Static` type. One whose keys are the caller's own is a map,
`t.Record(t.String(), value)`: every value is checked, and OpenAPI and tools say in `additionalProperties` what each key holds.
With a pattern, `t.Record(t.String({ pattern: '^note_' }), value)`, it takes those keys alone, and names any other it refuses.

## What is a schema

`input`, `output`, `events` and `dataSchema` take the fields of an object as they are. Below them, nested fields go inside
`t.Object({ … })`:

```ts
output: {
  note: t.Object({ id: NoteId.schema, title: t.String() }),
},
```

Anything else where a schema goes, such as `{ note: { id: … } }`, `'string'`, `String`, a name that is undefined or the schema
of another library, says nothing that Nube can check or publish. The editor marks it where it is written, and the build names it:
`output.note is no schema`. `t.Unsafe<T>({ … })` writes JSON Schema by hand, which is checked and published as it is, and
`t.Any()` says that anything goes.

The build also refuses a rule that nothing would keep, and names its field:

| Written                                               | Refused because                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| `t.String({ maxLenght: 80 })`                         | JSON Schema has no such rule, so a text of any length would pass                |
| `t.String({ maximum: 80 })`                           | It is a rule of numbers, and this is a text                                     |
| `t.String({ format: 'datetime' })`                    | No format has that name, so any text would pass                                 |
| `t.String({ pattern: '[' })`                          | It is no regular expression, so every call would fail                           |
| `t.BigInt()`, `t.Undefined()`, `t.Void()`             | JSON has no such value: write a text, an integer or `t.Optional(…)`             |
| `t.Integer({ minimum: 9, maximum: 1 })`, `t.Enum([])` | No value passes                                                                 |
| `withDefault(NoteStatus, 'opened')`                   | The schema refuses its own default, and so every call that leaves the field out |

It takes every keyword of JSON Schema 2020-12 and of OpenAPI 3.1. A note of your own starts with `x-`, such as
`t.String({ 'x-order': 1 })`, and is published with the schema. For a rule of your own, see
[Defaults, codecs and rules of your own](#defaults-codecs-and-rules-of-your-own).

## Shared schemas

The package root and `/schemas` export the values services publish alike, each with its type:

| Schema                                  | Holds                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------- |
| `EmailAddress`                          | An email address of at most 254 characters                                                  |
| `PhoneNumber`                           | A phone number in E.164 format                                                              |
| `HttpsUrl`                              | An HTTPS URL of at most 2048 characters                                                     |
| `HexColor`                              | A `#rrggbb` color                                                                           |
| `Uuid`                                  | A lowercase UUID                                                                            |
| `OrganizationId`                        | An organization id as identity providers issue them                                         |
| `SignedUrl`                             | A link that grants access by itself, and when it expires                                    |
| `NamedReference`                        | Another resource, by its id and name                                                        |
| `PostalAddress`                         | A postal address, shaped as FHIR `Address`                                                  |
| `Timestamp`                             | An instant in RFC 3339 format, in UTC and in the years 0000 to 9999                         |
| `Day`                                   | A day, as `YYYY-MM-DD`, with no time and no time zone                                       |
| `Moment`                                | A day or an instant, whichever the caller writes                                            |
| `Bounds`, `isInBounds`                  | [A range of any of them, or of numbers](#ranges)                                            |
| `Expand`, `Expandable`                  | [Related objects, when a caller asks for them](#related-objects)                            |
| `readDay`, `readTimestamp`              | [A date as another system writes it](payers.md#days-and-phone-numbers)                      |
| `readName`                              | [A name written all in capitals](payers.md#names)                                           |
| `LanguageTag`                           | A BCP 47 language tag                                                                       |
| `TimeZone`                              | An IANA time zone the runtime knows                                                         |
| `Metadata`                              | The caller's own keys and values, as Stripe's                                               |
| `EmptyInput`                            | The input of an operation that takes none                                                   |
| `Affiliation`, `Authorization`          | Whether a payer covers a person, and [what it authorized](payers.md)                        |
| `PatientSummary`                        | A person as another system names them, in short                                             |
| `payerMapping`                          | [Where one payer shows each field](payers.md#map-a-payer)                                   |
| `Sex`, `HealthRegime`                   | The sex of a record, and the regime of Colombia's health system                             |
| `DocumentType`, `DocumentNumber`        | An identity document of Colombia or the United States                                       |
| `ColombianDocument`, `UsDocument`       | [One of the documents of a country](#identity-documents), with the number that its type has |
| `PayerDocument`                         | [The documents that one payer takes](payers.md#the-documents-a-portal-takes)                |
| `readDocument`                          | [A document as every service compares it](#identity-documents)                              |
| `documentTypeCode`, `residenceZoneCode` | [What each report of the Ministry of Health writes](#the-codes-of-the-rda-and-rips)         |
| `comparableText`                        | [A text as every service compares it](#compare-words)                                       |
| `Conversation`, `Message`               | A chat, a thread or a call, and [what is said in it](#conversations-and-messages)           |
| `Attachment`                            | The output of an HTTP operation that answers with a file                                    |

A resource's own id is an id kind from `defineId`, never `Uuid`: see [Prefixed ids](ids.md). A patient, a diagnosis and
everything else of a chart come from `/fhir`: see [Publish health data](fhir.md). What has no schema here is yours to declare, with the
[names](../../.agents/skills/nube/references/conventions.md#one-name-for-each-thing) that the standards already gave its fields.

### Dates

A date is text in JSON and [`Temporal`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal) in your code. Nube turns one into the other:

```ts
input: { day: Day, remindAt: Timestamp },
output: Visit,
handler: ({ input }) => ({
  day: input.day.add({ days: 7 }), //      Temporal.PlainDate → "2026-12-27"
  createdAt: Temporal.Now.instant(), //    Temporal.Instant → "2026-12-20T15:00:00.123Z"
}),
```

`Static<typeof Visit>` is a visit in your code, with `Temporal`, and `StaticEncode<typeof Visit>` the same one in JSON, with text. A handler may answer either, so what a
store or a Durable Object holds goes out as it is.

| You have                       | Write                                          |
| ------------------------------ | ---------------------------------------------- |
| A `Date` of a database or SDK  | `row.createdAt.toTemporalInstant()`            |
| A library that asks for `Date` | `new Date(instant.epochMilliseconds)`          |
| A day in a time zone           | `Temporal.Now.plainDateISO('America/Bogota')`  |
| An hour to show to somebody    | `instant.toZonedDateTimeISO('America/Bogota')` |
| Days or instants in a filter   | [`Bounds(Moment)`](#ranges)                    |

An instant is always answered in UTC, with a `Z`, so two services never say one moment in two ways. When the hour of a place matters, a `TimeZone` goes beside it.

Workers have it since the compatibility date `2026-12-01`. For an earlier one, Nube adds the flag.

### Ranges

`Bounds` is a filter on what has an order: a day, an instant or a number.

```ts
input: ListQuery(NoteId, {
  createdAt: t.Optional(Bounds(Moment)),
  sizeBytes: t.Optional(Bounds(t.Integer({ minimum: 0 }))),
}),
```

| Who calls                | Writes                                                   |
| ------------------------ | -------------------------------------------------------- |
| HTTP                     | `?createdAt[gte]=2026-01-01&createdAt[lt]=2026-02-01`    |
| The web client, an agent | `{ createdAt: { gte: '2026-01-01', lt: '2026-02-01' } }` |

A range takes `gt` or `gte`, and `lt` or `lte`. The handler receives the same object, which fits the `where` of Drizzle and of Prisma, and
`isInBounds(note.sizeBytes, input.sizeBytes)` asks it of a value in memory.

| Each bound is | A caller writes        | Use it for                                                 |
| ------------- | ---------------------- | ---------------------------------------------------------- |
| `Day`         | `2026-01-31`           | A day that is stored as a day, such as `dueOn`             |
| `Timestamp`   | `2026-01-31T15:04:05Z` | An instant, for a system that knows it                     |
| `Moment`      | Either                 | An instant that people ask for by day, such as `createdAt` |

A day is not an instant until somebody says where. `instantBounds(input.createdAt, 'America/Bogota')` turns the days of a range into the
instants they cover there, each day whole: `lte` the 31st includes the 31st, and `gt` the 31st starts on the 1st. Take the time zone from the organization, never
from the server.

### Related objects

A note has an author. A list that shows titles needs the id, and a page that shows a name needs the author too. `Expandable` is the field that
answers either, and `Expand` is how a caller asks:

```ts
export const Note = t.Object(
  {
    id: NoteId.schema,
    object: NoteId.object,
    title: t.String({ description: 'What the note is about.' }),
    author: Expandable(UserId, User),
  },
  { $id: 'Note' }
);

// routes/v1/notes/$noteId.get.ts
input: { noteId: NoteId.schema, expand: Expand({ author: Scope.USERS_READ }) },
output: Note,
handler: ({ input, ...context }) => getNote(context, input.noteId, { author: input.expand.includes('author') }),
```

| `GET /api/v1/notes/note_…` | `author` is                                               |
| -------------------------- | --------------------------------------------------------- |
| With nothing               | `"user_01jf…"`                                            |
| With `?expand[]=author`    | `{ "id": "user_01jf…", "object": "user", "fullName": … }` |

- Each path has **the scope a caller needs** to read what it brings, or `false` when the route's own is enough. Without it the call answers `FORBIDDEN` before the
  handler runs, over HTTP and MCP alike.
- In a list or a search a path begins with `data.`: `Expand({ 'data.author': Scope.USERS_READ })`.
- `false` is also for what costs something to know, such as [`totalCount`](database.md#search-with-searchrange-and-searchpage) in a search.
- Load the related objects of a page in one query, by their ids, and never one by one.
- A build refuses a path that the output does not have.
- A related object that no longer exists is still an object for who expands it, so that asking for one always gives one:
  `Expandable(UserId, t.Union([User, Deleted(UserId)]))` answers `{ "id": "user_01jf…", "object": "user", "deleted": true }`.
- What is there only when a caller asks, such as `totalCount`, is `t.Optional` in the output. A relation is `t.Optional` when there may be none.
- In the web client the [type of an answer follows its `expand`](web-apps.md#related-objects). So answer the id to who did not ask, and never the
  object because it was at hand.

A route that reads one resource takes its id and `expand`, and nothing else. What it always answers needs no `expand`.

### Identity documents

A service takes a document as `ColombianDocument` or `UsDocument`, or as [`PayerDocument(['CC', 'TI'])`](payers.md#the-documents-a-portal-takes) when it takes a
few types. Each says what every type is, and checks that the number is one that its type has.

Two services write one number in several ways. To know whether two documents are the same one, compare what `readDocument` answers of each:

```ts
import { readDocument } from '@arbol-ai/nube/schemas';

readDocument({ documentType: 'CC', documentNumber: '01.020.304-050' });
// { documentType: 'CC', documentNumber: '1020304050', identifiesPerson: true }
```

- It removes spaces, points and dashes, and writes capitals. It also removes the zeros before the number of a `CN`, `RC`, `TI`, `CC`, `CD`, `CE`, `PT`, `PPT`
  or `DE`. A passport keeps its own.
- What is not 3 to 20 digits and letters then answers `undefined`. Keep it as it came and join it to nobody: nothing is cut or guessed.
- `identifiesPerson` is `false` for an `AS`, an `MS` and an `SI`, which say that the person has no document; for `custom`; and for an `MA`, a `DL` and a `PPN`, which each
  state or country counts on its own. Two people may have the same one, so never join them by it.
- The ids of patients are computed from what it answers, so that never changes. A service with a copy of the rule tests it against `documentCases`, of
  `@arbol-ai/nube/testing`: each case, and its answer.

### The codes of the RDA and RIPS

The two reports of Colombia's Ministry of Health write some things with different codes. Keep what they mean, `PPT` and `urban`, and write the code of a report when you
make that report:

| It means                                              | Write                                | In the RDA | In RIPS     |
| ----------------------------------------------------- | ------------------------------------ | ---------- | ----------- |
| The temporary protection permit                       | `documentTypeCode('PPT', report)`    | `PPT`      | `PT`        |
| Another permit, the _permiso temporal de permanencia_ | `documentTypeCode('PT', report)`     | `PT`       | `undefined` |
| Who lives in an urban zone                            | `residenceZoneCode('urban', report)` | `01`       | `02`        |
| Who lives in a rural zone                             | `residenceZoneCode('rural', report)` | `02`       | `01`        |

`report` is `'rda'` or `'rips'`. `undefined` is a type that the report has no code for: a person decides what to do with it, and it never goes out as another type.

Check RIPS codes against the SISPRO tables
[TipoIdPISIS](https://web.sispro.gov.co/WebPublico/Consultas/ConsultarDetalleReferenciaBasica.aspx?Code=TipoIdPISIS)
and [ZonaVersion2](https://web.sispro.gov.co/WebPublico/Consultas/ConsultarDetalleReferenciaBasica.aspx?Code=ZonaVersion2).
Each report can limit the codes it accepts for a particular field.

### Compare words

`comparableText('Peña, José María')` is `PENA JOSE MARIA`: no accents, no punctuation, no double spaces, and capitals. Compare two texts by it, such as a city or a
title that two systems write, and keep the text that somebody wrote.

### One schema in every service

A schema with a `$id` is one component of the OpenAPI document, and only those an operation uses are in it. A shared schema of Nube is the same component,
word for word, in every service: a document that joins several can keep one `Patient`. What one field adds, such as its own description, goes beside the `$ref`.

An object without a `$id` is written whole in each place that uses it, and a client gets a type for each. So the build refuses the same object of four fields or
more in two places, and says which: declare it once, `t.Object({ … }, { $id: 'Patient' })`, and use it in both.

What Nube has a schema for is never written again, or two services would say it in two ways. The build looks at the input, the output and the events of each
operation, and says every place at once with what to write there:

| Written by a project                                                                       | Write instead                                                                                                                                              |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A list of document types, `t.Enum(['CC', 'TI', 'CE'])`, even when each code is right       | `PayerDocument(['CC', 'TI', 'CE'])`, or `ColombianDocument` or `UsDocument`. The type alone is `PayerDocument(['CC', 'TI', 'CE']).properties.documentType` |
| A list of its own in a field named `sex` or `regime`                                       | `Sex` or `HealthRegime`. Each word of another system gets its value there                                                                                  |
| A shared name with another shape, `t.Object({ … }, { $id: 'PatientSummary' })`             | Nube's, with what only this service says in [its `details`](payers.md#map-a-payer). What is not one has its own name, `ClinicPatientSummary`               |
| The same fields as a shared schema of four or more, under another name or none             | Nube's                                                                                                                                                     |
| An answer that says `object: 'affiliation'` or `object: 'authorization'` and is not Nube's | `payerMapping(Affiliation, { … }).schema`                                                                                                                  |

What looks like one of them and is not stays yours: an `Appointment`, or another name of FHIR, with the shape you give it; a list of states, though `PA`, `SC` and `MA` are
documents too; `gender`, which is FHIR's; and the words of a portal, inside an integration, which no operation answers. A field that says something else has a name that
says it: a filter of a report that also takes `all` is `sexGroup`, not `sex`.

A field that may hold nothing is `t.Optional`, and left out. When why it is missing matters, it has a code of its own, such as
`not_reported`. `Nullable(schema)` also admits `null`, for the JSON of another system whose shape is not yours to choose.

## Choices

| What you choose among        | Declare                                                           | What readers get                                                           |
| ---------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------- |
| A value out of a few         | `t.Enum(['open', 'done'], { $id: 'NoteStatus' })`                 | One `enum` with its type, and one name for it in every generated client    |
| One object of several        | `t.Union([TextPart, FilePart])`, each with its `$id` and a `type` | `oneOf`, with the `discriminator` that says which component each `type` is |
| A value, or nothing          | `t.Optional(NoteStatus)`                                          | A field that is left out, never `null`                                     |
| An object with all of others | `t.Object({ ...Note.properties, body: t.String() })`              | One object, which is easier to read than `allOf`                           |

The field that tells the objects of a union apart holds another `t.Literal` in each, and is required in all. A wrong value is then refused with what is
wrong in the object it was meant to be, and not with what is wrong in every one.

## Conversations and messages

A chat with an assistant, a WhatsApp thread and a call are the same two objects, so a page and an agent read them alike:

```ts
import { ConversationId, List, ListQuery, Message, MessageId, t } from '@arbol-ai/nube/schemas';

/** A message of WhatsApp, which also says whether it arrived. */
export const ThreadMessage = t.Object(
  {
    ...Message.properties,
    deliveryStatus: t.Enum(['sent', 'delivered', 'read', 'failed'], { description: 'How far it got.' }),
  },
  { $id: 'ThreadMessage' },
);
export const input = ListQuery(MessageId, { conversationId: ConversationId.schema });
export const output = List(ThreadMessage);
```

- `role` and `parts` are those of a `UIMessage` of the [AI SDK](https://ai-sdk.dev/docs/reference/ai-sdk-core/ui-message), so its hooks take the answer as it is.
  `user` is who came to the service, such as a patient, and `assistant` who answers for it: `authorKind` says whether that was a person or an agent.
- A database that keeps UUIDs keeps them: `ConversationId.fromUuid(row.id)` is what the API answers, and `toUuid` reads it back.
- What does not exist yet is left out: a conversation has `endedAt` once its `status` is `closed`.
- A conversation does not carry its messages: they are a list of their own, which pages like every other.
- The transcript of a call is its messages. A visit to a doctor is no conversation: it is an `Encounter` of [FHIR](fhir.md), and may have one.

## Defaults, codecs and rules of your own

`withDefault(NoteStatus, 'open')` gives a field a default its type knows: the caller may leave it out and the handler always
receives it. For the rest use TypeBox itself. `t.Enum(['open', 'done'])` is a value out of a few, `t.Refine(schema, check,
() => 'must end after it starts')` a rule JSON Schema cannot say, and `t.Codec(schema).Decode(…).Encode(…)` a value the
handler reads in another shape. All three run wherever a schema is read.

A rule reads the value as JSON has it, before any codec, so a `Day` or a `Timestamp` in it is text. Leave its argument without a type, and the
compiler says so. Days compare as they are written; for anything else, read them:

```ts
const Stay = t.Refine(
  t.Object({ from: Day, to: Day }),
  ({ from, to }) => from <= to && Temporal.PlainDate.from(from).until(to).days <= 30,
  () => 'must end within 30 days of its start',
);
```

## Read what you did not write

A JSON column, a stored record, a message of a queue or a model's answer is checked where it is read, with
`@arbol-ai/nube/schemas`: `readSchema(Note, stored)` answers it typed or throws, and `checkSchema(Note, stored)` answers
`{ success, data }` or `{ success, error }`. Both fill the defaults and drop the fields the schema does not name, at any depth.
