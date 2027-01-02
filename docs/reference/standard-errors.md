# Standard errors

Every error catalog holds these errors, and every operation may answer them without declaring them. This
page lists each one with its status, its retry semantics and what a caller does about it, then
when it is answered and the data it carries. It is the one list of them; other pages link here. [Errors, recovery and telemetry](../../.agents/skills/nube/references/operations.md) explains how to declare your own.

| Name                  | Code                      | Status | Retryable | What a caller does                                                                                |
| --------------------- | ------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------- |
| `invalidInput`        | `INVALID_INPUT`           | 400    | No        | Correct the fields in `errors`                                                                    |
| `unauthorized`        | `UNAUTHORIZED`            | 401    | No        | Send `Authorization: Bearer <token>`; a refused token's challenge carries `error="invalid_token"` |
| `usageLimitReached`   | `USAGE_LIMIT_REACHED`     | 402    | No        | Upgrade the plan or add credit, then retry                                                        |
| `forbidden`           | `FORBIDDEN`               | 403    | No        | Ask for the scope `WWW-Authenticate` names                                                        |
| `featureNotEnabled`   | `FEATURE_NOT_ENABLED`     | 403    | No        | An administrator enables the features `features` lists; retrying will not help                    |
| `notFound`            | `NOT_FOUND`               | 404    | No        | Check the path against the OpenAPI document                                                       |
| `methodNotAllowed`    | `HTTP_METHOD_NOT_ALLOWED` | 405    | No        | Use a method `Allow` lists                                                                        |
| `tooLarge`            | `REQUEST_TOO_LARGE`       | 413    | No        | Send a smaller body                                                                               |
| `unsupportedMedia`    | `UNSUPPORTED_MEDIA_TYPE`  | 415    | No        | Send a type the operation lists                                                                   |
| `rateLimited`         | `RATE_LIMITED`            | 429    | Yes       | Wait `Retry-After` seconds: 60, or the application's `rateLimit.retryAfter`                       |
| `internal`            | `INTERNAL_ERROR`          | 500    | No        | Report the `requestId`; the exception's message is never sent                                     |
| `upstreamUnavailable` | `UPSTREAM_UNAVAILABLE`    | 503    | Yes       | Retry later                                                                                       |
| `upstreamTimeout`     | `UPSTREAM_TIMEOUT`        | 504    | Yes       | Retry later                                                                                       |
| `outcomeUnknown`      | `OUTCOME_UNKNOWN`         | 502    | No        | Read the resource before repeating                                                                |

The name is the error's factory in every catalog, `standardErrors.notFound.create()`, and `defineErrors` refuses
an error of your own with the same name or code. A handler throws any of them, `throw errors.FORBIDDEN()`,
whatever its contract lists in `errors`, except the five that routing, admission and reading a body answer
before a handler could: `NOT_FOUND`, `HTTP_METHOD_NOT_ALLOWED`, `UNAUTHORIZED`, `REQUEST_TOO_LARGE` and
`UNSUPPORTED_MEDIA_TYPE`. A handler's `errors` has no such code in its type, and one it answers anyway is
`INTERNAL_ERROR`; a byte body's `read()` throws the last two itself.

## Errors of integrations

An integration with an insurer or another portal answers these too, and any service the last two. Nube has them, with one meaning
in every service, so no `errors.ts` declares them: a route lists those it may answer, `errors: ['CONNECTION_NOT_FOUND']`, and only
then are they in its contract.

| Code                        | Status | Retryable  | What it says                                                                                    |
| --------------------------- | ------ | ---------- | ----------------------------------------------------------------------------------------------- |
| `CONNECTION_NOT_FOUND`      | 404    | No         | The organization has not connected this account. An administrator connects it                   |
| `CONNECTION_REQUIRED`       | 409    | No         | The organization has several accounts: say which one with `connectionId`                        |
| `CONNECTION_BUSY`           | 409    | Yes, 15 s  | Another sign-in of the same account is in progress                                              |
| `LOGIN_COOLING_DOWN`        | 429    | Yes, 120 s | The last sign-in failed, and the service waits so that the portal does not lock the account     |
| `CREDENTIALS_REJECTED`      | 422    | No         | The portal refused the user or the password. An administrator corrects them                     |
| `LOGIN_FORM_RETURNED`       | 422    | No         | The portal showed its login form again and did not say why                                      |
| `SELECTION_REQUIRED`        | 409    | No         | The account opens several branches and the service cannot choose one                            |
| `SIGN_IN_OUTCOME_UNKNOWN`   | 502    | No         | The sign-in was sent and its answer was lost: a wrong password would count twice                |
| `SESSION_EXPIRED`           | 503    | Yes, 5 s   | The session ended during the call, which signs in again when it is repeated                     |
| `PROVIDER_ACCESS_DENIED`    | 403    | No         | The portal refused the request itself, whoever asked                                            |
| `PROVIDER_PROTOCOL_CHANGED` | 502    | No         | The portal answered something the service does not know how to read                             |
| `AFFILIATION_UNRESOLVED`    | 502    | Yes        | The answer could not be confirmed as this person's. It never means that they are not affiliated |
| `AUTHORIZATIONS_UNRESOLVED` | 502    | No         | The same of a list of authorizations: a part of it is never given as the whole                  |
| `RECORD_INCOMPLETE`         | 409    | No         | The record lacks what a country's guide asks for: `errors` says each field. No route lists it   |
| `VERSION_CONFLICT`          | 409    | No         | Somebody changed the resource after the caller read it. Read it again before you change it      |

### The seconds that are left

The seconds of the table are the usual ones. A service that knows how many are really left gives them with the failure, and
`Retry-After` says those:

```ts
throw errors.LOGIN_COOLING_DOWN({ retryAfter: 840 });
```

An error of your own takes them too once it declares a `retryAfter`, after its data when it has some:
`errors.NOTE_LOCKED({ minutes: 5 }, { retryAfter: 300 })`. A module outside a handler gives them to the error that it builds:
`new OperationError(catalog.LOGIN_COOLING_DOWN.create(), { retryAfter: 840 })`.

### Another system that does not answer

A portal that does not answer is `UPSTREAM_UNAVAILABLE`, and one that takes too long `UPSTREAM_TIMEOUT`, whichever system it is: what
a caller does about it is the same. Which one failed is for whoever runs the service, so the log says it, without what a person
sent, and the answer does not:

```ts
console.error('The portal of claims did not answer.', error);
throw errors.UPSTREAM_UNAVAILABLE();
```

### What the build refuses

| In `errors.ts`                                                                                                               | Write instead                                                        |
| ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| A code of the table, with another meaning or the same                                                                        | The code in the `errors` of the route, and the wait with the failure |
| A code that ends in `UNAVAILABLE`, `UNREACHABLE`, `TIMEOUT`, `TIMED_OUT` or `DOWN`, at 502, 503 or 504: `PORTAL_UNAVAILABLE` | `errors.UPSTREAM_UNAVAILABLE()` or `errors.UPSTREAM_TIMEOUT()`       |

A code that says something else stays with its project, such as `SLOT_TAKEN` or a `SLOT_UNAVAILABLE` of 409. Two states that a caller
answers in different ways keep two codes.

## Errors of your own

`errors.ts` names them with `defineErrors`, by a code in capitals such as `NOTE_LOCKED`, with its status or its fields:

```ts
export default defineErrors({
  NOTE_NOT_FOUND: 404,
  NOTE_LOCKED: { status: 409, retryable: true, retryAfter: 5 },
});
```

A field it does not know, or one that holds something else, stops the build:

| Field        | Takes                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| `status`     | The HTTP status of a failure, one of 4xx or 5xx that HTTP registers: `404`, `409`                                 |
| `retryable`  | `true` when the same request may succeed later                                                                    |
| `retryAfter` | The seconds a client usually waits before it tries again. [A failure says those left](#the-seconds-that-are-left) |
| `dataSchema` | What the caller gets with it, `{ minutes: t.Integer() }`, which `errors.NOTE_LOCKED({ minutes: 5 })` fills        |

## Show them to people

An error has no message: its code says what happened, and a comment above it in `errors.ts` says more to whoever reads the code. A
screen words the codes that its people meet, in their language and beside its other texts, and has one sentence for the rest:

```ts
const words: Partial<Record<string, string>> = {
  NOTE_NOT_FOUND: 'Esta nota ya no existe.',
  NOTE_LOCKED: 'Otra persona está editando la nota.',
};

export const describeError = (error: ClientError) =>
  words[error.code] ?? 'No se pudo completar. Intenta de nuevo.';
```

For an agent, the tool's `description` says what a failure means: "An error leaves the affiliation unknown."

## Input corrections

An invalid parameter, malformed JSON, repeated query key or an input that fails its schema can
cause `INVALID_INPUT`. When a field can be identified the HTTP problem includes `errors`
with a JSON Pointer and a safe detail. The client decodes each pointer into path segments.

An error of your own can say the same. Take `FieldIssues` as the `issues` of its `dataSchema`, and what you throw is
answered as `errors`, declared in the OpenAPI document and read by `ClientError.issues` and `formIssues`:

```ts
// errors.ts
import { defineErrors, FieldIssues } from '@arbol-ai/nube';

export default defineErrors({
  REFERRAL_INCOMPLETE: {
    status: 422,
    dataSchema: { issues: FieldIssues },
  },
});
```

```ts
throw errors.REFERRAL_INCOMPLETE({
  issues: [{ path: '/patient/documentNumber', message: 'A document is required.', code: 'REQUIRED' }],
});
```

Say where and what was expected, never the value that was sent.

A correction with an empty `pointer` is about no field that Nube could name. `NOT_IN_ORGANIZATION` is one: the person or the group
that [`access.grant`](../guides/access.md#let-people-share) was to give a role is not of the caller's organization.

The rest of a `dataSchema` is the problem's `data`, over HTTP and in a tool alike, declared in the OpenAPI document and read by
`ClientError.data`:

```ts
SLOT_TAKEN: {
  status: 409,
  dataSchema: { next: t.Array(Timestamp, { maxItems: 5 }) },
},
```

What you declare is what goes out. Leave out what the caller must not see and log it: a field marked `secret: true` stops the build.

## Identity and access

A missing, expired or invalid access token gives `UNAUTHORIZED`, as does one signed by another
issuer or issued for another audience. A verified caller whose token lacks the required scopes
receives `FORBIDDEN`, as does a caller whose kind the operation's `actorKinds` does not admit, or who presents
what its `credentials` does not list. `NOT_FOUND` answers only a path no operation serves; a record that is
not the caller's answers the resource's own not-found error, such as `NOTE_NOT_FOUND`, exactly as a missing
one. When the issuer's metadata or signing keys cannot be read, the code is `UPSTREAM_UNAVAILABLE`.

## Usage limits

An operation whose `meter` declares `check` asks the meter's `check` before its handler runs, and answers
`USAGE_LIMIT_REACHED` when the organization's plan or balance does not cover the call; a handler answers it
with `throw errors.USAGE_LIMIT_REACHED()` after `usage.check()`. It is not retryable as it is: the caller upgrades the
plan or adds credit first. The OpenAPI document lists it only for operations that declare `meter`. See
[Metering](../guides/metering.md#check-the-balance-before-spending).

## Features

An operation that `requires` features answers `FEATURE_NOT_ENABLED` when the caller's organization has not
enabled one of them, before its input is read; its `features` member lists the missing slugs. A `resolve` that
fails answers `UPSTREAM_UNAVAILABLE`, or `UPSTREAM_TIMEOUT` after three seconds. The OpenAPI document lists
`FEATURE_NOT_ENABLED` only for operations that declare `requires`. [The failure](../guides/features.md#the-failure)
shows the problem and how a handler answers it.

## Recovery

Only retry a safe operation when the cause is transient. Respect a supplied `Retry-After`.
Check whether a write committed before repeating it. See [wire formats](wire-formats.md)
and [the database guide](../guides/database.md) for transport and transaction behavior.
