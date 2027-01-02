# Start a Nube project

Use [Bun](https://bun.sh) 1.5 or later, with a Node.js version the generated package declares beside it. Choose a kebab-case name:
it is the Worker's and the scopes' name too.

```sh
bun create nube notebook
cd notebook
bun install
bun run verify
bun run dev
```

You get a workspace with one app, `apps/notebook`: an API, its MCP server and a React app. `bun create nube apps/laboratory`
adds another; see [Keep every app in one repository](guides/monorepo.md). In a terminal the creator asks what to
include, and `--yes` takes the defaults. `--no-monorepo` creates the project on its own, and the paths below are then at
its root.

From the workspace root, `bun run dev` starts the only app. With several it asks in the terminal;
`bun run dev laboratory` selects one by name in scripts too. Inside an app, `vp dev` starts that app. `pnpm create nube notebook`
and `npm create nube@latest notebook` create the project for theirs; install it with the one that created it.

`bun run dev` prints a line for everything that runs and the address of Cloudflare's Local Explorer, with the trace of each
request. Add a cron, a queue or a Workflow with [`nube gen`](reference/cli.md), or read
[an app that uses each piece](../examples/README.md).

The starter writes `AGENTS.md`, the instructions every coding agent reads, and a `CLAUDE.md`
that imports it, and links the coding skill before installation. See [coding agents](guides/coding-agents.md). For an existing project,
the package's `postinstall` links the installed guide for local agents when the package manager
runs it. See [install permissions, opt-out and manual recovery](../.agents/skills/nube/references/activation.md).

To see what an agent can call, inspect `routes/v1/greetings/index.get.ts`. Its
`mcp: true` makes it the tool `list_greetings`, with the name of its operation. Run `vp exec nube check --json`
to see its operation, effect and required scopes. Actual discovery depends on the
caller's credentials. To add your own, [build a feature API first](guides/api-first.md).

The starter's `prepare` command generates types and installs the Vite Plus dispatcher.
The tracked pre-commit hook runs `vp staged` on staged files. Inspect existing Git hooks
before installing in a shared checkout. If installation skipped lifecycle scripts, run
`vp run prepare` in the project. See the [local workflow](../.agents/skills/nube/references/local.md).

Use `bun lint` after editing a handler. The Nube lint rules check source locally without
loading the app. To get feedback inside Codex or Claude Code, review the
[agent hooks](../.agents/skills/nube/references/agent-hooks.md) and add their block to
the client's project settings. Each client controls trust.

The starter verifies its greeting contract with `bun test` during `bun run verify`.
Run `bun run test` to prepare the generated app and run its suite. The [testing guide](../.agents/skills/nube/references/testing.md)
includes a first contract test and explains what needs an isolated Worker.

The starter reads `GET /api/v1/greetings`, searches by `q`, and pages newest first: each next
page starts after the last greeting's id (`startingAfter`), while `hasMore` is true. Its search
field takes its length limit from the operation's input. Follow the scope name in `auth.ts` to
`routes/v1/greetings/index.get.ts` and `app/routes/greetings.tsx`; add the service's own errors
to `errors.ts`. `lib/greetings/` holds what every route about greetings shares, its schemas in `schemas.ts` and a function for each
operation in `greetings.ts`: `nube gen route post /v1/greetings` adds to both and writes the route that calls them. Say in `auth.ts` which roles the product starts with, and
[`nube roles`](guides/scopes.md#give-people-roles) says what each may call.

The app opens under `vp dev` with no identity provider. The creator, or the first `vp dev` of a clone, writes one random
development token: `.dev.vars` holds it as `DEVELOPMENT_TOKEN` for the Worker, and
`.env.development.local` as `VITE_DEVELOPMENT_TOKEN` for the app, which `app/auth.tsx` reads. Git ignores both files. The
token works only for a loopback host in development, with every scope the project declares.

For local API work, use the same token as a bearer token. Read `/api/llms.txt` to find the
operation page and `/api/openapi.json` for the contract of the routes that say `openapi: true`;
`.nube/operations/` has a page for every route.

Before deploying, set the public `origin` and the issuer of your access tokens in `nube.config.ts`:
any OAuth 2.0 or OpenID Connect authorization server that signs JWT access tokens.

```ts
// nube.config.ts
origin: 'https://notebook.example.com',
tokens: { issuer: 'https://auth.example.com' },
```

Grant the scope named in `auth.ts` in your identity provider, and say in `app/auth.tsx` how it signs people in: until then a
built app signs nobody in. See [authentication and scopes](guides/authentication-and-scopes.md) and
[web apps](guides/web-apps.md#sign-people-in). Keep secret values out of shell history and Git.

Use `--no-web` for an API alone and `--no-mcp` to leave out the agent transport. `--payer` makes
[an integration with a payer](guides/provider-integrations.md#start).
See [project structure](../.agents/skills/nube/references/project.md) for the files to keep under version control.

## Make the first call

Leave the dev server running. From the workspace root in a second terminal, read the first two greetings.
Use the local address the server printed if it chose another port. In a standalone project the token is in `.dev.vars`.

```sh
. ./apps/notebook/.dev.vars
curl -sS -H "Authorization: Bearer $DEVELOPMENT_TOKEN" 'http://localhost:5173/api/v1/greetings?limit=2'
```

Run the **MCP Inspector** command printed by the server. It opens the official Inspector pointed at this app's
`/mcp` over Streamable HTTP. In its connection settings add an `Authorization` header with `Bearer ` followed
by the development token from the app's `.dev.vars`. Connect, open **Tools**, list the tools, select
`list_greetings` and run it with `{"limit":2}`. The two records in `data` and the value of `hasMore` match HTTP.
Try `{"limit":0}` to see the `INVALID_INPUT` tool error. [MCP Inspector](https://modelcontextprotocol.io/docs/tools/inspector).

The starter's `tests/fixtures/private-greeting.ts` holds a private resource and three synthetic identities.
`bun run test` exercises its HTTP route and, in an MCP app, its tool. Only the owner in the record's
organization receives the text. The same user in another organization and a different member of the owner's
organization both receive `FORBIDDEN`. The record and the identities live in the tests.

## Deploy

Deploy with [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/): connect the
repository to the Worker in the Cloudflare dashboard, with the app's folder as the root directory, `bun run verify` as the build command and
`bunx cf deploy --prebuilt --mode production` as the deploy command. Each push to `main` then deploys
exactly the build that passed verification. With `bun run deploy:preview` as the Preview command, every other branch gets a
Preview, a copy of the Worker at an address that the pull request names. The starter's README lists the settings, and the
[delivery guide](../.agents/skills/nube/references/delivery.md) covers Previews, staging and
rollback. The starter's GitHub Actions workflow only checks; it holds no Cloudflare credentials.
