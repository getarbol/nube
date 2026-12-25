# Serve operations to agents

## Add an existing route to MCP

Add `mcp: 'get_note'` to the [note route](../../.agents/skills/nube/references/routes.md). That string is the exact name
agents call. It stays stable if the internal operation ID changes. The tool shares the
route's typed input, output, effect, authorization, failures and handler.

```ts
// Within defineHandler in routes/v1/notes/$noteId.get.ts
permissions: [Scope.NOTES_READ],
mcp: 'get_note',
```

For a new route run `vp exec nube gen route get '/v1/notes/$noteId' --tool get_note`.
Replace the generated example with the domain implementation. Use a short, unique
snake_case name of up to 64 characters, which every host takes. Omit `mcp` or use literal `false` for HTTP only. Other tools or server
Markdown can still enable the transport.

Use `mcp: { name: 'get_note', openWorld: false }` when the underlying operation stays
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
resources and prompts. Runtime skills belong under `mcp/skills/`. Keep local coding
instructions and project diagnostics out of that directory.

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
| `t.BigInt()`, `t.Undefined()`, `t.Void()` and other types JSON lacks        | MCP requires a valid JSON Schema, and Anthropic checks it     | A string or integer the handler converts; `t.Optional(…)` for a field that can be absent   |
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
  mcp: 'list_notes',
  input: ListQuery(NoteId, { q: t.Optional(t.String({ maxLength: 80, description: 'Text to find.' })) }),
  output: List(Note),
  handler: ({ auth, db, input }) => listNotes(db, auth.organizationId, input),
});
```

The agent reads `hasMore` and asks for the next page with the last item's id as `startingAfter`, as a
client does. Each item carries `object`, so the agent tells a note from an invoice without knowing which
tool answered. The result is `structuredContent`, checked against `outputSchema`, and the same JSON as
text for clients that read only text. A failure is a tool error (`isError: true`) whose text is
its `code`, `message`, `retryable` and `data` as JSON, such as the `issues` to correct of an `INVALID_INPUT`. An agent reads the
data [HTTP answers only with `publicData`](../reference/standard-errors.md#input-corrections), so `.build()` refuses a tool that
may answer data marked `secret: true`.

`.build()` checks the output of every tool and refuses what an agent or its client cannot use:

```text
Operation "listNotes": agents cannot use the output of its MCP tool "list_notes" as declared.
  output.notes: a list with no bound, which can outgrow what a host passes to its model (Claude Code keeps 25,000 tokens of a tool result) and be cut off where the agent cannot tell. Write output: List(Item) with input: ListQuery(ItemId), or t.Array(item, { maxItems }) when the domain bounds it.
Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.
```

| In the output                                                        | Why                                                               | Write instead                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------ |
| An array at the root with no `maxItems`                              | The result can outgrow the host's budget and be cut off           | `List(Item)` with `ListQuery(ItemId)`, or `t.Array(item, { maxItems })`  |
| A `List` whose input has no `limit` and `startingAfter`              | The agent cannot ask for the next page                            | `input: ListQuery(ItemId, { …filters })`                                 |
| `t.BigInt()`, `t.Undefined()`, `t.Void()` and other types JSON lacks | MCP requires a valid JSON Schema; a client that compiles it fails | An RFC 3339 string for a time, base64 text for bytes, a string or number |
| A `$ref` to a schema outside the listing                             | MCP forbids a client to fetch it                                  | The schema itself, or a `t.Cyclic` definition                            |

An array below the root, such as a note's `tags`, is part of one item and is not refused; bound it with
`maxItems` when it can grow. An output is always a strict object, which MCP requires of `outputSchema`.

## Connect an OAuth client

Configure the [issuer](authentication-and-scopes.md#configure-the-issuer) in Vite and register `<origin>/mcp`
as an audience at your identity provider, for production and for each Preview URL whose MCP clients sign in.
The Worker holds no client secret: it verifies each token against the issuer's published keys, and a caller
sees only the tools its scopes, actor kind and credential admit. A missing or refused token receives a Bearer challenge
that names `/.well-known/oauth-protected-resource`, where the client finds the authorization server and the
scopes of the public operations ([OAuth discovery](authentication-and-scopes.md#oauth-discovery)).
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

## Answer a task

An operation that declares `task: true`, or `task: { ttlMs }`, answers a task when its work outlasts a short wait.
The `NUBE_TASKS` Durable Object keeps them, and without it every call answers once its work is done. Export its class
and bind it in `nube.config.ts`, with `bindings` and `exports` of `cf/config`:

```ts
exports: { NubeTasks: exports.durableObject({ storage: 'sqlite' }) },
env: { NUBE_TASKS: bindings.durableObject({ worker: NAME, exportName: 'NubeTasks' }) },
```

A deployment that already keeps tasks of Maximus [upgrades its store](durable-objects.md#upgrade-a-task-store) first.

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
// In a route of the person who connects the server:
const { authorizationUrl } = await oauth.authorize({
  connection,
  serverUrl,
  initiator: principal.actorId,
});
// In the route that receives the redirect's query, called with that same person's token:
await oauth.complete(callback, principal.actorId);
// Before each request to that server:
const token = await oauth.accessToken(connection, serverUrl);
```

`initiator` ties the callback to whoever started it. Without it, a link someone else prepared would connect their
account to your user's organization. Have the web app's callback page send its query to an API route, so the token
names the person. When the authorization server redirects to a route of the Worker instead, no token arrives with the redirect:
[a cookie ties it to the browser](#tie-a-redirect-to-the-browser-that-started-it).

`fetch` must refuse private addresses, since the server's own metadata names the URLs. `storage` holds tokens, client
secrets and code verifiers: scope it by tenant and [encrypt it](encryption.md). `takePending` reads and deletes in one step, and
`exclusive` runs one refresh of a connection at a time across isolates. `McpOAuthError` carries a `code`:
`AUTHORIZATION_REQUIRED` means a person must connect again, and `SERVER_UNAVAILABLE` that the grant still stands.

### Tie a redirect to the browser that started it

Two routes outside a version share a random value, which one browser alone holds:

```ts
// routes/connect.get.ts
const connect: HttpRoute<Env> = async (request, env) => {
  const { connection, serverUrl } = await connectionOf(request, env);
  const initiator = crypto.randomUUID();
  const { authorizationUrl } = await oauth(env).authorize({ connection, serverUrl, initiator });
  const cookie = `__Host-Http-connecting=${initiator}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600`;
  return new Response(null, { status: 302, headers: { location: authorizationUrl, 'set-cookie': cookie } });
};

export default connect;
```

```ts
// routes/callback.get.ts
const callback: HttpRoute<Env> = async (request, env) => {
  const held = /(?:^|;\s*)__Host-Http-connecting=([^;]+)/.exec(request.headers.get('cookie') ?? '');
  await oauth(env).complete(new URL(request.url).searchParams, held?.[1] ?? '');
  const cookie = '__Host-Http-connecting=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';
  return new Response(null, { status: 302, headers: { location: '/connected', 'set-cookie': cookie } });
};

export default callback;
```

`connectionOf` is yours: a browser opens the first route without a token, so it reads the connection from something it can check,
such as a link your API signed. `complete` throws when the browser holds another value or none. Safari keeps no `Secure` cookie on
`http://localhost`: try it there in Chrome or Firefox.

- **A cookie is the answer** for this: a browser arrives by a redirect, with no code of yours running and no token, and the
  Worker must know that it is the one that left.
- **It is not for who is signed in.** The API reads the bearer token alone and no cookie, so a page of another site cannot make a
  browser call it in somebody's name. The session is your identity provider's.
- **Nor for anything else here.** A preference goes in the browser's storage, a file opens with
  [a signed link](files.md#link-to-a-private-file), and the return from a payment or a sign-in is a page of the app, which calls the
  API with its token.

## Projecting service names

Pass a service name or its ordered namespace segments to `mcpToolName` from
`@arbol-ai/nube/names`. For example, `['integrations', 'acme']` with
`{ resource: 'affiliations', verb: 'lookup' }` produces `integrations_acme_affiliations_lookup`.
The complete tool name can contain up to 64 characters, the limit the OpenAI API, Gemini and the
Claude connector directory share. A host can add its own prefix. Never truncate names or silently
merge tools.
