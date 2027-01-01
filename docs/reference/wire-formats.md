# Wire formats

Requests carry `Authorization: Bearer <access token>`. Path parameters are percent-encoded
one segment at a time. GET uses query fields: a list is `tags=a,b` or `tags[]=a&tags[]=b`, and a range `createdAt[gte]=2026-01-01`. A write uses
`application/json` unless its operation declares a byte body, whose other fields travel in the query
or in the headers it names. A field sent in another place than its own answers `INVALID_INPUT`. The
request ID is in `X-Request-Id`.

## HTTP success

The response is the declared resource. A list is
`{ "object": "list", "data": [...], "hasMore": true }`, paged with the `limit`, `startingAfter`
and `endingBefore` query fields. A search is `{ "object": "search_result", "url": "/api/v1/notes/search", "data": [...], "hasMore": true, "nextPage": "pag_…" }`, asked with
[`query`](../guides/database.md#search-with-searchrange-and-searchpage), `limit` and `page`, which takes the `nextPage` of the page before; `totalCount` is there when it was asked for. A search, and a list declared with
`List(Note, { url: true })`, say in `url` the path that answered them, without its query and never over MCP. A gateway that serves them under another path has to write its
own there. `expand[]=author` answers [the author in place of its id](../guides/schemas-and-validation.md#related-objects). A download has the declared media type. A caller that sends `Accept: text/event-stream` to an
operation that declares `events` reads [each one as it is sent](operations.md#send-events-while-it-works), and the resource as the
last. An operation that declares `task` answers
`Prefer: respond-async` with `202` and its [task](../guides/mcp.md#answer-a-task) when the work outlasts a short wait.

## HTTP failure

Every failure, from a missing token to an unexpected error, answers the same RFC 9457 shape with
`application/problem+json`. The status in the body matches the HTTP status.

```json
{
  "type": "urn:nube:problem:notebook:note-not-found",
  "status": 404,
  "code": "NOTE_NOT_FOUND",
  "retryable": false,
  "requestId": "0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a"
}
```

| Field       | For       | Meaning                                                                                                                          |
| ----------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `code`      | Everybody | What happened, stable across releases: branch on it. A screen [words it](standard-errors.md#show-them-to-people).                |
| `type`      | Clients   | A URI that names the failure: [its address](#the-address-of-a-problem).                                                          |
| `retryable` | Clients   | Whether repeating the same request may succeed. Respect `Retry-After` when present.                                              |
| `requestId` | Support   | The id `X-Request-Id` repeats, and the one the service's logs and traces carry.                                                  |
| `errors`    | Forms     | One entry per field to correct, of an `INVALID_INPUT` or an error of yours that [says so](standard-errors.md#input-corrections). |
| `data`      | Clients   | What the error's `dataSchema` declares.                                                                                          |
| `features`  | Clients   | `FEATURE_NOT_ENABLED` only: the slugs of the required features the organization has not enabled.                                 |

A JSON body is `application/json`. A request with no body and no `Content-Type` is the empty input
`{}`, whatever its method, so the schema names any required field.

Each `errors` entry has a JSON Pointer `pointer` and a `detail` that says what the field takes and never what was sent, optionally a rule
`code`.
The empty pointer means the whole input; `~1` stands for a slash and `~0` for a tilde.

[Standard errors](standard-errors.md) lists each standard code, its status, whether it is retryable
and what a caller does about it.

In the browser, `createClient` throws a `ClientError` with `code` (typed: the operation's own
failures and the standard ones), `status`, `retryable`, `requestId` and `issues` for a form.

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
`flows.authorizationCode.scopes` describes every scope, `apiKey` (an `apiKey` in `auth.ts`), or `bearer` when it has
neither. Each operation's `security` has one alternative for each, with the scopes it requires. A
single error code references a reusable response. Multiple codes for a status use `oneOf`. The schema of each error has an
example of its answer, and `examples` on an `output` are those of the operation.

`/api/llms.txt` links to `/api/operations/<operationId>.md`. The build writes the same
documents under `.nube/` with `permissions.md`, the scopes each operation requires and who may call it, and
`errors.json`. MCP uses Streamable HTTP at `/mcp`, and a failure is a
[tool error](../guides/mcp.md#answer-what-an-agent-can-use).

## Discovery

| Path                                        | Standard                          | Served                                         |
| ------------------------------------------- | --------------------------------- | ---------------------------------------------- |
| `/.well-known/oauth-protected-resource`     | RFC 9728                          | Unless `auth.ts` lists `resources`; `/mcp` too |
| `/.well-known/oauth-protected-resource/api` | RFC 9728                          | When Nube verifies the API's tokens            |
| `/mcp/server-card`                          | MCP Server Card (SEP-2127)        | With MCP; `discovery.serverCard: false` stops  |
| `/oauth/client.json`                        | OAuth Client ID Metadata Document | In a web app; `discovery.oauthClient: false`   |
| `/api/llms.txt`, `/api/operations/<id>.md`  | Markdown references for agents    | `discovery.llmsTxt: false` stops               |

Every one is public. The metadata, the Server Card and the client document are readable from any origin;
the Markdown references are not. The Server Card and the client document carry
`Cache-Control: public, max-age=3600` and an `ETag`.
