# Standard errors

Every error catalog holds these errors, and every operation may answer them without declaring them. This
page lists each one with its status, its retry semantics, its message and what a caller does about it, then
when it is answered and the data it carries. It is the one list of them; other pages link here. [Errors, recovery and telemetry](../../.agents/skills/nube/references/operations.md) explains how to declare your own.

| Name                  | Code                      | Status | Retryable | Message                                                                    | What a caller does                                                                                |
| --------------------- | ------------------------- | ------ | --------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `invalidInput`        | `INVALID_INPUT`           | 400    | No        | The request does not match the published schema.                           | Correct the fields in `errors`                                                                    |
| `unauthorized`        | `UNAUTHORIZED`            | 401    | No        | A valid access token is required.                                          | Send `Authorization: Bearer <token>`; a refused token's challenge carries `error="invalid_token"` |
| `usageLimitReached`   | `USAGE_LIMIT_REACHED`     | 402    | No        | The organization has no usage left for this operation.                     | Upgrade the plan or add credit, then retry                                                        |
| `forbidden`           | `FORBIDDEN`               | 403    | No        | The token does not authorize this operation.                               | Ask for the scope `WWW-Authenticate` names                                                        |
| `featureNotEnabled`   | `FEATURE_NOT_ENABLED`     | 403    | No        | The organization does not have this feature enabled.                       | An administrator enables the features `features` lists; retrying will not help                    |
| `notFound`            | `NOT_FOUND`               | 404    | No        | The requested resource does not exist.                                     | Check the path against the OpenAPI document                                                       |
| `methodNotAllowed`    | `HTTP_METHOD_NOT_ALLOWED` | 405    | No        | The HTTP method is not supported for this resource.                        | Use a method `Allow` lists                                                                        |
| `tooLarge`            | `REQUEST_TOO_LARGE`       | 413    | No        | The request exceeds the allowed size.                                      | Send a smaller body                                                                               |
| `unsupportedMedia`    | `UNSUPPORTED_MEDIA_TYPE`  | 415    | No        | The request content type is not supported.                                 | Send a type the operation lists                                                                   |
| `rateLimited`         | `RATE_LIMITED`            | 429    | Yes       | The request rate limit was exceeded. Try again later.                      | Wait `Retry-After` seconds: 60, or the application's `rateLimit.retryAfter`                       |
| `internal`            | `INTERNAL_ERROR`          | 500    | No        | The service could not complete the operation.                              | Report the `requestId`; the error's message is never sent                                         |
| `upstreamUnavailable` | `UPSTREAM_UNAVAILABLE`    | 503    | Yes       | The upstream service could not complete the request.                       | Retry later                                                                                       |
| `upstreamTimeout`     | `UPSTREAM_TIMEOUT`        | 504    | Yes       | The upstream service did not respond before its deadline.                  | Retry later                                                                                       |
| `outcomeUnknown`      | `OUTCOME_UNKNOWN`         | 502    | No        | The operation may have been applied; check its result before repeating it. | Read the resource before repeating                                                                |

The name is the error's factory in every catalog, `standardErrors.notFound.create()`, and `defineErrors` refuses
an error of your own with the same name or code. A handler throws any of them, `throw errors.FORBIDDEN()`,
whatever its contract lists in `errors`, except the five that routing, admission and reading a body answer
before a handler could: `NOT_FOUND`, `HTTP_METHOD_NOT_ALLOWED`, `UNAUTHORIZED`, `REQUEST_TOO_LARGE` and
`UNSUPPORTED_MEDIA_TYPE`. A handler's `errors` has no such code in its type, and one it answers anyway is
`INTERNAL_ERROR`; a byte body's `read()` throws the last two itself.

## Errors of your own

`errors.ts` names them with `defineErrors`, by a code in capitals such as `NOTE_LOCKED`. A field it does not know, or one that
holds something else, stops the build:

| Field        | Takes                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `status`     | The HTTP status of a failure, one of 4xx or 5xx that HTTP registers: `404`, `409`                    |
| `message`    | A sentence for people, or `{ en, … }` with the same one in each language; a call answers `en`        |
| `retryable`  | `true` when the same request may succeed later                                                       |
| `retryAfter` | The seconds a client waits before it tries again                                                     |
| `dataSchema` | The fields of its data, `{ minutes: t.Integer() }`, which `errors.NOTE_LOCKED({ minutes: 5 })` fills |
| `publicData` | `true` to answer that data over HTTP too                                                             |

## Show them to people

The API answers in English. For a screen, `messages` of `#nube/errors` holds what each error says by its code and its language: the
standard ones in English and Spanish, and yours in the languages you write.

```ts
import { messages } from '#nube/errors';

export const wordsOf = (code: keyof typeof messages, locale: 'en' | 'es') => messages[code][locale];
```

For another language keep a table of your own. It names every standard code, so one it leaves out does not compile:

```ts
import type { StandardCode } from '@arbol-ai/nube/standard-errors';

export const portuguese = {
  NOT_FOUND: 'O recurso solicitado não existe.',
  // …
} satisfies Record<StandardCode, string>;
```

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
  INVOICE_INCOMPLETE: {
    status: 422,
    message: 'The invoice is not complete.',
    dataSchema: { issues: FieldIssues },
  },
});
```

```ts
throw errors.INVOICE_INCOMPLETE({
  issues: [{ path: '/customer/taxId', message: 'A tax id is required.', code: 'REQUIRED' }],
});
```

Say where and what was expected, never the value that was sent.

A correction with an empty `pointer` is about no field that Nube could name. `NOT_IN_ORGANIZATION` is one: the person or the group
that [`access.grant`](../guides/access.md#let-people-share) was to give a role is not of the caller's organization.

HTTP answers no other data of an error, which an MCP tool does carry, unless the error says `publicData: true`. Its problem then
carries `data`, as
`dataSchema` declares it in the OpenAPI document, and `ClientError.data` reads it. Use it when the caller needs more than the code
to go on, such as the choices it can still take:

```ts
SLOT_TAKEN: {
  status: 409,
  message: 'Somebody took that time.',
  dataSchema: { next: t.Array(t.String({ format: 'date-time' }), { maxItems: 5 }) },
  publicData: true,
},
```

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
