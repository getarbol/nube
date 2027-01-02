# Nube

Build a typed HTTP API, MCP tools and a single-page app on one Cloudflare Worker.
Declare each operation once: its input, output, permissions and errors.
Nube is Spanish for "cloud".

```sh
bun create nube acme
cd acme
bun install
bun run dev
```

Once the server is ready, run the MCP Inspector command it prints in a second terminal. In the Inspector, connect with the
`DEVELOPMENT_TOKEN` in `apps/acme/.dev.vars` as a Bearer token. Choose **Tools**, list the tools and call
`list_greetings` with `{"limit":2}`. [Read the same two greetings over HTTP](docs/getting-started.md#make-the-first-call).

That is a workspace with one app in `apps/acme`; `bun create nube apps/laboratory` adds another, and
[every app shares the tools](docs/guides/monorepo.md). [Configure the starter](docs/getting-started.md),
[read the examples](examples/README.md) or [contribute to the framework](CONTRIBUTING.md).

One package holds everything. [Its entries](docs/reference/exports.md#entries) cover API keys, JWT policies, CORS,
MCP, signed webhooks and more, and a Worker bundles only what it imports.

## One file, three surfaces

A file under `routes/` is an HTTP endpoint and a typed call in the browser client; with
`openapi: true` it is published in the OpenAPI 3.1 document, and with `mcp` it is a tool of the
Worker's MCP server. Both are opt-in. `routes/v1/notes/$noteId.get.ts`:

```ts
import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { getNote } from '#lib/notes/notes';
import { Note, NoteId } from '#lib/notes/schemas';

export default defineHandler({
  description: 'Read one note of the organization.',
  permissions: [Scope.NOTES_READ],
  openapi: true,
  mcp: true,
  input: { noteId: NoteId.schema },
  output: Note,
  errors: ['NOTE_NOT_FOUND'],
  handler: ({ input, ...context }) => getNote(context, input.noteId),
});
```

`nube gen route get '/v1/notes/$noteId' --mcp` writes it, with the schemas and the function it calls in
[a folder of `lib/` for the resource](.agents/skills/nube/references/project.md#divide-by-resource).

`Scope` names the project's scopes once, in `auth.ts`:
`defineScopes('notebook', { notes: ['read', 'write'] })` makes `Scope.NOTES_READ` the scope
`notebook:notes:read`, and `permissions` accept only the scopes it names. The framework checks the token and its scopes, decodes the input, runs the handler and checks the
output, once, for HTTP and MCP alike. `NOTE_NOT_FOUND`, which `getNote` throws, is declared in the project's
`errors.ts`: a route that does not list it does not compile. Every failure is answered as problem details (`application/problem+json`). Lists
follow Stripe's contract: `limit`, `startingAfter` and `endingBefore` in, `{ object: 'list', data, hasMore }` out.

## One file, one piece of Cloudflare

Add a cron, a queue, a Workflow or a Durable Object by adding its file. The file is the declaration: Nube gives the
Worker its trigger, its export and a typed binding.

```sh
vp exec nube gen cron nightly-report '0 7 * * *'   # crons/nightly-report.ts
vp exec nube gen workflow process-lab-request      # workflows/process-lab-request.ts, started with env.PROCESS_LAB_REQUEST
vp exec nube gen queue reminders                   # queues/reminders.ts, sent to with env.REMINDERS
```

[`examples/clinic`](examples/README.md) has one of each, working together.

## See everything that runs

`vp dev` prints a line for each request, tool call, cron, batch and Workflow step, with its time and its result, and
shows the address of Cloudflare's Local Explorer, with the trace of each one. In production the same names are in
Workers Logs and Traces, and an error opens an issue in Workers Issues with its class, its stack and no private data.
Nothing to install or configure. See [Observability](docs/guides/observability.md).

## One configuration

`nube.config.ts` configures the application, the Worker and the tools:

```ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://notebook.example.com',
  compatibilityDate: '2026-12-21',
  tokens: { issuer: 'https://auth.example.com' },
  env: { NOTES: bindings.kv() },
});
```

The development server and build follow it: `vite.config.ts` is one line that
re-exports it, because Vite+ looks for that name. [Every option](docs/reference/configuration.md).

## What it is made of

- **Cloudflare, natively.** One Worker, built by Cloudflare's Vite plugin. A web app's build is served by
  [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) without running the
  Worker; bindings are declared in `nube.config.ts` and their `Env` is inferred.
- **Standard OAuth 2.0, any issuer.** Set `tokens: { issuer }` and the Worker verifies JWT access tokens
  against the keys that issuer publishes, and publishes its own protected-resource metadata (RFC 9728).
  No identity provider is bundled. [WorkOS, Auth0 and Clerk](docs/guides/identity-providers.md) have an entry each, for one line of
  `auth.ts`. Nube tells a JWT from an API key itself: an API key or an opaque token goes to an `apiKey` function there.
- **Access per resource.** A route states `access: { action: 'edit', resource: 'project', id: 'projectId' }` and
  `policy.ts` says who decides: WorkOS FGA, Auth0 FGA or your own code. HTTP and MCP ask the same question before the
  handler runs, and a handler shares: `access.grant('project', id, { user, role })`. See [Decide access to one
  resource](docs/guides/access.md).
- **Features per organization.** `features.ts` names what an organization can have turned on (a plan
  entitlement, a flag, a connected integration) and where the answer comes from; a route declares
  `requires: Feature.CALENDAR_SYNC` and an organization without it answers `FEATURE_NOT_ENABLED`, over HTTP
  and MCP alike. See [Turn features on per organization](docs/guides/features.md).
- **A plain single-page app.** React and TanStack Router, whose pages are the files of `app/routes/`, with a
  typed client generated from the API's routes. Nube runs both Vite plugins, so a project configures
  neither. Nube does no server-side rendering: the browser renders every page, from the same API agents call.
- **Open standards first.** MCP, OpenAPI 3.1, OAuth 2.0 and Standard Webhooks, with TypeBox schemas and
  Web `fetch` routing. No server framework sits underneath.
- **Small.** The Worker carries no identity SDK and loads the MCP SDK when a request first reaches MCP.

## Requirements

[Bun](https://bun.sh) 1.4+, with Node.js 26.12+ beside it, which Vite+ and Cloudflare's local
runtime run on. pnpm and npm work too. A project uses TypeScript 7.1
and [Vite+](https://viteplus.dev) (`vp`). Deploying needs a Cloudflare account; building and running
locally does not.

## Skills

The [Nube skill](.agents/skills/nube/SKILL.md) follows the installed framework version and holds these guides, so a coding
agent reads the pages of the release the project runs. The starter's [`AGENTS.md`](packages/nube/templates/project/AGENTS.md.template)
points there.
If lifecycle scripts were blocked, run `vp exec nube skills`. To read the skill without the package,
install it alone with `npx skills add getarbol/nube --skill nube`; it then follows `main`, not your release.
[Coding agents](docs/guides/coding-agents.md) explains `AGENTS.md`, `.agents/skills` and where each rule belongs.

| Task           | Nube references                                                                                                                                                                                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Set up         | [Installation](.agents/skills/nube/references/activation.md) · [Local development](.agents/skills/nube/references/local.md) · [Project structure](.agents/skills/nube/references/project.md)                                                                               |
| Write code     | [API conventions](.agents/skills/nube/references/conventions.md) · [Naming and performance](.agents/skills/nube/references/code.md) · [Database examples](.agents/skills/nube/references/decisions.md) · [Routes and middleware](.agents/skills/nube/references/routes.md) |
| Control access | [Permissions](.agents/skills/nube/references/identity.md) · [Integrations and OAuth](.agents/skills/nube/references/integrations.md) · [Security](.agents/skills/nube/references/security.md)                                                                              |
| Build features | [MCP and AI](.agents/skills/nube/references/agents.md) · [React web apps](.agents/skills/nube/references/web.md) · [Errors and telemetry](.agents/skills/nube/references/operations.md)                                                                                    |
| Run Workers    | [Durable Objects](.agents/skills/nube/references/state.md) · [Queues and workflows](.agents/skills/nube/references/automation.md) · [Previews and releases](.agents/skills/nube/references/delivery.md)                                                                    |
| Check changes  | [Vite Plus](.agents/skills/nube/references/toolchain.md) · [Testing](.agents/skills/nube/references/testing.md) · [Codex and Claude Code hooks](.agents/skills/nube/references/agent-hooks.md)                                                                             |

Run `bun lint` while editing and `vp exec nube check --json` to inspect
MCP tools and grants. Agent command hooks that run lint are optional.

[Framework guides](docs/README.md) · [Security reports](SECURITY.md) · [Releases](CHANGELOG.md) · [MIT](LICENSE)
