# Route contract

Use `defineHandler({ ...contract, handler })`. A route's method and path come from its file.

| Field                            | Meaning                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `description`                    | Required sentence describing the action                                                                                                                                                             |
| `input`, `output`                | The fields, `{ noteId: NoteId.schema }`, or a TypeBox object                                                                                                                                        |
| `permissions`                    | Scopes the token must grant, or `false` for any authenticated caller                                                                                                                                |
| `scopeMatch`                     | `'any'` when one of several scopes is enough; every scope is required by default                                                                                                                    |
| `conditionalScopes`              | Scopes the handler checks itself for particular resources or fields. Those of an [`Expand`](../guides/schemas-and-validation.md#related-objects) need no mention: execution checks them             |
| `requires`                       | Features the organization must have enabled, such as `Feature.CALENDAR_SYNC`, or a list, every one required                                                                                         |
| `access`                         | The [access to one resource](../guides/access.md) the caller must have: `{ action: 'edit', resource: 'project', id: 'projectId' }`                                                                  |
| `actorKinds`                     | The principal kinds admitted; every kind when omitted                                                                                                                                               |
| `credentials`                    | [What a caller may present](../guides/authentication-and-scopes.md#choose-what-a-caller-may-present); any when omitted                                                                              |
| `errors`                         | The codes of `errors.ts` the route may answer, combined with its folders'                                                                                                                           |
| `effect`                         | `read`, `write` or `delete`, inferred from the method by default                                                                                                                                    |
| `mcp`                            | The tool's name, such as `'get_note'`, or `{ name, idempotent, openWorld, unless }`                                                                                                                 |
| `openapi`                        | `true` publishes the route in the OpenAPI document and `llms.txt`; off by default                                                                                                                   |
| `maxBodyBytes`, `maxOutputBytes` | The route's own request body and output limits, in bytes                                                                                                                                            |
| `undescribedFields`              | `true` when its fields keep no description on purpose; `nube check` refuses such a field otherwise                                                                                                  |
| `operationId`, `group`, `title`  | Override the derived name, group or title (the first sentence of `description`). With [`resourceNames`](../guides/api-first.md#name-operations-by-resource), OpenAPI publishes the name by resource |
| `http`                           | `body: 'bytes'` for [a file it takes](../guides/files.md#take-a-file), the `headers` that fill its fields, and `successStatus`                                                                      |
| `events`                         | The schema of one [event](#send-events-while-it-works) the route may send while it works, or its fields                                                                                             |
| `task`                           | Answer a [task](../guides/mcp.md#answer-a-task) when the work outlasts the call                                                                                                                     |
| `invalidates`                    | Additional generated resource groups refreshed by a successful mutation                                                                                                                             |
| `meter`                          | The usage one billable call is: a feature's name, or `{ feature, value, when, properties, check }`                                                                                                  |

A field that holds something it does not take stops `vp dev`, `vp build` and `nube check`. The sentence names the file, the
operation, each field and what to write:

```text
routes/v1/notes/index.get.ts: Operation "listNotes": openapi takes true, to publish the route, or false.
```

A tool's contract, in `mcp/tools/`, takes the same fields without `http`, `mcp`, `openapi`, `operationId` and `events`. It
states its `effect`, and `idempotent`, `openWorld` and `unless` beside it.

The handler receives a single object containing validated `input`, `principal`, `auth`,
`claims`, `authority`, `env`, `features`, `access`, `errors` and the project's context. A declared byte upload adds `body`,
a metered route `usage`, and a route with `events` the [`events`](#send-events-while-it-works) it sends them with.
Return the public resource, or throw one of its errors: `throw errors.NOTE_NOT_FOUND()`. A route without an output schema answers `{}`.

A route with `requires` answers `FEATURE_NOT_ENABLED` to an organization that has not enabled one of its
features, before its handler runs, and its MCP tool is not listed to that organization. `features.has(feature)`
asks the same question inside a handler. See [Turn features on per organization](../guides/features.md).

Without `permissions`, an operation requires the scope its path names,
`<namespace>:<resource>:read` or `:write`. See
[authentication and scopes](../guides/authentication-and-scopes.md#declare-required-scopes).

The input of an operation with `mcp` keeps to
[what every host reads](../guides/mcp.md#write-an-input-every-host-reads): `.build()` refuses
`t.Any()`, `t.Unknown()`, tuples and the other shapes listed there, and names the field.

## Send events while it works

A route whose answer takes a while can say how it goes. Its contract declares what one event is, and its handler sends each
with `events?.send(event)`:

```ts
export default defineHandler({
  description: 'Summarize the notes of an organization.',
  output: { summary: t.String({ description: 'The summary.' }) },
  events: {
    step: t.Union([t.Literal('read'), t.Literal('write')], {
      description: 'What the summary is waiting for.',
    }),
  },
  handler: async ({ events, env }) => {
    events?.send({ step: 'read' });
    const notes = await readNotes(env);
    events?.send({ step: 'write' });
    return { summary: await summarize(notes) };
  },
});
```

`events` is undefined for a caller that asked for the answer alone, so it takes the `?.`. One that sends
`Accept: text/event-stream` reads each event as a message, and the answer as the last one, named `result` or `error`. An event that
is not what the contract declares stops the type check, and fails the call where the compiler could not see it.
