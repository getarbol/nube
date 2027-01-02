# Database

Keep relational data in Postgres and reach it the way Cloudflare recommends: a
[Hyperdrive](https://developers.cloudflare.com/hyperdrive/) binding, the `pg` driver and
[Drizzle ORM](https://orm.drizzle.team/). Each handler receives a Drizzle `db`. Only a query or
transaction opens a connection. Neon is the host in these examples.

The examples use Drizzle 1.0's relational queries and TypeBox integration. Install matching
versions of the ORM and migration CLI. The 0.45 line has a different API.

```sh
bun add drizzle-orm@1.0.0-rc.6 pg
bun add -d drizzle-kit@1.0.0-rc.6 @types/pg
```

Use `pg` (node-postgres), not `postgres` (Postgres.js): Cloudflare names it the driver for Drizzle on
Hyperdrive and does not support Drizzle with Postgres.js there.

## Bind Hyperdrive, one configuration per environment

Each environment has its own Hyperdrive configuration, and each configuration reaches its own Neon branch:
production's reaches the main branch, the preview's a `preview` branch. A Preview that must show production's data
[says so](staging.md#choose-its-data).

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://notes.example.com',
  compatibilityDate: '2026-12-21',
  env: {
    // Production's Hyperdrive configuration, which reaches the Neon project's main branch.
    DATABASE: bindings.hyperdrive({ id: '<production Hyperdrive id>' }),
  },
  environments: {
    preview: {
      env: {
        // The preview's own Hyperdrive configuration, which reaches a Neon preview branch.
        DATABASE: bindings.hyperdrive({ id: '<preview Hyperdrive id>' }),
      },
    },
  },
});
```

`Env` types `DATABASE` as `Hyperdrive`. A Hyperdrive id is not a secret: the database's credentials stay in
the Hyperdrive configuration. If `environments.preview` leaves `DATABASE` out, the build refuses it rather
than let a Preview reach production: `environments.preview: DATABASE is the shared hyperdrive store, which
holds production's data. Declare the environment's own DATABASE in environments.preview.env, …`

## Declare the schema

```ts
// database/schema.ts
import type { TypeId } from '@arbol-ai/nube';
import { defineRelations } from 'drizzle-orm';
import { primaryKey, snakeCase, text, timestamp, varchar } from 'drizzle-orm/pg-core';

/**
 * The notes of every organization, in snake_case columns: each row belongs to one, and every key leads with
 * it.
 */
export const notes = snakeCase.table(
  'notes',
  {
    organizationId: text().notNull(),
    id: text().$type<TypeId<'note'>>().notNull(),
    title: varchar({ length: 200 }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.organizationId, table.id] })],
);

/** What `db.query` reads. */
export const relations = defineRelations({ notes });
```

Ids from `defineId` sort by creation time, so the primary key `(organization_id, id)` serves the list below
too. See [IDs](ids.md).

### Name tables and columns

A column is its field's name in snake_case, which `snakeCase.table` writes: `createdAt` is `created_at`. Name fields as the
[API conventions](../../.agents/skills/nube/references/conventions.md#fields) say, and the rest of the schema so:

| What               | Name                                                                              |
| ------------------ | --------------------------------------------------------------------------------- |
| Table              | The plural its route uses: `/v1/care-plans` reads `care_plans`                    |
| Index, unique key  | `<table>_<columns>_idx`, `<table>_<columns>_key`                                  |
| Foreign key, check | `<table>_<columns>_fkey`, `<table>_<column>_check`                                |
| Closed list        | `text({ enum })` with a check. A Postgres enum cannot lose a value once it has it |
| Instant, day       | `timestamp({ withTimezone: true })` as `…_at`, `date()` as `…_on`                 |

These are the names Postgres chooses for its own. Leave `organization_id` out of them, since every key leads with it. Write
them yourself, `index('notes_author_id_idx')`: without a name, Drizzle ends them in `_index` and `_unique`, and the name of a
constraint is what your code reads when Postgres [refuses a write](#write-in-a-transaction).

## Give every handler a `db`

```ts
// database/index.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { relations } from './schema';

/** One lazy connection for this operation. Hyperdrive manages the pool across requests. */
export const database = (hyperdrive: Hyperdrive) => {
  const client = new Pool({ connectionString: hyperdrive.connectionString, max: 1 });
  return drizzle({ client, relations });
};

/** The `db` every handler receives, for the functions in `lib/` that query it. */
export type Db = ReturnType<typeof database>;
```

```ts
// context.ts
import { defineContext } from '@arbol-ai/nube';

import { database } from '#database';

export default defineContext(({ env }) => {
  const db = database(env.DATABASE);
  return { db };
});
```

Map the aliases in `package.json` and add `database` to `tsconfig.json`'s `include`:

```json
{
  "imports": {
    "#database": "./database/index.ts",
    "#database/*": "./database/*.ts"
  }
}
```

A [pg Pool](https://node-postgres.com/apis/pool) starts empty. With `max: 1`, queries in one
operation reuse at most one connection. Inside a transaction, use `tx` for every query. Calling
the outer `db` would wait for the connection the transaction holds.

Keep this lightweight pool local to the operation. Never share a client or a pool across Worker
requests. [Hyperdrive](https://developers.cloudflare.com/hyperdrive/concepts/connection-pooling/)
pools the upstream connections across requests. A queue consumer or cron can create its own
`database(env.DATABASE)` and call `await db.$client.end()` when its work finishes.

Each query has [a span in the trace](observability.md#queries), with its time and how many rows came, and never its values.

## List

The handler answers the rows of its query, and Nube makes the page:

```ts
handler: ({ page, auth, db }) =>
  db.query.notes.findMany({
    ...page,
    columns: { id: true, title: true, createdAt: true },
    where: { ...page.where, organizationId: auth.organizationId },
  }),
```

`page` is there when the input is a `ListQuery`. In a project, the schemas and the query go in the folder of the resource:

```ts
// lib/notes/schemas.ts
import { defineId, ListQuery, t, Timestamp } from '@arbol-ai/nube';
import type { Static, TypeId } from '@arbol-ai/nube';
import { createSelectSchema } from 'drizzle-orm/typebox';

import { notes } from '#database/schema';

/** A note's id: `note_` and 26 characters. */
export const NoteId = defineId('note');
export type NoteId = TypeId<'note'>;

/** The columns of a note as Drizzle reads them, refined where the contract says more than the table. */
const NoteColumns = createSelectSchema(notes, {
  title: (title) => t.String({ ...title, minLength: 1, description: 'The title of the note.' }),
});

/** A note, as the API answers it. */
export const Note = t.Object(
  {
    id: NoteId.schema,
    object: NoteId.object,
    title: NoteColumns.properties.title,
    createdAt: Timestamp,
  },
  { $id: 'Note' },
);
export type Note = Static<typeof Note>;

/** What creating a note takes. */
export const CreateNote = t.Object({ title: NoteColumns.properties.title }, { $id: 'CreateNote' });
export type CreateNote = Static<typeof CreateNote>;

/** What a page of notes is asked by. */
export const ListNotes = ListQuery(NoteId);
export type ListNotes = Static<typeof ListNotes>;
```

```ts
// lib/notes/notes.ts
import type { Context, Page } from '@arbol-ai/nube';

import type { NoteId } from './schemas';

/** One page of the organization's notes, newest first. */
export const listNotes = ({ auth, db }: Context, page: Page<NoteId>) =>
  db.query.notes.findMany({
    ...page,
    columns: { id: true, title: true, createdAt: true },
    where: { ...page.where, organizationId: auth.organizationId },
  });
```

```ts
// routes/v1/notes/index.get.ts → GET /api/v1/notes
import { defineHandler, List } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { listNotes } from '#lib/notes/notes';
import { ListNotes, Note } from '#lib/notes/schemas';

export default defineHandler({
  description: 'List the notes of the current organization, newest first.',
  permissions: [Scope.NOTES_READ],
  openapi: true,
  mcp: true,
  input: ListNotes,
  output: List(Note),
  handler: ({ page, ...context }) => listNotes(context, page),
});
```

`Context` has what `context.ts` prepares, so `db` reaches the function with the caller's organization and the errors.

`GET /api/v1/notes?limit=2` answers:

```json
{
  "object": "list",
  "url": "/api/v1/notes",
  "data": [
    {
      "id": "note_01jfw8c3zqe5s9t0hbg2mz8x4k",
      "object": "note",
      "title": "Milk",
      "createdAt": "2026-01-02T15:00:00Z"
    },
    {
      "id": "note_01jfw8c3zqe5s9t0hbg2mz8x4j",
      "object": "note",
      "title": "Bread",
      "createdAt": "2026-01-01T15:00:00Z"
    }
  ],
  "hasMore": true
}
```

| You write       | What it does                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| `...page`       | `orderBy` by id, and `limit`: one row more than the caller asked for, which says whether there are more |
| `...page.where` | The ids after `startingAfter` or before `endingBefore`, beside your own filters                         |
| `columns`       | What goes out. One that the output does not have does not compile                                       |

Nube writes the rest: `object` and `url`, `hasMore`, the `object` of each row and its dates as text. It puts a page read backward in order. A list whose query
leaves out a part of `page` fails at its first rows, and the log says what to write.

- **Another table** is `with`: `with: { author: { columns: { id: true, name: true } } }`, with the relation in `defineRelations`.
- **A filter** is the second argument of `ListQuery`, and the handler takes `input` too: `where: { ...page.where, organizationId, ...(input.status && { status: input.status }) }`.
  One by time or by amount is a [range](schemas-and-validation.md#ranges): `createdAt: t.Optional(Bounds(Moment))`.
- **The oldest first**, for a thread or a timeline, is `ListQuery(NoteId, {}, { order: 'asc' })`.
- **A row that is not what you answer** goes through a function: `const rows = await …` and `return rows.map(presentNote)`.
- **A list held in memory** is `sliceList(items, input)`.
- **Another API** answers pages of its own: [`{ data, hasMore }` or `{ data, nextPage }`](provider-integrations.md#a-provider-that-pages-itself).
- **Without Drizzle**, `page` has the same three parts: `page.where.id` is `{ lt }`, `{ gt }`, both or none, `page.orderBy.id` is `'asc'` or `'desc'`, and `page.limit` is a number.
- **Outside of a route**, `listRange(query)` answers those parts, and `listPage(rows, query)` the page.

### One note

A row read by itself is no note yet: it has no `object`, and its time is a `Date`. Answer it through a function, and never as it is:

```ts
// lib/notes/notes.ts
import type { notes } from '#database/schema';

import type { Note } from './schemas';

/** The note a row stores. */
export const presentNote = (row: Pick<typeof notes.$inferSelect, 'id' | 'title' | 'createdAt'>): Note => {
  const note: Note = {
    id: row.id,
    object: 'note',
    title: row.title,
    createdAt: row.createdAt.toTemporalInstant(),
  };
  return note;
};
```

`drizzle-orm/typebox`, Drizzle's own TypeBox integration, derives a column's schema from the table:
`title` gets `maxLength: 200` from its `varchar`. Refine what the table cannot say: a description on every
public field, `minLength`, the id's TypeID pattern (`NoteId.schema`), and `Timestamp` for a
timestamp, which is [`Temporal`](schemas-and-validation.md#dates) in code. Read a JSON column with `readSchema(NoteSettings, row.settings)`: its `$type` says
what you meant to keep, and a field left by an older version would fail the answer. See
[Schemas and validation](schemas-and-validation.md#read-what-you-did-not-write).

## Search with `searchRange` and `searchPage`

A list takes a few filters. When a page combines conditions, give it a search beside the list, `GET /v1/notes/search`:

```text
GET /api/v1/notes/search?query=status:'open' AND createdAt>='2026-01-31' AND text~'invoice'&limit=20&expand[]=totalCount
```

```json
{
  "object": "search_result",
  "url": "/api/v1/notes/search",
  "data": [{ "id": "note_01jfw8c3zqe5s9t0hbg2mz8x4k", "object": "note", "title": "The invoice of January" }],
  "hasMore": true,
  "nextPage": "pag_M2Y5YW5vdGVfMDFqZnc4YzN6cWU1czl0MGhiZzJtejh4NGs",
  "totalCount": 41
}
```

The caller sends `nextPage` as `page`, with the same query, until it is `null`. A page sent with another query or order answers `INVALID_INPUT`.

`SearchQuery` takes the fields a query may ask of, each with the schema of its value, and then the route's own fields. The schema says how a query compares it:

| The schema                         | A query writes                                      | The handler receives                              |
| ---------------------------------- | --------------------------------------------------- | ------------------------------------------------- |
| `t.Enum([…])`, `NoteId.schema`     | `status:'open'`, or one of several: `'open,closed'` | `{ operator: 'is', values: ['open'] }`            |
| `Moment`, `Timestamp`              | `createdAt>='2026-01-31'`, also `>`, `<`, `<=`      | `{ operator: 'gte', value }`, a day or an instant |
| `Day`, `t.Integer()`, `t.Number()` | `:` and the comparisons: `sizeBytes>1024`           | Either of the two                                 |
| `SearchText`                       | `text~'invoice'`, 3 characters or more              | `{ operator: 'contains', value: 'invoice' }`      |
| `Metadata`                         | `metadata['reference']:'A-15'`                      | `{ operator: 'is', key: 'reference', values }`    |
| `Nullable(UserId.schema)`          | `assignee:null` too                                 | `{ operator: 'is', values: [null] }`              |
| `t.Record(key, Nullable(…))`       | `facts['city']:null` too                            | `{ operator: 'is', key: 'city', values: [null] }` |

Conditions are joined with `AND` or with `OR`, never both, and a `-` before one asks for the opposite. Ten at most. Text goes between quotes; a `\` keeps a quote inside.

A handler never receives the text, so none of it becomes SQL. Each condition is typed by its field:

```ts
// lib/notes/search.ts
import {
  Expand,
  instantBounds,
  Moment,
  searchPage,
  SearchQuery,
  searchRange,
  SearchText,
} from '@arbol-ai/nube';
import type { Context, SearchCondition, SearchResult, Static } from '@arbol-ai/nube';
import { and, desc, eq, gt, gte, ilike, inArray, lt, lte, not, or } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

import { notes } from '#database/schema';

import { presentNote } from './notes';
import { NoteStatus } from './schemas';
import type { Note, NoteId } from './schemas';

/** What a search of notes may ask of, each with the schema of its value. */
const NoteFields = { status: NoteStatus, createdAt: Moment, text: SearchText };
export const SearchNotes = SearchQuery(NoteFields, { expand: Expand({ totalCount: false }) });
export type SearchNotes = Static<typeof SearchNotes>;

const COMPARE = { gt, gte, lt, lte };
/** The words of a caller as `ILIKE` finds them, where `%` and `_` are themselves. */
const containing = (words: string): string => `%${words.replaceAll(/[\\%_]/g, String.raw`\$&`)}%`;

/** One condition of a search, in SQL. */
const conditionSql = (condition: SearchCondition<typeof NoteFields>, timeZone: string): SQL | undefined => {
  switch (condition.field) {
    case 'status': {
      return inArray(notes.status, condition.values);
    }
    case 'text': {
      return ilike(notes.title, containing(condition.value));
    }
    default: {
      const range = Object.entries(instantBounds({ [condition.operator]: condition.value }, timeZone));
      const compared = range.map(([bound, instant]) => {
        const compare = COMPARE[bound as keyof typeof COMPARE];
        return compare(notes.createdAt, new Date(instant.epochMilliseconds));
      });
      return and(...compared);
    }
  }
};

/** One page of the notes a search finds, newest first. */
export const searchNotes = async ({ auth, db }: Context, input: SearchNotes): Promise<SearchResult<Note>> => {
  const { match, conditions } = input.query;
  const asked = conditions.map((condition) => {
    const met = conditionSql(condition, 'America/Bogota');
    return condition.negated && met ? not(met) : met;
  });
  // The organization is outside of what the caller wrote, so no `OR` of theirs reaches another one.
  const found = and(
    eq(notes.organizationId, auth.organizationId),
    match === 'any' ? or(...asked) : and(...asked),
  );
  const { after, limit } = searchRange(input);
  const rows = await db
    .select()
    .from(notes)
    .where(and(found, after === undefined ? undefined : lt(notes.id, after as NoteId)))
    .orderBy(desc(notes.id))
    .limit(limit);
  const totalCount = input.expand.includes('totalCount') ? await db.$count(notes, found) : undefined;
  return searchPage(rows.map(presentNote), input, { totalCount });
};
```

```ts
// routes/v1/notes/search.get.ts → GET /api/v1/notes/search
import { defineHandler, SearchResult } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Note } from '#lib/notes/schemas';
import { SearchNotes, searchNotes } from '#lib/notes/search';

export default defineHandler({
  description: 'Search the notes of the current organization, newest first.',
  permissions: [Scope.NOTES_READ],
  openapi: true,
  operationId: 'searchNotes',
  mcp: true,
  input: SearchNotes,
  output: SearchResult(Note),
  handler: ({ input, ...context }) => searchNotes(context, input),
});
```

- **Another order** takes a field of its own named `sort`, and says where each row is in it: `searchPage(rows, input, { position: (row) => … })`.
  Write what the order compares and then the id, which settles a tie. `searchRange(input).after` gives that text back. It comes from the
  caller, who may have changed it: read it as input, keep the tenant outside of it, and answer `errors.INVALID_INPUT` when it makes no sense. It
  must hold no personal data, since the caller can read it.
- **`totalCount`** is a second query, so answer it when `expand` asks for it, and no other time. On a large table, stop the count at a number you document.
- **The words** need an index to be fast: `pg_trgm` for parts of a word, or `tsvector` for whole ones.
- `query` is `secret: true`: it may name a person. Nube leaves it out of [captured calls](observability.md#keep-less-or-send-it-elsewhere) and never repeats it in an error. The URL carries it, so
  the Worker's logs and traces have it unless you set [`redactQueryString`](observability.md#keep-less-or-send-it-elsewhere).

## Write in a transaction

Drizzle's own `db.transaction` runs its callback between `BEGIN` and `COMMIT`, and rolls back when the
callback throws or calls `tx.rollback()`:

```ts
// lib/notes/notes.ts
/** Stores a new note of the organization, in one transaction, and answers it. */
export const createNote = async ({ auth, db }: Context, { title }: CreateNote): Promise<Note> => {
  const row = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(notes)
      .values({ organizationId: auth.organizationId, id: NoteId.create(), title })
      .returning();
    if (!created) {
      throw new TypeError('The insert answered no row.');
    }
    return created;
  });
  return presentNote(row);
};
```

Keep transactions short and keep calls to other services outside them: Hyperdrive pools in transaction mode,
so an open transaction holds one of its connections. An unexpected error answers `500 INTERNAL_ERROR` as any
other does. To answer a rule the database enforces with a failure of your catalog, read the constraint:

```ts
// lib/conflicts.ts
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';

/** The constraint a write broke, when Postgres refused it as a unique violation (SQLSTATE 23505). */
export const uniqueViolation = (error: unknown): string | undefined => {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  if (!(cause instanceof DatabaseError) || cause.code !== '23505') {
    return undefined;
  }
  return cause.constraint;
};
```

Catch around the write, `throw errors.NOTE_ALREADY_EXISTS()` when the constraint is the one you named, and
rethrow anything else.

## Put the tenant in every query

Every query filters by the verified organization: `where: { organizationId }` in a relational query, or
`.where(and(eq(notes.organizationId, organizationId), eq(notes.id, id)))`, with `auth.organizationId` from
the handler, never an input field. Lead every key and foreign key with the organization, so a row can only
reference rows of its own organization.

`bun lint` reads the tables of `database/` that have an `organizationId` column and reports a query that
does not filter on it (`nube/tenant-filter`), or that filters on an input field (`nube/tenant-input`),
as the [lint guide](lint-and-format.md) explains. It reads relational queries and fluent selects, updates and deletes;
review joins, raw SQL and dynamic filters yourself. Row-level security, if you want Postgres to enforce the
organization too, belongs to your migrations: set its setting with `set_config(…, true)` inside the
transaction, since Hyperdrive resets session settings between transactions.

## Develop locally

Under `vp dev` the binding connects straight to the database named by
`CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_<BINDING>`, without Hyperdrive's pool or cache. Put it in
`.env`, which Git ignores, not in `.dev.vars`:

```sh
# .env: a local Postgres
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_DATABASE=postgres://postgres:postgres@localhost:5432/notes

# or your own Neon development branch, over TLS
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_DATABASE=postgres://<role>:<password>@<branch host>/neondb?sslmode=require
```

`vp dev` refuses to start without one: `Hyperdrive binding "DATABASE" must define dev.connectionString for
local development.` The connection string must include a password, even for a local database that ignores
it. `bindings.hyperdrive({ id, dev: { connectionString } })` sets it from `nube.config.ts` instead, for a
connection string without a credential worth keeping. Never point development at production's branch.

## Set up Neon and Hyperdrive

For each environment, create a Neon branch, a role for Hyperdrive and a Hyperdrive configuration on the
branch's direct (unpooled) connection string, as
[Cloudflare's Neon guide](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/)
describes:

```sh
neon branches create --name preview          # the preview branch, a copy of main's schema and data
neon connection-string preview               # its direct connection string, for drizzle-kit
bunx cf hyperdrive create --name notes-preview \
  --origin-scheme postgres --origin-host <branch host> --origin-port 5432 \
  --origin-database neondb --origin-user <role> --origin-password <password>
```

Put the printed id in `environments.preview.env`, and production's in `env`. A branch made from main
copies main's data: reset it, or make it from a schema-only parent, if production's rows must not reach it.
Hyperdrive caches reads for 60 seconds by default and does not invalidate them on a write, so a list read
right after a create can be stale. For an API whose reads must be fresh, turn caching off:
`bunx cf hyperdrive edit <id> --caching-disabled`.

## Migrate with drizzle-kit

```ts
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

// DATABASE_URL is the direct connection string of the Neon branch to migrate, never Hyperdrive's.
export default defineConfig({
  dialect: 'postgresql',
  schema: './database/schema.ts',
  out: './database/migrations',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
```

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate"
  }
}
```

`bun run db:generate` writes the SQL of a schema change to `database/migrations/`, which you review and
commit. `DATABASE_URL=<branch connection string> bun run db:migrate` applies what that branch has not run:
your local database or development branch first, the preview branch before a Preview deploys, and main
before production does. Apply a migration that removes a column only after the code that reads it is gone.
