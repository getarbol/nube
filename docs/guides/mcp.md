# Serve operations to agents

## Add an existing route to MCP

Add `mcp: true` to the [note route](../../.agents/skills/nube/references/routes.md). The tool has the name of its operation,
in snake_case: `getNote` is `get_note`. It shares the route's typed input, output, effect, authorization, failures and handler.

```ts
// Within defineHandler in routes/v1/notes/$noteId.get.ts
permissions: [Scope.NOTES_READ],
mcp: true,
```

| The tool's name                                     | Write                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| The operation's, `get_note`                         | `mcp: true`                                                                                      |
| The operation's, when its path gives it no good one | `operationId: 'searchNotes'` and `mcp: true`: the OpenAPI document and the web client say it too |
| One of its own                                      | `mcp: 'read_note'`, a snake_case name of up to 64 characters, which every host takes             |

State the name of a tool that agents already call before you move its route or change its `operationId`: with `mcp: true` the
tool's name would change with them. The build refuses two tools of one name, and says which operations they are.

For a new route run `vp exec nube gen route get '/v1/notes/$noteId' --mcp`.
Replace the generated example with the domain implementation. Omit `mcp` or use literal `false` for HTTP only. Other tools or server
Markdown can still enable the transport.

Use `mcp: { openWorld: false }` when the underlying operation stays
inside the service. `idempotent` defaults to true for GET, PUT and DELETE. These hints
inform clients. Enforce consent, receipts and safe retries in the underlying operation.

## Give agents a standalone tool

Run `vp exec nube gen tool estimate-reading-time`. In a notes project whose namespace is
`notebook`, replace the example in `mcp/tools/estimate-reading-time.ts`.
Its filename gives the tool its name, `estimate_reading_time`, with no HTTP endpoint. Any name does, also the
[`search` and `fetch`](https://developers.openai.com/api/docs/mcp) that ChatGPT looks for in a server it researches with.

```ts
import { defineTool, t } from '@arbol-ai/nube';

import { Scope } from '#auth';

export default defineTool({
  description: 'Estimate reading time in whole minutes at 200 words per minute.',
  permissions: [Scope.NOTES_READ],
  effect: 'read',
  openWorld: false,
  input: { words: t.Integer({ minimum: 0, maximum: 100_000, description: 'Word count.' }) },
  output: { minutes: t.Integer({ minimum: 0, description: 'Estimated minutes, rounded up.' }) },
  handler({ input }) {
    const minutes = Math.ceil(input.words / 200);
    return { minutes };
  },
});
```

A tool states its `description` and its `effect`, `read`, `write` or `delete`, which a host reads before it runs one: without
either, the build stops. `nube check` also asks for the description of each field.

Run `vp exec nube check --json` and inspect `tools`. A declaration in that list
does not grant anyone access. When runtime checks are permitted, confirm `tools/list`
and `tools/call` with an authorized synthetic caller and one whose token lacks the scope.
A tool that declares `requires` is listed only to an organization that has enabled every one of
its features, and a call to it otherwise answers `FEATURE_NOT_ENABLED` as a tool error; see
[Turn features on per organization](features.md).

Keep concise agent instructions in `mcp/instructions.md`. Files under `mcp/guides/` become
resources and prompts. Runtime skills belong under `mcp/skills/`, or [in a bucket](#change-skills-without-a-deployment).
Keep local coding instructions and project diagnostics out of that directory.

## Change skills without a deployment

A skill under `mcp/skills/` changes with the Worker. To change skills on their own, name an R2 bucket that holds nothing
else:

```ts
// nube.config.ts
env: { SKILLS: bindings.r2({ name: 'notes-skills' }) },
mcp: { skillsBucket: 'SKILLS', skillTool: 'read_skill' },
```

Each skill is a folder with a `SKILL.md`, as the [Agent Skills format](https://agentskills.io/specification) says, beside the
files it names:

```text
find-notes/SKILL.md
find-notes/references/dates.md
```

Drop the folder on the bucket in Cloudflare's dashboard, or upload each file:

```sh
bunx cf r2 objects put find-notes/SKILL.md --bucket-name notes-skills --file find-notes/SKILL.md
```

With `--local --persist-to .cloudflare/state` it goes to the bucket of `vp dev`.

- **When it is seen.** Within a minute. A client may keep what it read for another one.
- **Beside `mcp/skills/`.** Both are served. A skill of the bucket takes the place of the one with its name in the code.
- **A skill with a mistake**, such as a `name` other than its folder's, is left out, and the log says which and why.
- **When R2 does not answer**, the skills read last still stand. The bucket is read when a client asks for skills, or lists the tools
  of a server with a `skillTool`, and for no other call.
- **Who may write.** Whoever writes to the bucket tells every agent of every organization what to do. A skill grants no tool and no
  scope, and holds no tenant's data.
- **At most** 500 files and 8 MiB in the bucket, with names of letters, digits, `.`, `_` and `-`.

`skillTool` also serves the skills through one read-only tool, for clients that import only tools. It answers the `SKILL.md`
alone, so write there what such a client needs.

## Write an input every host reads

A host sends each tool's input schema to its model provider with every request. A provider that
refuses one schema refuses the request, so one tool can take every tool of the server away, and
the provider's error often names the tool by its position in the request. `.build()` checks the
input of every tool, so `vp exec nube check`, the build, the local server and the tests name
the field and what to write instead:

```text
Operation "searchNotes": hosts refuse the input of its MCP tool "search_notes", and some then fail every tool of the server.
  input.filters, input.tags[]: no type (t.Any or t.Unknown), so a model cannot tell what to send: Gemini requires a type and OpenAI has refused a field without one. Write the shape it takes, such as t.Object({ … }) or t.Record(t.String(), t.String()), or t.String() holding JSON when the shape is open.
  input.range: a tuple, a list with a schema for each position, in a form JSON Schema 2020-12 dropped: the Anthropic and OpenAI APIs refuse it. Write an object with a named field for each position, or t.Array(item, { minItems, maxItems }).
Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.
The MCP guide lists what a tool input may hold under "Write an input every host reads".
```

`input.tags[]` is each item of the list `tags`, or each value of the record `tags`.

Where a rewrite keeps the meaning, the tool lists the form hosts read and nothing is refused.
Every call is still checked against the operation's exact input.

| You write                                                    | The tool lists                                                             |
| ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| A union of strict objects as the input                       | One object with every member's fields, required when every member requires |
| `t.Literal('email')`                                         | `{ "type": "string", "enum": ["email"] }`                                  |
| `t.Union([t.Literal('a'), t.Literal('b')])` or `t.Enum(...)` | `{ "type": "string", "enum": ["a", "b"] }`                                 |
| `t.Record(t.String(), t.String())`                           | An object whose `additionalProperties` says what each key holds            |
| A recursive input written with `t.Cyclic`                    | The definition at the root, and `$defs` for the references below it        |

`.build()` refuses what no rewrite keeps:

| In the input                                                                | Refused by                                                    | Write instead                                                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `t.Any()` or `t.Unknown()`, at any depth                                    | Gemini requires a type; OpenAI has refused a field without it | `t.Object({ … })`, `t.Record(t.String(), t.String())`, or `t.String()` holding JSON        |
| `t.Tuple([...])`                                                            | Anthropic and OpenAI                                          | An object with a named field for each position, or `t.Array(item, { minItems, maxItems })` |
| A root union with a member that is no object, or a root `t.Intersect`       | Anthropic refuses `anyOf`, `oneOf` and `allOf` at the root    | One strict object, or a union of strict objects                                            |
| A field name outside 1 to 64 letters, digits, `_`, `.` and `-`              | Anthropic                                                     | A name such as `given_name`, with the original in the description                          |
| An array that declares no `items`                                           | OpenAI and Gemini                                             | `t.Array(item)`                                                                            |
| A `$ref` to a schema outside the listing                                    | MCP forbids a host to fetch it                                | The schema itself, or a `t.Cyclic` definition                                              |
| A tool name over 64 characters, or with a character other than `A-Za-z0-9_` | OpenAI, Gemini and the Claude connector directory             | A shorter snake_case name                                                                  |

These list as written. They are valid JSON Schema, and no refusal by the Anthropic or OpenAI API
outside strict mode is known for them. A host with a narrower schema dialect, such as Gemini's
function declarations or a provider's strict mode, can ignore or refuse them:

- A field that is a union of different shapes (`anyOf`), a nullable field, a nested `t.Intersect`
  (`allOf`) and a reference to a `t.Cyclic` definition. Prefer one object with optional fields
  when a tool must work on every host.
- Bounds and formats: `minLength`, `maximum`, `format`, `pattern`. Each call is checked against
  them whether or not the host passed them on.

The rules cover the input, which is the schema a host passes to its model provider. They follow
the MCP specification, the Anthropic, OpenAI and Gemini API references and the errors hosts
report, as of December 2026. An operation whose input cannot change stays on HTTP: omit `mcp`, and
give agents their own tool in `mcp/tools/` (`vp exec nube gen tool <name>`) that calls the same
function with an input every host reads.

## Answer what an agent can use

A tool's result goes to the model whole, within a budget: Claude Code, for one, keeps 25,000 tokens of
a tool result. A list with no bound can grow past it and be cut off where the agent cannot tell what it
missed. MCP pages its own lists (`tools/list`, `resources/list`) with a cursor, but a tool's result is the
tool's to page. So a tool that answers a list answers one page of it, the same way the route does:

```ts
// routes/v1/notes/index.get.ts → GET /api/v1/notes and the tool list_notes
export default defineHandler({
  description: 'List the notes of the current organization, newest first.',
  permissions: [Scope.NOTES_READ],
  mcp: true,
  input: ListQuery(NoteId, { q: t.Optional(t.String({ maxLength: 80, description: 'Text to find.' })) }),
  output: List(Note),
  handler: ({ page, input, ...context }) => listNotes(context, page, input.q),
});
```

The agent reads `hasMore` and asks for the next page with the last item's id as `startingAfter`, or in a
[search](database.md#search-with-searchrange-and-searchpage) with `nextPage` as `page`, as a client does. Each item carries `object`, so the agent tells a note from a patient without knowing which
tool answered. The result is `structuredContent`, checked against `outputSchema`, and the same JSON as
text for clients that read only text. A failure is a tool error (`isError: true`) whose text is
its `code`, `message`, `retryable` and `data` as JSON, such as the `issues` to correct of an `INVALID_INPUT`. It is the
[same data](../reference/standard-errors.md#input-corrections) that HTTP answers. `.build()` refuses an output marked `secret: true`.

`.build()` checks the output of every tool and refuses what an agent or its client cannot use:

```text
Operation "listNotes": agents cannot use the output of its MCP tool "list_notes" as declared.
  output.notes: a list with no bound, which can outgrow what a host passes to its model (Claude Code keeps 25,000 tokens of a tool result) and be cut off where the agent cannot tell. Write output: List(Item) with input: ListQuery(ItemId), or t.Array(item, { maxItems }) when the domain bounds it.
Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.
```

| In the output                                           | Why                                                     | Write instead                                                           |
| ------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| An array at the root with no `maxItems`                 | The result can outgrow the host's budget and be cut off | `List(Item)` with `ListQuery(ItemId)`, or `t.Array(item, { maxItems })` |
| A `List` whose input has no `limit` and `startingAfter` | The agent cannot ask for the next page                  | `input: ListQuery(ItemId, { …filters })`                                |
| A `SearchResult` whose input has no `limit` and `page`  | The agent cannot ask for the next page                  | `input: SearchQuery({ …fields })`                                       |
| A `List` with a `nextPage`, and no `limit` and `page`   | The agent cannot ask for the next page                  | `limit` and `page` in the input                                         |
| A `$ref` to a schema outside the listing                | MCP forbids a client to fetch it                        | The schema itself, or a `t.Cyclic` definition                           |

An array below the root, such as a note's `tags`, is part of one item and is not refused; bound it with
`maxItems` when it can grow. An output is always a strict object, which MCP requires of `outputSchema`.

## Connect an OAuth client

Configure the [issuer](authentication-and-scopes.md#configure-the-issuer) in Vite and register `<origin>/mcp`
as an audience at your identity provider, for production and for each Preview URL whose MCP clients sign in. An agent with an API key
or a machine's token needs neither: it calls [a Preview](staging.md#call-it) as it calls production.
The Worker holds no client secret: it verifies each token against the issuer's published keys, and a caller
sees only the tools its scopes, actor kind and credential admit. A missing or refused token receives a Bearer challenge
that names `/.well-known/oauth-protected-resource`, where the client finds the authorization server and the
scopes of the tools ([OAuth discovery](authentication-and-scopes.md#oauth-discovery)).
[Let MCP clients connect](identity-providers.md#let-mcp-clients-connect) lists what the provider must support:
PKCE, the `/mcp` audience, client registration and consent.

A client finds the server before connecting through its Server Card (SEP-2127), served at
`/mcp/server-card` as `application/mcp-server-card+json`: the service's name, version, title,
description, icon and its one Streamable HTTP endpoint. It lists no tools, and a client reads them once
connected. It is public, cacheable for an hour and answers `304` to a current `If-None-Match`. Turn it
off with `discovery: { serverCard: false }`. The service's icon, a web app's `public/favicon.svg` by
default or `icon` in `nube.config.ts`, is also the MCP server's own `icons`.

The generated project enables the transport for authenticated callers. Each operation
enforces its own scopes. When composing a Worker directly, `mcp({ scope })` can require
a separate transport scope, `<namespace>:mcp:use` unless `scope: false` is set.

### Sign in through a server of your own

A client that only knows the address of a service needs a client id, and gets it by registering with the authorization
server. When the issuer registers nobody, put a server in front of it that gives each client you approve its id and sends
the person on to the issuer. Every service names it with one line:

```ts
// nube.config.ts
tokens: { issuer: 'https://auth.example.com' },
mcp: { authorizationServer: 'https://mcp.example.com' },
```

- The issuer still signs the token, and Nube verifies it as before: that server changes where a person signs in, never who enters.
- The token names this service, `<origin>/mcp`, so the issuer has to know that address too.
- The metadata of the HTTP API keeps naming the issuer.

## Answer a task

An operation that declares `task: true`, or `task: { ttlMs }`, answers a task when its work outlasts a short wait.
The `NUBE_TASKS` Durable Object keeps them, and without it every call answers once its work is done. Export its class
and bind it in `nube.config.ts`, with `bindings` and `exports` of `cf/config`:

```ts
exports: { NubeTasks: exports.durableObject({ storage: 'sqlite' }) },
env: { NUBE_TASKS: bindings.durableObject({ worker: NAME, exportName: 'NubeTasks' }) },
```

A client that declares the Tasks extension reads the task with `tasks/get`, or follows up to 32 of them with
`subscriptions/listen` and their `taskIds`. A task is read only by the organization and the actor that started it. The
[Tasks extension](https://tasks.extensions.modelcontextprotocol.io/specification/2026-07-28/tasks)
uses `notifications/tasks` for status updates.

Over HTTP, a client that sends `Prefer: respond-async` (RFC 7240) to such an operation is answered `202` with the
task when the work outlasts the wait, and reads it at the `Location` the answer names. Nube adds that route,
`getOperationTask`, and `cancelOperationTask`, and publishes both in OpenAPI beside a published operation that declares
`task`. Task ids are opaque and take up to 200 characters. Work an application already keeps as receipts of its own runs
inside the operation, which answers the receipt's state as its output.

## Connect to external MCP servers

`createMcpOAuth` from `@arbol-ai/nube/mcp/oauth` authorizes a service at somebody else's MCP server. Add
`@modelcontextprotocol/client` to the service's dependencies.

```ts
const oauth = createMcpOAuth({
  fetch: safeFetch,
  storage,
  redirectUrl,
  clientMetadata: { client_name: 'Notebook' },
});
// In an operation of the API, which a page of the app calls. The page then goes to `authorizationUrl`:
const { authorizationUrl } = await oauth.authorize({
  connection,
  serverUrl,
  initiator: principal.actorId,
});
// In another, which the page at `redirectUrl` calls with the query it was opened with:
await oauth.complete(callback, principal.actorId);
// Before each request to that server:
const token = await oauth.accessToken(connection, serverUrl);
```

`initiator` is who started it, and `complete` refuses anybody else. Take it from the verified token both times: so
`redirectUrl` is a page of the web app, such as `/connected`, and never a route of the Worker, which a redirect reaches without a
token. `/callback` is the page of the app's own sign-in.

`fetch` must refuse private addresses, since the server's own metadata names the URLs. `storage` holds tokens, client
secrets and code verifiers: scope it by tenant and [encrypt it](encryption.md). `takePending` reads and deletes in one step, and
`exclusive` runs one refresh of a connection at a time across isolates. `McpOAuthError` carries a `code`:
`AUTHORIZATION_REQUIRED` means a person must connect again, and `SERVER_UNAVAILABLE` that the grant still stands.
