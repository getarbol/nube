# Observability

See what ran, how long each step took and what failed, with Cloudflare's own tools and nothing to set up. Nube adds
no observer, SDK or exporter: it names the spans Workers traces, logs errors so Workers Issues can group them, and
gives every request an id.

## While you develop

`vp dev` prints one line for everything that finishes, whatever started it, and an error as it was thrown:

```text
GET /api/v1/patients  401 UNAUTHORIZED (aud)  3 ms
POST /api/v1/service-requests  ok  20 ms
workflow process-lab-request › ask the payer  ok  8 ms
workflow process-lab-request › keep the result  failed  19 ms
TypeError: Cannot read properties of undefined (reading 'unit')
    at routes/…/process-lab-request.ts:41:27
queue clinic-notifications  ok  4 ms
send usage lab_requests 1  ok  6 ms
cron 0 7 * * *  ok  5 ms
tools/call get_patient  ok  4 ms
GET /api/v1/service-requests/{serviceRequestId}/report  409 REPORT_NOT_READY  8 ms
POST /hooks/{provider}  ok  6 ms
```

A line names the route a request reached, whatever became of it, and shows the path as it was asked for only when nothing
answers there. In parentheses is [why a credential was refused](identity-providers.md#troubleshooting).

It also shows the address of Cloudflare's
[Local Explorer](https://developers.cloudflare.com/workers/local-development/local-explorer/),
`http://localhost:5173/cdn-cgi/local/explorer`. Open it to:

- follow a request step by step, with the time each one took, in its trace;
- read the logs beside the span that wrote them;
- run a cron now, without waiting for its schedule;
- look inside KV, R2, D1, Durable Objects and Workflow runs.

An agent asks the same with SQL, over the `spans` and `logs` tables:

```sh
curl -X POST http://localhost:5173/cdn-cgi/local/explorer/api/local/observability/query \
  -H 'content-type: application/json' \
  -d '{"sql":"SELECT name, outcome, duration_ms FROM spans ORDER BY start_ms DESC LIMIT 20"}'
```

## In production

Nube turns all of it on for the Worker, so the first deployment is already observed:

| To                      | Open                                                                                                        | What Nube gives it                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Know what is broken     | [Issues](https://developers.cloudflare.com/workers/observability/issues/)                                   | Errors with their class and stack, so one bug is one issue |
| See where the time went | [Traces](https://developers.cloudflare.com/workers/observability/traces/)                                   | A named span for each step                                 |
| Find one request        | [Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/), filtered by `requestId` | The id every response carries                              |
| Watch it live           | `cf observability tail --worker clinic`                                                                     | The same names                                             |
| Be told                 | Monitors and Issue automations, in the dashboard                                                            | Constant names to alert on                                 |

An Issue automation can send a new issue to a webhook, to a chat or to a coding agent. Workers Issues is in beta, and
an occurrence is an uncaught exception, a failed invocation, a 5xx answer or an error logged with `console.error`.

## The spans of a call

```text
POST /api/v1/service-requests       the invocation, named by its route, never by the path requested
├─ authenticate                     the token or the key
├─ features                         features.ts, once per request
├─ access edit project              policy.ts, for each question or write
├─ context                          context.ts
├─ middleware                       each _middleware.ts, around what it wraps
└─ handler                          your code, with its fetches, queries and bindings inside
   └─ SELECT notes authors           each query to Postgres
```

| The rest                  | Its spans                                                                    |
| ------------------------- | ---------------------------------------------------------------------------- |
| A route outside a version | `POST /hooks/{provider}`, as its file names it                               |
| An MCP request            | `tools/call <tool>` for each call it carries; `POST /mcp` when it calls none |
| A task                    | `task <operation>`, with the id of the request that asked for it             |
| A cron                    | `cron <schedule>`, and `cron <file>` for each module that schedule runs      |
| A queue                   | `queue <name>` for each batch                                                |
| A Workflow                | `workflow <file>`, and `step <name>` for each attempt of each step           |
| An email                  | `email`                                                                      |
| [Usage](metering.md)      | `send usage` for each batch, or `queue usage` when a queue holds it first    |

The span of a request, of each tool call and of each task carries `service.name`, `operation.name`, `nube.surface`,
`organization.id`, `request.id`, `nube.outcome` and, for a failure, its code as `error.type`: the status, for a route
outside a version. One refused before its operation ran says the same, with what was known by then, and a refused credential
[why](identity-providers.md#troubleshooting), as `nube.reason`. A 5xx marks it as an error; a refusal of the caller, a 4xx,
does not. An MCP request that carries several calls is a failure when one of them is.

### Queries

Cloudflare traces D1, KV, R2 and the calls to a Durable Object. Of Postgres it traces the connection, so Nube adds a span for
each query of a project that has `pg` in its `dependencies`: through Drizzle, a pool or a client, with nothing to write. Its
name is what the query does and its tables, `SELECT notes authors`, also as `db.query.summary`. It says how many rows came,
as `db.response.returned_rows`, or the code Postgres refused it with, `23505`, as `error.type`, and the constraint it broke, as
`db.constraint`. A query that never reached Postgres has the class of its error. It never holds the query's text, its values or the message of its error, which may name a person. A cursor has no span.

Name a step of your own with [Cloudflare's tracing](https://developers.cloudflare.com/workers/observability/traces/custom-spans/).
Give it a constant name, and ids or counts as attributes:

```ts
import { tracing } from 'cloudflare:workers';

const affiliations = await tracing.enterSpan('ask the payers', async (span) => {
  span.setAttribute('payers.count', payers.length);
  return await Promise.all(payers.map(readAffiliation));
});
```

A project's tests run it too. Its spans keep nothing there: to read one back, a test installs its own `tracing.enterSpan`.

## Errors

An error nobody expected answers `INTERNAL_ERROR` to the caller and is logged twice, on purpose:

1. **The error itself**, with `console.error`: its class and its stack, which Issues groups by and maps to your source
   lines. Its message is kept when it names only code: the engine's own, such as
   `Cannot read properties of undefined (reading 'unit')`, and a `ProjectError`, below. Any other message may hold a
   record, a URL or a query parameter, so it reads
   `Unexpected in operation. Its message is withheld, since it may hold data.`
2. **A `nube.unexpected` line**, which says which request it was: `surface`, `operation`, `requestId`, the error's
   `name`, its `causes`, its `issueCount` and `locations`. When the error or one of its causes has them, it also says the
   `code` (`ECONNRESET`, or `23505` of Postgres), the `status` another service answered, and the declared `fields` that a
   stored record breaks.

A `ProjectError` is a mistake of the project that only a call shows, and its message says what to correct:

```text
ProjectError: Operation "getPatient" answered what its output does not declare: /contacts/*/phone must be string.
ProjectError: Operation "getPatient" answered RECORD_LOCKED, which its errors do not list. Write errors: ['RECORD_LOCKED'], beside the others it answers.
ProjectError: A service answered what its call does not declare: /authorizations/*/id must be string.
ProjectError: A webhook answered no signing secret: check the binding that holds it.
ProjectError: api.workos.com answered 401. Check the credential this Worker sends it.
ProjectError: workosAuth: scopeGroups takes <group>:<namespace> pairs, such as integrations:notebook.
```

`*` stands for an index, or for a key that no schema declares, which may be data. `vp dev` shows it as it came.

`vp dev` shows the original error, message and causes included. A cron, queue, email or Workflow that throws is thrown on,
so Cloudflare records it and retries what it retries.

An error your code catches opens an issue too when you report it:

```ts
import { reportUnexpected } from '@arbol-ai/nube';

try {
  await refreshRates();
} catch (error) {
  reportUnexpected(error, 'rates', principal.requestId);
  return lastKnownRates;
}
```

`describeError(error, known?)` answers the same safe description for a line of your own.

## The `nube.*` lines

One JSON line per event, whose fields Workers Logs indexes: query `event = "nube.unexpected"`, then
`requestId = "<id>"`. They are warnings, so the error beside them is what opens an issue.

| `event`                        | Fields besides `event`                                                                                           |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `nube.unexpected`              | `surface`, `operation` and `requestId` when known, `name`, `code`, `status`, `causes`, `fields`, `locations`, …  |
| `nube.operation.failed`        | `operation`, `surface`, `requestId`, `errorCode`, `httpStatus`, `fields`, and the error's own, as above          |
| `nube.admission.rejected`      | `service`, `operation`, `requestId`, `traceId`, `surface`, `occurredAt`, `durationMicros`, `errorCode`, `reason` |
| `nube.webhook.rejected`        | `requestId`, `reason`. See [webhooks](webhooks.md#when-a-delivery-is-refused)                                    |
| `nube.access.*`                | `requestId`, `verb`, `resource` (its type, never its id), `action` for a question, `reason`, `error`             |
| `nube.features.resolve_failed` | `requestId`, `reason`, `error`                                                                                   |
| `nube.workflow.step_failed`    | `surface`, `step`                                                                                                |
| `nube.capture.*`               | `requestId`; none for `switch_failed`                                                                            |
| `nube.meter.*`                 | The operation and request id, or the queue's name; never the usage. See [metering](metering.md)                  |

`nube.operation.failed` is written for each call that answered a failure it may answer: an error of `errors.ts`, an
`INVALID_INPUT`, or an `UpstreamError` nobody caught. It says where it was thrown, in `locations`, and the declared `fields` to
correct, where `*` stands for an index or a key that may be data. A `RECORD_INCOMPLETE` says those that the guide misses. For an `UpstreamError` it also says what the caller never
learns: its `fault`, its `reason`, the `status` the service answered and the class of its `causes`. Count them by
`errorCode`, or find one by its `requestId`. Under `vp dev` only a 5xx writes it.

`nube.admission.rejected` is written for each request refused before its operation runs: an unknown path, a missing or
refused token, a missing scope, a credential its `credentials` does not list, the rate limit, a body over its limit, or an
input that cannot be read, such as a body that is no JSON. `reason` says [why a credential was refused](identity-providers.md#troubleshooting), which its caller never
learns. An input its schema refuses is the operation's own `INVALID_INPUT`, on its span and in `nube.operation.failed`. Under `vp dev` the request's own
line says it all.

No line, span or error of Nube holds a body, an input or output, a header, a URL, a query string, a token or a cookie.
Hold your own to the same rule. Cloudflare's own record of each request has its whole URL, with the query string, unless
[`redactQueryString`](#keep-less-or-send-it-elsewhere) is `true`.

## Request ids

Every request gets a new UUIDv7, which a caller cannot choose. It is the `x-request-id` of every response, failures
included, `principal.requestId` in a handler and in `context.ts`, `requestId` in each line and `request.id` on the
span. Every response also carries `server-timing: total;dur=<milliseconds>`.

Work that outlives the request has none of its own. Store `durableCorrelation(principal.requestId, traceparent?)` with
it: it answers `{ requestId }`, with `originTraceParent` when you pass a W3C `traceparent` that parses.

## Keep less, or send it elsewhere

State what you want to change in `nube.config.ts`, under Cloudflare's names. The rest keeps its default:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';

export default defineConfig({
  origin: 'https://notes.example.com',
  compatibilityDate: '2026-12-21',
  // One trace in twenty, and no line for each invocation.
  observability: { traces: { headSamplingRate: 0.05 }, logs: { invocationLogs: false } },
});
```

| Setting                               | Default | Effect                                  |
| ------------------------------------- | ------- | --------------------------------------- |
| `enabled`                             | `true`  | Logs, traces and issues together        |
| `redactQueryString`                   | `false` | `true` removes query strings from URLs  |
| `logs.enabled`, `logs.invocationLogs` | `true`  | Your lines, and one for each invocation |
| `traces.enabled`                      | `true`  | A trace for each invocation             |
| `issues.enabled`                      | `true`  | Errors grouped into issues              |

Cloudflare [charges for what it ingests and keeps](https://developers.cloudflare.com/workers/platform/pricing/) beyond
the plan's allowance, so a busy Worker samples its traces first. `logs.destinations` and `traces.destinations` send
them over OTLP to a destination of your account, with no code. For a number you chart, write a data point to
[Workers Analytics Engine](https://developers.cloudflare.com/analytics/analytics-engine/); for a record of what each
call carried, see [capture](capture.md).
