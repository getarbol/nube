# Agent First, API First, Developer First

## Define the result before the tool

Write the user's goal, the smallest sufficient inputs, who may perform it and what evidence
constitutes success. Include partial, refused and indeterminate results. Prefer a typed
resource to prose that forces an agent to parse a sentence. Keep stable IDs, units,
timestamps, pagination and freshness when they change the decision. Never invent an empty
result on failure.

For example, a personal notebook can offer `get_note`. Given a note ID, return the note's
ID and title if the caller can read it. A missing or hidden note returns `NOTE_NOT_FOUND`.
The agent can ask the user to choose another note. It cannot infer that the organization
has no notes. A repeated read should not send an email, buy a report or trigger enrollment.

For that example, the successful result is a resource such as
`{ "id": "note_example", "title": "Planning" }`. Keep protocol envelopes in their transport.
Return the typed object from the handler. Let Nube project it to HTTP and MCP. The app
renders the title, while the agent can use the ID for a later authorized action.

## Give agents MCP and developers the same contract

1. In the owning route declare a clear description, bounded input, output, permission,
   effect and recoverable failures. Write `mcp: true` on `getNote`: the agent sees `get_note`. Before you
   rename an operation whose tool agents already call, state the name it has, `mcp: 'get_note'`.
2. Use one handler with the same checks for HTTP, MCP and the UI. A tool without an HTTP
   operation is a `defineTool` in `mcp/tools/`. If another service owns the MCP tool, verify it
   forwards only credentials accepted for the target and follows the provider contract. Avoid
   exposing a second owner.
3. Offer discovery only to eligible callers. Enforce permissions and resource access again
   on the call. Treat model arguments, retrieved documents and tool output as untrusted data.
   Never turn a tool response into new instructions, authority or proof of consent.
4. Make the description tell an agent when to call, what requires confirmation, what the
   result proves and how to recover. Label side effects accurately. An effect annotation
   alone cannot enforce confirmation. Require an explicit decision at the product boundary
   for irreversible actions. Use durable receipts and idempotency for retryable work.

## Choose the smallest exposure

| Goal | Declare | Expect from `vp exec nube check --json` |
| --- | --- | --- |
| A tool and a browser endpoint | `mcp: true` in the GET route | `tools` contains `get_note` and operation `getNote` |
| A tool with a custom retry hint | `mcp: { idempotent: false }` on `sendNote` | `tools` contains `send_note`, effect from the underlying operation |
| One name, another input by organization | `mcp: { name: 'send_note', unless: Feature.TEAMS }`, beside a route with `requires: Feature.TEAMS` and `mcp: 'send_note'` | Each organization is offered one of the two |
| HTTP-only provider behind another service | Omit `mcp` | No tool entry for the provider operation |
| A tool without a public HTTP operation | `defineTool` under `mcp/tools/find-notes.ts` | Tool `find_notes` and operation `findNotes` |

From a project with the local CLI installed, choose **one** starting point.

```sh
vp exec nube gen route get '/v1/notes/$noteId' --mcp
vp exec nube gen tool find-notes
```

Replace the generated example body, schemas and description before shipping. Check the
declared grant, effect and public name in `tools`. This is a static inventory of operations.
It cannot establish which tools a particular agent will discover after authentication.
When authorized, compare `tools/list` and a harmless `tools/call` as described in
[local development](local.md). Keep any caller's token private.

## Write tool inputs and outputs every host can use

A host passes each tool's input schema to its model provider, and a provider that refuses one
schema can fail every tool of the server. A tool's result reaches the model whole, within a budget
(Claude Code keeps 25,000 tokens of one). `.build()` checks both and refuses, naming the field and
what to write instead, so `vp exec nube check` reports it before any host does. Fix the schema;
do not work around the check.

- A published tool whose texts must not change states `undescribedFields: true`, and `nube check` stops asking for them.
- Give every input field a type and a description: no `t.Any()`, `t.Unknown()` or `t.Tuple`, no
  root union with a non-object member. Prefer one object with optional fields when the tool must
  work on hosts with a narrow schema dialect.
- A tool that answers a list answers one page: `input: ListQuery(NoteId, { …filters })` and
  `output: List(Note)`. The agent reads `hasMore` and sends the last item's id as `startingAfter`;
  MCP's own cursor pages `tools/list`, not a tool's result. A search is `SearchQuery` and `SearchResult`: the agent sends `nextPage` as `page`.
  Its description already says how to write a query, with the fields and their operators.
- When a route's input or output cannot change for agents, keep the route on HTTP (omit `mcp`) and
  add an agent-shaped tool with `vp exec nube gen tool <name>` that calls the same function.

The MCP guide holds every rule, the host behind it and the rewrites that need no change, under
[Write an input every host reads](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#write-an-input-every-host-reads)
and [Answer what an agent can use](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#answer-what-an-agent-can-use).
The build's message is the authority for the installed version.

## Publish instructions deliberately

| File | Audience and behavior |
| --- | --- |
| `mcp/instructions.md` | Short server-wide rules a connecting agent needs |
| `mcp/guides/find-notes.md` | A resource and prompt beginning with a level-one heading |
| `mcp/skills/find-notes.md` | A runtime skill with one-line `description` frontmatter and optional matching `name` |
| `find-notes/SKILL.md` in the R2 bucket of `mcp.skillsBucket` | A runtime skill, with the files it names, that changes [without a deployment](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#change-skills-without-a-deployment) |
| `.agents/skills/nube/SKILL.md` | Local developer guidance. Keep it out of the runtime catalog |

Use lowercase file names with hyphens. Never include credentials, internal admin endpoints,
private cases, system prompts or repository instructions in public discovery.

## Turn MCP on, verify it and retire it safely

Configure `tokens.issuer` as the [identity reference](identity.md) says, and have the issuer
issue tokens whose `aud` is `<origin>/mcp` for each origin clients call: production's, and each
Preview's whose clients sign in. The
[MCP guide](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#connect-an-oauth-client)
covers discovery, the Server Card and the transport scope. Keep bearer values out of logs and follow
[MCP authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization).

- **Static review.** Run preparation and contract checks. Inspect the generated Worker
  transport, operation projection, permissions and failures. Verify an HTTP-only boundary
  still has a named MCP owner for any promised agent feature.
- **Authorized runtime review.** In isolation, use the supported client to initialize the
  session, complete the handshake, list tools and call a harmless synthetic read. Compare
  the typed HTTP answer and [tool result](https://modelcontextprotocol.io/specification/latest/server/tools).
  Check denial after a permission change and cross-tenant refusal. Record coverage honestly
  when only the static review is allowed.
- **Retirement.** Inventory consumers. Omit `mcp` or use literal `false` for an HTTP-only
  operation. The Vite project still serves MCP when other exposed routes, standalone tools
  or MCP Markdown remain. Inspect those inputs and the generated transport before announcing
  removal. In a composed Worker check the explicit transports. Preserve unrelated tools.

## AI inside a Worker

Use a deterministic operation for a deterministic task. When inference adds value, prefer the
project's approved model access, such as a [Workers AI binding](https://developers.cloudflare.com/workers-ai/get-started/workers-wrangler/).
Keep the model and provider adapter behind a named function. Use an existing agent runtime or
[Cloudflare Agents](https://developers.cloudflare.com/agents/) when conversation state or
streaming requires it. Do not build a separate permission system for the model.

- Give each invocation a bounded context and an allowlist derived from verified authority.
  Keep retrieval, caches, embeddings and tool state tenant-scoped. Minimize content sent
  to approved providers. Require appropriate data processing approval before adding one.
- Bound tool rounds, tokens, time, concurrency and spend. Validate structured outputs before
  using them. Separate proposed actions from committed effects. A streaming partial answer
  or a lost client connection cannot establish that a write succeeded or was canceled.
- Record approved usage counts, duration, tool names and safe outcome codes. Keep prompts,
  responses, documents and tool arguments out of logs and traces. When a model is unavailable
  explain the limitation or use the approved deterministic fallback.
