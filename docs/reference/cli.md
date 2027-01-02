# Command line

Use the project's installed CLI, for example `vp exec nube prepare`. Unless a path is
specified, commands work in the current directory. Pass `--json` for machine-readable output: a refusal is then
`{ "error": "…" }`, with exit code 1.

| Command                                            | Result                                                                                                                                |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `bun create nube acme`                             | Create a workspace with its first app in `apps/acme`, asking what it serves; `--yes` takes the defaults                               |
| `bun create nube apps/laboratory`                  | Inside a workspace, add an app to it                                                                                                  |
| `bun create nube acme --no-monorepo`               | Create one project on its own; `--no-web` and `--no-mcp` leave those out                                                              |
| `bun create nube acme-insurer --payer`             | Create an integration with a payer, with what is left to write marked; `--authorizations` adds what it authorized                     |
| `nube init <dir> [--package-manager pnpm]`         | The same with the installed version, for `bun` unless you say `pnpm` or `npm`                                                         |
| `nube gen route get '/v1/notes/$noteId'`           | Write a route and the function it calls, in `lib/notes/`; `--mcp` makes it an MCP tool too, and `--tool read_note` one with that name |
| `nube gen tool find-notes`                         | Write a tool only agents call                                                                                                         |
| `nube gen cron nightly-report '0 7 * * *'`         | Write a cron, on its schedule in UTC                                                                                                  |
| `nube gen queue reminders`                         | Write a queue's consumer, sent to with `env.REMINDERS`                                                                                |
| `nube gen workflow process-lab-request`            | Write a Workflow, started with `env.PROCESS_LAB_REQUEST`                                                                              |
| `nube gen durable-object health-records`           | Write a Durable Object, reached with `env.HEALTH_RECORDS`                                                                             |
| `nube gen email help@example.com`                  | Write what mail to an address does                                                                                                    |
| `nube dev [app]`                                   | Start the only workspace app, choose one in a terminal, or name its folder explicitly                                                 |
| `nube skills`                                      | Link the installed skill into `.agents/skills` and `.claude/skills`                                                                   |
| `nube prepare [--mode <environment>]`              | Generate types, manifests, routes, client and documentation                                                                           |
| `nube check [--mode <environment>]`                | Validate the contract and descriptions; `bun lint` checks the source                                                                  |
| `nube check --json`                                | `{ operations, permissions, routes, tools }`: counts, then each route and MCP tool with its file                                      |
| `nube openapi [--mode <environment>] [--out file]` | Write the OpenAPI document of the routes with `openapi: true`                                                                         |
| `nube openapi --check`                             | Validate the document and refuse a stale file                                                                                         |
| `nube roles`                                       | Say what each role of `auth.ts` may call, what no role may and which scopes nothing asks for                                          |
| `nube roles --workos`                              | Say what a WorkOS environment lacks of those scopes and roles, and fail if it lacks any; it only reads                                |
| `nube roles --workos --push`                       | Create there what it lacks                                                                                                            |
| `nube crons`                                       | Say which crons of the deployed Worker differ from those of its build, and fail if any; it only reads                                 |
| `nube crons --push`                                | Leave it with [the crons of its build](../guides/background-work.md#remove-the-last-cron)                                             |
| `nube --help`                                      | Print the usage                                                                                                                       |

Every `nube gen` takes `--root <dir>`, never overwrites a file, writes one that builds as it is and says how to use it. A
route on a collection or on one of its members follows the
[API conventions](../../.agents/skills/nube/references/conventions.md): a page of a list, a 201, a delete, or an action
that answers the resource. The first one writes [the resource's folder](../../.agents/skills/nube/references/project.md#divide-by-resource): `lib/notes/schemas.ts`,
with its id and schemas, and `lib/notes/notes.ts`, with a function for the operation, which throws until you write it, so nothing reads as done. Each later route adds what it needs at the end of
those two, and nothing that is there changes. A resource that is one file, `lib/notes.ts`, stays one. Add a field to the schema, and the type check names each function that does not answer it yet.

`permissions` in `check --json` is the number of scopes the operations require. A refusal is one sentence that starts
with the file it is about, `routes/v1/notes/$noteId.get.ts: describe input.noteId.`; set `NUBE_DEBUG=1` to print its
stack. `nube openapi` fails when no route says
`openapi: true`, as the Worker then serves no document.

From a workspace root, `nube check --json` reports `code: "APP_REQUIRED"`, the actual app paths, and
`commands` as argument arrays preserving the requested mode and JSON format. With one app, `file` points
to its configuration. Run one of those commands with the project's installed CLI.

## Review source while editing

Source checks are lint rules: `bun lint` runs Bun's own rules and the Nube plugin, whose `nube/*` rules
[Lint and format](../guides/lint-and-format.md#the-guardrails) lists. The contract checks run where the
application is loaded: every build refuses an operation without a description, a schema that is none and a
[field that holds something it does not take](operations.md), and `nube check` also refuses an undescribed
public field unless its operation states `undescribedFields: true`. The [agent hooks](../../.agents/skills/nube/references/agent-hooks.md)
run `bun lint` from Codex and Claude Code. `vp hooks status` reports the separate Vite Plus Git hooks.

## Inspect the generated contract

With `nube check --json`, `routes` lists each route's `operationId`, `file`, `method`, `path`, `effect` and
`permissions`, the scopes it requires, and the `tool` it is published as. `tools` lists each MCP tool the same way, by
its `name`. Several scopes include `scopeMatch`. This inventory includes
standalone tools and route declarations. It describes the local contract before caller-specific
filtering and resource policy. `nube check` reads only the project: it contacts no identity
provider and needs no credential.

Use `vp dev` for development. `vp build` defaults to production. A named build mode such as
`preview` or `staging` must exist in `environments`. The build and CLI reject unknown names.
`vp build --mode preview` builds a [Worker Preview](../../.agents/skills/nube/references/delivery.md#previews), which
`cf deploy` refuses to put in production. With `CLOUDFLARE_PREVIEW_BUILD=true` in the environment, that is the default of `vp build`,
`nube check` and `nube prepare`, and `vp build` refuses a project that declares no `environments.preview`.
`nube prepare --mode preview` reports `preview` in both text and JSON and selects `.prod` files.
`nube openapi` copies the generated contract, which uses the configured origin. A live Preview
serves its document with the request origin.
See [deployment](../../.agents/skills/nube/references/delivery.md).
