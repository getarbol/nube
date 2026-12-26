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
  { $id: 'Note' }
);
export const CreateNote = t.Pick(Note, ['title', 'body']);
export const UpdateNote = t.Partial(CreateNote);
```

`id` and `object` come first, from the id kind: `object` is not a column. A column's own limits carry over,
such as a `varchar`'s `maxLength`. A timestamp column becomes a `Date`, which JSON never carries: declare it
as `t.String({ format: 'date-time' })` and answer `toISOString()`. The [database guide](database.md) shows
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

Lists (`ListQuery` and `List`), deletes (`Deleted(NoteId)`) and naming a schema as its type, one PascalCase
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

| Schema                           | Holds                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| `EmailAddress`                   | An email address of at most 254 characters                                            |
| `PhoneNumber`                    | A phone number in E.164 format                                                        |
| `HttpsUrl`                       | An HTTPS URL of at most 2048 characters                                               |
| `HexColor`                       | A `#rrggbb` color                                                                     |
| `Uuid`                           | A lowercase UUID                                                                      |
| `OrganizationId`                 | An organization id as identity providers issue them                                   |
| `SignedUrl`                      | A link that grants access by itself, and when it expires                              |
| `NamedReference`                 | Another resource, by its id and name                                                  |
| `PostalAddress`                  | A postal address, shaped as FHIR `Address`                                            |
| `Timestamp`                      | An instant in RFC 3339 format, in UTC                                                 |
| `LanguageTag`                    | A BCP 47 language tag                                                                 |
| `TimeZone`                       | An IANA time zone the runtime knows                                                   |
| `Metadata`                       | The caller's own keys and values, as Stripe's                                         |
| `EmptyInput`                     | The input of an operation that takes none                                             |
| `ReportedField`, `ReportedTable` | What another system showed, in its own words, in a [`Lookup`](fhir.md#ask-an-insurer) |
| `Attachment`                     | The output of an HTTP operation that answers with a file                              |

A resource's own id is an id kind from `defineId`, never `Uuid`: see [Prefixed ids](ids.md). A patient, a diagnosis and
everything else of a chart come from `/fhir`: see [Publish health data](fhir.md). What has no schema here is yours to declare, with the
[names](../../.agents/skills/nube/references/conventions.md#one-name-for-each-thing) that the standards already gave its fields.

`Nullable(schema)` also admits `null`, for a field that is always answered and may hold nothing. The schema's description is
the field's.

## Defaults, codecs and rules of your own

`withDefault(NoteStatus, 'open')` gives a field a default its type knows: the caller may leave it out and the handler always
receives it. For the rest use TypeBox itself. `t.Enum(['open', 'done'])` is a value out of a few, `t.Refine(schema, check,
() => 'must end after it starts')` a rule JSON Schema cannot say, and `t.Codec(schema).Decode(…).Encode(…)` a value the
handler reads in another shape. All three run wherever a schema is read.

## Read what you did not write

A JSON column, a stored record, a message of a queue or a model's answer is checked where it is read, with
`@arbol-ai/nube/schemas`: `readSchema(Note, stored)` answers it typed or throws, and `checkSchema(Note, stored)` answers
`{ success, data }` or `{ success, error }`. Both fill the defaults and drop the fields the schema does not name, at any depth.
