# Capture

Logs and traces keep metadata alone. Capture is the one destination for content: every operation call and
every refusal, on every transport, becomes one complete record, with its caller, its timing, what it answered
and, when the service says so, its input and output. Nube builds the record; the project's `send` decides
where it goes. A field whose schema says `secret: true` never reaches it, and neither does a token, a raw
request body or an attachment's bytes.

The record is built at the same points that answer the caller, so it always states what the caller received,
including the refusals a middleware never sees: a bad token, the rate limit, a missing scope, an input its
schema refuses.

## Declare it

A project declares capture in `capture.ts` at its root. `send` is project code, five lines for a
[Basin Pipelines](https://developers.cloudflare.com/basin-pipelines/) stream:

```ts
// capture.ts
import { defineCapture } from '@arbol-ai/nube/capture';

export default defineCapture({
  enabled: (env) => env.CAPTURE !== 'off',
  payloads: 'all',
  dimensions: ({ context }) => ({ agentId: context.agent?.id }),
  send: async (records, env) => {
    await env.CALLS.send(records);
  },
});
```

```ts
// nube.config.ts
env: { CALLS: bindings.pipeline({ streamId: '<STREAM_ID>' }) },
```

A Worker composed by hand passes the same object to the builder: `nube<Env>({ …, capture })`.

| Field        | Default | Effect                                                                                                                                                                                    |
| ------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `send`       | None    | `(records, env) => Promise`: keeps the records of one call. Required. A rejection is a failed delivery, logged as `nube.capture.delivery_failed`.                                         |
| `enabled`    | On      | `true`, `false` or a function of `env`, decided for each call; apart from the Worker's `observability` settings. One that throws turns capture off and logs `nube.capture.switch_failed`. |
| `payloads`   | `none`  | `all` also records each decoded input, checked output and failure data, without what their schemas mark. `none` records the metadata alone.                                               |
| `dimensions` | None    | What the call is about, in your words. See [Dimensions](#dimensions).                                                                                                                     |

`defineCapture` refuses any other field. Like the other root modules, `capture.ts` imports nothing that loads
only in workerd. Without background work, as in a test that passes no third argument, or while capture is
off, a call records nothing.

Capture never retries. `send` retries what its destination takes again safely: a stream takes a repeated row
and a consumer deduplicates on `id`; an append that can lose its outcome should not be retried. To map a record
to a stream of another shape, map it in `send`: `env.CALLS.send(records.map((record) => ({ event_id: record.id,
… })))`.

## Mark what never leaves

A schema marks a field with `secret: true`:

```ts
input: {
  username: t.String(),
  password: t.String({ secret: true }),
  logins: t.Array(t.Object({ user: t.String(), totpSecret: t.String({ secret: true }) }, { additionalProperties: false })),
},
```

The mark applies to an output and to a failure's `dataSchema` as well, and to whatever the marked schema
holds: `t.Array(t.String(), { secret: true })` removes the whole field. It changes nothing else: the caller
still receives its output, the handler its input, and no OpenAPI document or tool listing carries the word, so
marking a field changes no published contract.

`withoutSecrets(schema, value)`, from `@arbol-ai/nube/schemas` and from this entry, is what capture calls.
It answers a copy, at any depth: through objects, records, arrays, tuples, unions, intersections, optional
fields and references. The value it was given never changes. A marked list item goes with its value, a marked
tuple position becomes `null`, and a schema marked at its root answers `undefined`.

It fails closed wherever a schema cannot speak for a value:

- A name marked in any member of a union is removed from all of them. Reading which member a value belongs
  to would depend on checks that a missing format makes fail in silence.
- A key a strict object refuses is removed, even if something added it after the check.
- A value of a type its schema does not admit is removed, and so is one under a `$ref` the schema does not
  define.

### Codecs

An input codec can move a value to where no mark reaches, so an input whose schema has both codecs and a
mark is recorded as its schema checked it, defaults applied, before the codecs ran. An input without a mark is
recorded decoded, as the handler received it.

Mark a field where the wire carries it. `pipeSchema(source, target)` and `inputSchema(schema, wire)` throw a
`TypeError` when the canonical schema marks a field and the wire schema marks none. A wire schema that gives a
secret another name must mark it under that name too.

## What a record holds

`CaptureRecord` is the record's schema and its type. Each field is present on every record, `null` where the
call never reached it.

| `id` | This record and no other: a UUIDv7, so ids sort by time. A `send` that retries keeps it; a consumer deduplicates on it. |
| `service` | The application's name. |
| `operation` | The operation's name; `null` when a refusal names none. A requested path never travels. |
| `organizationId` | The verified caller's organization; `null` before verification. |
| `actorId` | The verified caller, as its token states it. |
| `actorKind` | `user` or `service`. |
| `requestId` | The request's id, the one in `x-request-id`. An MCP batch shares one, so it does not identify a record. |
| `traceId` | The trace id of the span Workers traces for the call, or `null`; never made up. |
| `surface` | `http` or `mcp`. |
| `occurredAt` | When the call finished, in Unix milliseconds. |
| `durationMicros` | How long execution took, or admission for a refusal. |
| `outcome` | `success` when the caller received its output, `failure` when it received a failure. |
| `errorCode` | The failure's code, or `null`. |
| `stage` | `admission` for a refusal before the shared execution path, `execution` from there on, as the admission log line and the trace tell them apart. |
| `version` | The application's version. |
| `effect` | The operation's `read`, `write` or `delete`. |
| `scopes` | The scopes the operation declares. |
| `httpMethod` | On HTTP, the route's method. |
| `httpPath` | On HTTP, the route's path template: `/v1/notes/{noteId}`. |
| `mcpTool` | On MCP, the tool's name. |
| `clientId` | The OAuth client the verified token was issued to. |
| `grantedScopes` | The scopes the verified token grants. |
| `userAgent` | On HTTP and MCP, the request's `user-agent`, cut to 200 characters. It tells a CLI from a browser; it is what the caller claims. |
| `tokenSha256` | The hex SHA-256 of the verified token: it joins the calls of one session, and the token never travels. A refused token is never read. |
| `dimensions` | What the `dimensions` callback named. |
| `usage` | The [meter](metering.md) events for the call, with a UUIDv7 per event. Compare their ids with provider receipts to verify delivery. Empty without `meter.ts`. |
| `startedAt` | When the transport began admitting the call. |
| `admissionMicros` | How long admission took. |
| `input` | Under `payloads: 'all'`, the input as [above](#codecs); `null` for a refused input. |
| `output` | Under `payloads: 'all'`, the checked output as the caller received it, without its secrets. For an attachment, its `contentType`, `filename` and `byteLength`. |
| `failureData` | Under `payloads: 'all'`, the failure's data without its secrets: for `INVALID_INPUT`, its `issues`, which never hold the refused values. |

A byte body, the token and every other header stay out of it. A handler or `context.ts` reads the same
`userAgent` from its invocation.

## Dimensions

`dimensions` says what a call is about, in identifiers only your service knows: an agent, a contact, a
conversation. It receives `env`, `operation`, `surface`, `principal`, `authority` without its token,
`userAgent`, the prepared `context` and the decoded `input`, and answers an object of strings. The record keeps the first 32 and cuts
each to 256 characters. A value that is not a non-empty string is left out.

`context` is empty when the call was refused before it was prepared, and `input` absent. It runs as background
work, so read what the call already knows and start nothing. One that throws leaves the record without
dimensions and logs `nube.capture.dimensions_failed`.

`defineCapture<PreparedContext<typeof context>>` types `context`, importing the context's type alone.

## The data lake

With a Pipelines stream as the destination, capture is the write side of a data lake Cloudflare runs end to
end:

```
Worker ─▶ send ─▶ Basin Pipelines stream ─▶ pipeline SQL ─▶ sink ─▶ Iceberg table in R2 ─▶ Basin SQL
```

1. **The stream** takes each row and checks it against the schema you give it: the fields of the record table
   above, or the row your `send` maps it to. A row the schema refuses is dropped without an error.
2. **The pipeline** is SQL that reads the stream and writes to sinks: `INSERT INTO captures_sink SELECT * FROM
   captures_stream`.
3. **The sink** writes Parquet files to an [Apache Iceberg](https://iceberg.apache.org/) table in an R2 bucket
   that Basin Catalog manages.
4. **[Basin SQL](https://developers.cloudflare.com/basin-sql/)** queries the table, read-only, and so can any
   engine that reads Iceberg.

`bunx wrangler basin pipelines setup` creates the bucket, stream, sink and pipeline interactively; bind the
stream by the id `bunx wrangler basin pipelines streams list` shows. Basin Pipelines needs the Workers Paid plan.
A stream cannot change once created: when a release changes the record (the changelog says so), create a new
stream and point the binding at it.

### One row per usage event

Basin SQL cannot unnest a list, so to sum usage, have the pipeline also write each usage event to a table of its
own. A pipeline takes several `INSERT` statements; create it with this SQL instead of the one above, after a
second sink, `usage_sink`, for the table `default.usage`:

```sql
INSERT INTO captures_sink SELECT * FROM captures_stream;

WITH flat AS (
  SELECT "requestId", "organizationId", "operation", "occurredAt", UNNEST("usage") AS u
  FROM captures_stream
)
INSERT INTO usage_sink
SELECT u.id AS id, u.feature AS feature, u.value AS value, "organizationId" AS organization_id,
  "operation" AS operation, "requestId" AS request_id, "occurredAt" AS occurred_at
FROM flat;
```

Try it on a test stream first. The Pipeline SQL reference documents each part (`UNNEST` in the select list, one
per statement; `.` for a struct's fields; several statements in one pipeline), but no test of Nube can run a
pipeline. [Metering](metering.md#validate-spend) shows what to ask the table.

## Query records with Basin SQL

Basin SQL folds unquoted names to lowercase, so quote the record's camelCase fields. The failures of each
operation, most frequent first:

```sql
SELECT "operation", "errorCode", count(*) AS failures
FROM default.captures
WHERE "outcome" = 'failure'
GROUP BY "operation", "errorCode"
ORDER BY failures DESC
LIMIT 20
```

Calls and their median duration per organization since a date:

```sql
SELECT "organizationId", count(*) AS calls, median("durationMicros") AS median_micros
FROM default.captures
WHERE to_timestamp_millis("occurredAt") >= '2026-12-01T00:00:00Z'
GROUP BY "organizationId"
ORDER BY calls DESC
LIMIT 20
```

Run them in the dashboard, or with `bunx wrangler basin sql query "<ACCOUNT_ID>_captures" "<SQL>"` and a token in
`WRANGLER_BASIN_SQL_AUTH_TOKEN`. Basin SQL has no Workers binding: a Worker queries it over `fetch` with the token
as a secret. To follow one call from its trace to its record, filter by `"traceId"` or `"requestId"`: the record
carries the trace id Workers traced, and `x-request-id` the request id.

## What delivery costs and promises

Nothing of this reaches the caller. The record is built and sent on a timer after the response, inside the
call's `waitUntil`, in a promise of its own. The only work added to the isolate is walking and encoding what
Nube already bounds, 32 KiB in and 256 KiB out unless an operation raises its limits.

A failed delivery logs `nube.capture.delivery_failed` with the request id alone. Background work is best
effort: an evicted isolate loses what it had not sent. A fact that must never be lost belongs in the database,
in the same transaction as the change.
