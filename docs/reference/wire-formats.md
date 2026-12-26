# Wire formats

Requests carry `Authorization: Bearer <access token>`. Path parameters are percent-encoded
one segment at a time. GET uses query fields and comma-separated lists. A write uses
`application/json` unless its operation declares a byte body, whose other fields travel in the query
or in the headers it names. A field sent in another place than its own answers `INVALID_INPUT`. The
request ID is in `X-Request-Id`.

## HTTP success

The response is the declared resource. A list is
`{ "object": "list", "data": [...], "hasMore": true }`, paged with the `limit`, `startingAfter`
and `endingBefore` query fields. A download has the declared media type. A caller that sends `Accept: text/event-stream` to an
operation that declares `events` reads [each one as it is sent](operations.md#send-events-while-it-works), and the resource as the
last. An operation that declares `task` answers
`Prefer: respond-async` with `202` and its [task](../guides/mcp.md#answer-a-task) when the work outlasts a short wait.

## HTTP failure

Every failure, from a missing token to an unexpected error, answers the same RFC 9457 shape with
`application/problem+json` and `Content-Language: en`. The status in the body matches the HTTP
status.

```json
{
  "type": "urn:nube:problem:notebook:note-not-found",
  "title": "The note was not found.",
  "status": 404,
  "code": "NOTE_NOT_FOUND",
  "retryable": false,
  "requestId": "0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a"
}
```

| Field       | For           | Meaning                                                                                                                              |
| ----------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `code`      | The front end | Stable across releases: branch on it, and look up its translation in `#nube/errors`.                                                 |
| `title`     | People        | The catalog's fixed message, in English. It never contains input values.                                                             |
| `type`      | Clients       | A URI that names the failure whatever the language: [its address](#the-address-of-a-problem).                                        |
| `retryable` | Clients       | Whether repeating the same request may succeed. Respect `Retry-After` when present.                                                  |
| `requestId` | Support       | The id `X-Request-Id` repeats, and the one the service's logs and traces carry.                                                      |
| `detail`    | Developers    | What to do next, when the framework knows: send a token, the scope a token lacks, the methods a route allows. Never shown to people. |
| `errors`    | Forms         | One entry per field to correct, of an `INVALID_INPUT` or an error of yours that [says so](standard-errors.md#input-corrections).     |
| `data`      | Clients       | The data of an error that says `publicData: true`.                                                                                   |
| `features`  | Clients       | `FEATURE_NOT_ENABLED` only: the slugs of the required features the organization has not enabled.                                     |

A JSON body is `application/json`. A request with no body and no `Content-Type` is the empty input
`{}`, whatever its method, so the schema names any required field.

Each `errors` entry has a JSON Pointer `pointer` and a safe `detail`, optionally a rule `code`.
The empty pointer means the whole input; `~1` stands for a slash and `~0` for a tilde.

[Standard errors](standard-errors.md) lists each standard code, its status, whether it is retryable
and what a caller does about it.

In the browser, `createClient` throws a `ClientError` with `code` (typed: the operation's own
failures and the standard ones), `status`, `retryable`, `requestId`, `issues` for a form and
`detail` for the console.

### The address of a problem

RFC 9457 has a client tell failures apart by their `type`, and encourages one it can open. By default it is a URN: `urn:nube:problem:nube:`
and the code of a standard error in kebab case, or `urn:nube:problem:<namespace>:` and the code of an error of `errors.ts`.
`problemTypes` in `nube.config.ts` starts either with an address of your own, such as the page that documents your errors:

```ts
problemTypes: { project: 'https://docs.example.com/notebook/errors#' },
```

`NOTE_NOT_FOUND` then answers `https://docs.example.com/notebook/errors#note-not-found`. The OpenAPI document and the typed
client say the same. Choose it before the first client is installed: one generated from the document knows a failure by it.

## Contracts

`/api/openapi.json` and `/api/openapi.yaml` describe the routes that say `openapi: true`, and answer
`404` when none does. The OpenAPI
document declares the credentials the service admits: `oauth2` (`tokens.issuer`), whose
`flows.authorizationCode.scopes` describes every scope, `apiKey` (an `apiKey` in `verifier.ts`), or `bearer` when it has
neither. Each operation's `security` has one alternative for each, with the scopes it requires. A
single error code references a reusable response. Multiple codes for a status use `oneOf`.

`/api/llms.txt` links to `/api/operations/<operationId>.md`. The build writes the same
documents under `.nube/` with `permissions.md`, the scopes each operation requires and who may call it, and
`errors.json`. MCP uses Streamable HTTP at `/mcp`, and a failure is a
[tool error](../guides/mcp.md#answer-what-an-agent-can-use).

## Discovery

| Path                                        | Standard                          | Served                                             |
| ------------------------------------------- | --------------------------------- | -------------------------------------------------- |
| `/.well-known/oauth-protected-resource`     | RFC 9728                          | Unless `verifier.ts` lists `resources`; `/mcp` too |
| `/.well-known/oauth-protected-resource/api` | RFC 9728                          | When Nube verifies the API's tokens                |
| `/mcp/server-card`                          | MCP Server Card (SEP-2127)        | With MCP; `discovery.serverCard: false` stops      |
| `/oauth/client.json`                        | OAuth Client ID Metadata Document | In a web app; `discovery.oauthClient: false`       |
| `/api/llms.txt`, `/api/operations/<id>.md`  | Markdown references for agents    | `discovery.llmsTxt: false` stops                   |

Every one is public. The metadata, the Server Card and the client document are readable from any origin;
the Markdown references are not. The Server Card and the client document carry
`Cache-Control: public, max-age=3600` and an `ETag`.
