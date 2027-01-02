# Errors, recovery and telemetry

## Write the recovery first

A stable code tells a caller what to do. Reuse a standard error where it already
describes that recovery. Add your own to `errors.ts`. Give each one a
fixed HTTP status, a 4xx or 5xx that HTTP registers. Its other fields are `retryable`, `retryAfter` and
`dataSchema`; the build refuses any other, and a message among them: the code says what happened.

```ts
// errors.ts
import { defineErrors } from '@arbol-ai/nube';

export default defineErrors({
  NOTE_NOT_FOUND: 404,
});
```

Declare `errors: ['NOTE_NOT_FOUND']` on the operation or the folder middleware that
can answer it, and write `throw errors.NOTE_NOT_FOUND()`. Return the resource directly on success.
An undeclared error of your own, an unexpected exception or invalid output can become
`INTERNAL_ERROR`. An error that says which fields to correct takes `FieldIssues` as the `issues` of its
`dataSchema`, and is answered with `errors` as `INVALID_INPUT` is. The rest of the `dataSchema` is
the `data` of the answer, over HTTP and in a tool: declare only what the caller may see. Inspect `.nube/errors.json`. Never interpolate submitted values,
identifiers, provider text, cookies or stack traces into a public failure.

| Situation | Caller action |
| --- | --- |
| 401, missing, invalid or expired token | Obtain a fresh access token for this resource: sign in again or request a new service token |
| 403, insufficient authority | Explain which permission or approval is missing where disclosure is safe |
| 404, missing or private item | Return to an accessible collection without revealing another tenant |
| `INVALID_INPUT` | Keep the draft and correct fields using safe issue paths |
| 429 | Respect `Retry-After` and the operation's retry policy |
| 503 `UPSTREAM_UNAVAILABLE` before the operation runs | The token issuer's keys could not be read. Retry later with the same token |
| Upstream outage or ambiguous effect | Preserve the uncertainty. Check the receipt before retrying a write or paid call |

Document the code, status, user-visible meaning, recovery and retry safety for each operation.
Distinguish a confirmed empty result from a failed lookup. HTTP problems have
`application/problem+json`, a stable `code`, and a `type` that starts with what `problemTypes` of
`nube.config.ts` states, such as the page that documents your errors. They carry no message in any language: the app words the
codes its people meet, and an MCP tool's `description` says what a failure means. Use the response's `X-Request-Id`
for support.

An integration with a portal uses the codes that Nube shares, such as `CONNECTION_NOT_FOUND` and `CREDENTIALS_REJECTED`, and so does any service for
`VERSION_CONFLICT`: list them in the route's `errors`. The build refuses one that `errors.ts` declares again, even with the same meaning. To change the wait, give the
seconds that are left, `throw errors.LOGIN_COOLING_DOWN({ retryAfter: 840 })`. It also refuses a code of your own for another system that does not answer, such as
`PORTAL_UNAVAILABLE`: write `console.error('The portal did not answer.', error)`, which says which one it was, and `throw errors.UPSTREAM_UNAVAILABLE()`. A code that says something else is
yours, such as `SLOT_TAKEN`. See [Errors of integrations](https://github.com/getarbol/nube/blob/main/docs/reference/standard-errors.md#errors-of-integrations).
For `INVALID_INPUT` the client decodes JSON Pointers into `issue.path`. Pass the
`ClientError` and registered field names to `formIssues` from `@arbol-ai/nube/client`.
Render `fields` beside the corresponding inputs and `summary` above the form. Keep
unmatched issues visible. See [direct calls and errors](decisions.md) for a worked example.

## Choose what to observe

Observability is Cloudflare's own, and on by default: Workers Logs index the `nube.*` JSON lines, Workers traces each
invocation with a named span for each step, and Workers Issues groups errors by their class and stack. There are no
observers and no switch of Nube's own: the Worker's `observability` settings in `nube.config.ts` keep or drop each.

- While developing, read what `vp dev` prints: a line for each request, tool call, task, cron, batch and Workflow step,
  named by its route with its code, and each error whole. A credential refused says why: `401 UNAUTHORIZED (aud)`. Then
  query the Local Explorer it names, over the tables `spans` and `logs`: `POST /cdn-cgi/local/explorer/api/local/observability/query` with `{"sql":"SELECT name, outcome, duration_ms, error
  FROM spans ORDER BY start_ms DESC LIMIT 20"}`. Do this before you add a `console.log`.
- In production, start from the issue, then its trace, then the Workers Logs query `event = "nube.unexpected"` and its
  `requestId`. A `ProjectError` is a mistake of the project, and its message names the operation and the field to correct.
  A call that answered an error of `errors.ts`, an `INVALID_INPUT` or an `UpstreamError` is `nube.operation.failed`, with its
  `errorCode` and the `fields` to correct. A 5xx also logs its error, which says how another service failed.
  Refusals before execution are `nube.admission.rejected` with their `errorCode` and, for a credential, the `reason`. A
  webhook refused is `nube.webhook.rejected` with its `reason`.
- Report an error you catch with `reportUnexpected(error, surface, requestId)`, so it opens an issue and its line names the request.
  Without a request to name, `console.error(error)` is enough. Never describe an error by hand.
- Name a step worth timing with `tracing.enterSpan('ask the payers', …)` from `cloudflare:workers`: a constant name,
  ids and counts as attributes. Never add an OpenTelemetry SDK, and never invent a trace id.
- Count and chart from Workers Logs, or export with `observability.logs.destinations` and
  `traces.destinations` (OTLP) in `nube.config.ts`.
- For a metric queried with SQL, declare an Analytics Engine dataset and call `writeDataPoint` in
  the code that knows the fact, with constant names, ids and numbers only.
- Logs can include an error message. Traces receive only the exception class from Nube. Never put a credential in one, and never log the principal, payload, URLs or token claims.
- For a sensitive service that must not keep diagnostics, set `observability: { enabled: false }`
  for that mode, or lower `logs.headSamplingRate`. Check invocation logs, traces, request URLs,
  query redaction and exporter settings too. A URL path
  can contain a secret even if the query is redacted.
- Content capture is an independently authorized destination. Never add a capture destination,
  backfill, ingest binding or provider payload to make debugging easier. Keep secrets out
  of all destinations.

## Meter usage

Declare what a billable call uses in its contract, never by calling a provider from the handler:
`meter: 'lookups'` for one unit per successful call, or
`meter: { feature: 'lookups', value: (output) => output.records.length }`. Everything else lives in
`meter.ts`; a call's events are CloudEvents, sent once in one batch after the answer, in `waitUntil`.

- `defineMeter({ features, send, onEvent?, enabled?, check?, onCheckError? })`. `features` types every
  `meter` and `usage.track()`, so a typo fails to compile. Map `event.id` to the provider's
  idempotency key so retried batches count once, after the organization when a provider's keys are shared by the
  whole account, as Autumn's are: `${event.subject}:${event.id}`. Keep the UUIDv7 of each event unchanged.
  An MCP batch can share a request id across several billable calls.
- Use `usage.track(feature, value)` for units the answer cannot show, such as model tokens.
- Turn the meter off for previews and local runs with `enabled: (env) => …`, not by removing it.
- Add `meter: { queue: true }` to `nube.config.ts` when usage must survive a provider failure: it declares the
  queue `<name>-usage`, its consumer and `<name>-usage-dlq`. Without it, `send` is tried once after the
  answer and a failure is only logged (`nube.meter.delivery_failed`).
- Guard spending with `meter: { check: true }` or `usage.check()` and a `check` in `meter.ts`; a
  refusal answers 402 `USAGE_LIMIT_REACHED`. Keep `onCheckError: 'allow'` unless a provider
  outage must stop paid work.
- For Autumn, spread `autumnMeter((env) => ({ secretKey: env.AUTUMN_SECRET_KEY }))`, of `@arbol-ai/nube/autumn`, in `defineMeter`. Never
  write its requests by hand.
- In a `send` of your own, try every event before you throw: a batch mixes organizations, and one the provider refuses must
  not hold back the others. Count usage beyond the balance too.
- Labels are ids and short codes, never text a person wrote. Usage that must never be lost goes
  to the service's own database in the same transaction.
- Capture records carry each call's `usage` with the same ids: reconcile billing against the data
  lake, never against Analytics Engine, which samples.

## Metrics and the data lake

- Calls, failures and durations by operation come from Workers Logs and traces, with no code.
- `capture.ts` hands each call's full record to its own `send(records, env)`, such as
  `env.CALLS.send(records)` on a Basin Pipelines binding. The stream's schema follows `CaptureRecord`,
  or the row `send` maps each record to.

See [metering](https://github.com/getarbol/nube/blob/main/docs/guides/metering.md),
[framework observability](https://github.com/getarbol/nube/blob/main/docs/guides/observability.md)
and [standard errors](https://github.com/getarbol/nube/blob/main/docs/reference/standard-errors.md).
