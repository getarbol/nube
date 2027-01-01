---
name: nube
description: Build, review and upgrade @arbol-ai/nube projects on Cloudflare Workers. Use for typed routes, MCP tools, OAuth 2.0 token access and scopes, single-page web apps, Codex and Claude Code hooks, Vite Plus checks and tests, background work and delivery. Use the project's own framework guidance for unrelated Workers.
---

# Nube

Start at the Worker that owns the operation. Read its instructions, `package.json`, lockfile,
`nube.config.ts` and a neighboring feature from route to caller. Identify the real consumer,
the verified organization, the effect of the call and what happens if its response is lost.

## Who needs what?

| Who | First action | Result |
| --- | --- | --- |
| Developer joining a project | Inspect the installed versions, tasks, hook and skill links below | Know which commands can run safely |
| Agent adding a capability | Find the public tool name and its HTTP owner | One operation with a clear input, permission, outcome and recovery |
| Maintainer reviewing access | Compare the generated tool inventory with the existing consumer | Explain who can call it, for which organization and under which consent |
| Release owner | Check build mode, Preview isolation and rollback | Identify the exact artifact and the owner of each side effect |

## Start in the Worker directory

Use the installed Vite Plus CLI. With no global `vp`, use `node_modules/.bin/vp` or the project's
scripts through its package manager after installing the locked dependencies. The [inspection
script](scripts/inspect-project.mjs) reads local metadata only. Use it before trusting any
project's lifecycle scripts.

```sh
vpx ./.agents/skills/nube/scripts/inspect-project.mjs --json
vp hooks status
vp toolchain
```

If the skill has no project link yet, run the script with Node from the installed
`node_modules/@arbol-ai/nube/skills/nube/scripts/` directory, keeping the project
as the working directory. Follow the installation guide below to repair links.
With a trusted package, run `bun lint` for source feedback while editing; the
[agent hooks](references/agent-hooks.md) can run it after each edit in Codex and Claude Code.
Compare the result with the requested behavior, caller and side effects. A clean lint
alone cannot answer those questions. Use `vp exec nube check --json` for the declared routes
and tools with their files, and
`bun run verify` for the starter's checks, tests and build.

## Design the feature

- **Developer First.** A maintainer should be able to find the route, infer its input, read the
  policy and run a fast local check without guessing where a second implementation lives.
  A handler calls [the function of its operation](references/project.md#divide-by-resource), in the folder of its resource.
  Extract another when it names a useful decision.
- **Agent First.** Start with the task an agent should finish. MCP is its primary interface.
  Design discovery, permissions, consent, effects and recovery alongside every public operation.
- **API First.** One typed contract powers HTTP, MCP and the app. Write it first with
  `vp exec nube gen route`, then the function it calls, then the page or tool. The owning service makes
  every authorization decision. Keep billing, retries and resource checks consistent. See
  [API first](https://github.com/getarbol/nube/blob/main/docs/guides/api-first.md).
- **One design system per interface.** Keep the Worker free of UI dependencies when it serves
  no screen. Prefer Cloudflare's native runtime, storage, builds and previews.

## Choose the right contract

- Check the **installed** package, CLI help and imports before using a feature. This skill
  describes the release it ships with: access tokens verified against the issuer in
  `tokens.issuer`, scopes declared as permission lists, and a web app served as static assets.
  The [release history](https://github.com/getarbol/nube/blob/main/CHANGELOG.md) lists
  what that release changed and removed. An installed package carries its own copy under
  `node_modules`. Follow that copy for that version and check the target version before
  upgrading.
  A manually composed Worker can also stay composed. Preserve the contract its clients use.
- Prefer one Bun and Vite+ workspace, with an app in `apps/` for each Worker. For an agent-facing product, include MCP
  from the start. Another Worker is reached over a Service Binding's `fetch`, with the caller's token.

## Start from the task

| Request | First move | Evidence to collect |
| --- | --- | --- |
| Add a route or tool | Read a sibling handler and the consuming screen or tool. Write the result and failure first. | Generated method, grant, effect, typed response and safe denial |
| Add a cron, queue, Workflow, Durable Object or address | `vp exec nube gen <piece> <name>`; the file is the declaration | Its line in `vp dev`, its span in the Local Explorer and one failure retried |
| Find why something failed or is slow | What `vp dev` prints, then the Local Explorer's traces and logs | The span at fault, with its error or its time |
| Move an existing project to the new syntax | Inspect the resolved package's `HandlerOptions` before editing | Same operation ID, tool name, permission logic and errors on both sides |
| Explain or fix an access refusal | Trace the token's issuer, audience and expiry, then its scopes, organization, resource and consent in order | The decision that refused access without disclosing a token or private record |
| Improve a slow endpoint | Count queries and upstream calls on the critical path | Measured timing or a stated measurement gap, preserved tenant and retry rules |
| Start or verify a project locally | Inspect modes, hooks, bindings and package commands | Static results, then authorized local behavior with synthetic records |

Name the project's scopes once with `defineScopes` in `auth.ts`, declare the ones a token must
grant as `permissions: [Scope.NOTES_READ]` and publish the route as an MCP tool with `mcp: true`, which names it after its operation, `get_note`. A route that
needs a plan, flag or connected integration declares `requires: Feature.CALENDAR_SYNC`, from
`defineFeatures` in `features.ts`; that is not a scope. Never copy an authorization field
into a release whose `HandlerOptions` lacks it. Follow the [API conventions](references/conventions.md)
for paths, names, query, body, pagination, status codes and failures.

## Read the relevant reference

| If the task involves | Open |
| --- | --- |
| Paths, names, query, body, pagination, status codes, failures and OpenAPI | [API conventions](references/conventions.md) |
| Starting or reviewing a repo, folders, libraries, naming, documentation | [Project structure and code review](references/project.md) |
| Choosing verbs, naming functions, keeping Worker code readable and fast | [Code and performance](references/code.md) |
| Inline database access, wrappers, extraction and handling a failure | [Decisions in real handlers](references/decisions.md) |
| First local run, synthetic checks, hooks, troubleshooting and migration | [Local workflow](references/local.md) |
| Check an agent's work during a turn, inspect diagnostics or change project hooks | [Codex and Claude Code hooks](references/agent-hooks.md) |
| Reviewing a boundary before shipping an HTTP endpoint, tool or web app | [Security review](references/security.md) |
| Package managers, generated types, Vite Plus hooks, build checks | [Toolchain](references/toolchain.md) |
| Add a test, watch a file, use coverage or diagnose a Worker-only failure | [Testing with Bun](references/testing.md) |
| Installing this package, linking the skill and turning features on or off | [Installation and activation](references/activation.md) |
| TypeBox, Drizzle, handlers, context and folder middleware | [Typed HTTP routes](references/routes.md) |
| Token issuer, audiences, claim mapping, custom credentials, scopes, features and resource checks | [Identity and permissions](references/identity.md) |
| Provider login, consent, OAuth, Service Bindings and MCP | [Integration boundaries](references/integrations.md) |
| Designing, enabling and checking agent tools, model calls and MCP instructions | [MCP and AI](references/agents.md) |
| Errors, user-facing messages, recovery, traces and `observability` | [Failures and telemetry](references/operations.md) |
| Postgres with Hyperdrive and Drizzle, SQLite Durable Objects, tenant storage, queues, retries and tasks | [State and background work](references/state.md) |
| Crons, queues, Cloudflare Workflows, inbound mail and scheduled work | [Automation](references/automation.md) |
| The single-page app, static assets, its router, the typed client, forms and sign-in | [Browser application](references/web.md) |
| Cloudflare Workers Builds, Previews, bindings, GitHub CI and rollback | [Delivery](references/delivery.md) |

## Follow one request

1. Derive public input and output from a single schema. Declare its permission, effect,
   surfaces and recoverable failures once. Preserve existing paths, IDs and client behavior.
2. Nube admits the caller. Scope every read, write, cache key and job to the verified
   tenant. Enforce resource policy and consent before any sensitive access, including a cache hit.
3. Keep provider details inside the owner. Validate external data there. Return the declared
   resource or a safe failure. Reconcile an uncertain side effect before any retry.
4. Refresh generated types. Follow the same operation into its client, errors and documentation.
   Inspect the actual scripts and hooks before verification. Respect the project's data and
   release policies.

For [FHIR R4](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md), keep the precision of a partial date and the source's primitive companion fields. Never replace a withheld value with a guessed date or reason.

## Report the outcome

Adapt the [operation brief](assets/operation.md) for a feature guide or PR. For staged
checks use the [starter hook](hooks/pre-commit). For an eligible starter with MCP, use
the [contract test template](assets/greetings.test.ts.template) as described in the testing guide.

Name the operation and its HTTP and MCP entry points, who can call it, what it returns
and how to recover from a failure. Link the changed sources and user-facing guidance.
Separate static checks and local builds from live observations. State any remaining
permission, migration, compatibility or deployment dependency. Include the PR or package
version when one exists. Never imply that a local archive has been published.

Use the [framework guides](https://github.com/getarbol/nube/blob/main/docs/README.md) for
specialized options. Resolve disagreements against the target package's declarations and source.
In a consumer, `postinstall` links the skill when the package manager runs it. Use `vp exec nube skills` to repair missing links.
Without the package, install this skill alone with `npx skills add getarbol/nube --skill nube`.
Edit the canonical skill in the framework
when a convention should travel with a release. Leave generated copies alone. To change the
framework itself, use the `nube-contributing` skill in its repository.
