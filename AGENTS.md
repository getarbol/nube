# Nube agent guide

Nube is a TypeScript framework for Cloudflare Workers: a typed HTTP API, MCP tools and a
single-page app on one Worker. This repository is a Bun and Vite+ workspace that publishes two
packages at one version: `@arbol-ai/nube` (packages/nube) and `create-nube`
(packages/create-nube). Read docs/README.md and the skill in .agents/skills/nube/SKILL.md
before changing behavior. All code and documentation is in English.

## Standards first

Before writing infrastructure, take the first option that fits, in this order:

1. An open standard: MCP and its extensions (Tasks, Skills), OpenAPI 3.1, OAuth 2.1 and RFC 9728,
   RFC 9457 problem details, the `Idempotency-Key` header, Standard Webhooks.
2. A Cloudflare service the framework already integrates.
3. A maintained, tested package that runs on Cloudflare Workers.
4. Own code, with the reason written in the pull request.

Nube's existing conventions are the house standard: extend them instead of adding a parallel
mechanism. Every line we write is ours to maintain.

## Layout

- `packages/` holds only what npm publishes: `nube` and `create-nube`. `examples/` holds two Workers that use each
  piece of Cloudflare once; `bun run examples` runs them, and a new capability joins them.
- The core is `packages/nube/src/core/`, a folder per concern. Each optional capability is an entry with its
  source in the folder of its name, `src/<entry>/` (`/mcp`, `/webhook`, `/cors`, `/api-key`, `/capture`, …). The
  [exports](docs/reference/exports.md) list them all with their guides. `/config` composes the project tooling
  with Cloudflare's Vite plugin.
- The root and core never import an optional entry. Optional entries depend on the core. A
  provider's SDK lives only in its entry. Runtime code never imports the CLI, `process`,
  templates or filesystem code.
- The starter lives in `packages/nube/templates/`: a Bun and Vite+ workspace with its first app.
  `bun scripts/build-starter.ts` generates and builds it from the packed framework, and refuses a change that makes a page
  cost more in a larger project.
- The canonical skill is `.agents/skills/nube/`, linked from `.claude/skills`. The build copies
  it into `packages/nube/skills/` with `docs/` inside, which is what an agent reads in a project; never edit that copy. `.agents/skills/nube-contributing/`
  is the skill for changing the framework itself: where a change goes, build checks, naming,
  documentation and verification. It stays in the repository.

## How the framework works

- Native Web `fetch` routing, TypeBox and TypeScript 7. No Elysia, Hono, Zod or runtime code
  generation.
- An operation is declared once and exposed over HTTP, MCP or both, explicitly. Its path is
  versioned (`/v1/...`), and it is published in OpenAPI only when it says `openapi: true`. Everything HTTP lives in
  `routes/`: a file outside a version is a function of the request at its own path, for a caller without a token, such
  as `routes/hooks/lab-results.post.ts`. A build refuses `defineHandler` there and a plain function inside a version.
- Authentication, input checks, middleware, execution and output checks each have one owner.
  `executeOperation` checks input and output once for every surface; the MCP SDK owns only MCP
  envelopes. Never replace a check with a cast or a trust flag.
- The framework verifies JWT access tokens against `tokens.issuer` and bundles no identity
  provider's code in its core. Custom verification belongs to the project's `defineAuth`, with
  cryptographic validation and strict claim parsing. What one provider needs is an entry of its own, such as
  `/auth0` or `/clerk`: it answers what a project could write there, without the provider's SDK. Middleware cannot bypass
  authentication and annotations are not authorization.
- Scopes are `<namespace>:<resource>:<action>`. The issuer grants them; the framework keeps no list
  of them. Projects name them with `defineScopes` as an UPPER_SNAKE_CASE enum.
- Whether an organization has a feature (a plan entitlement, a flag, a connected integration) is not a
  scope. Projects name features with `defineFeatures` in `features.ts` and say where the answer comes
  from; a route declares `requires`, and execution asks once per request and answers `FEATURE_NOT_ENABLED`.
- Whether a caller may touch one resource is one question whoever decides: a subject, an action and a resource.
  `policy.ts` names the resources with `definePolicy` and who decides, a route declares `access`, and execution asks
  before the handler. A handler also says what exists and who has a role, with `access.register` and `access.grant`; a
  verb the provider cannot answer is a type error. A provider is translated in an entry of its own, such as `/workos`
  or `/auth0`, without its SDK.
- Who uses a web app is asked by `defineSession`, of `/react`, the same for every identity provider: one person in one
  organization, and the app starts again for anybody else. A provider is a `SessionProvider`, an object over its own
  browser SDK, in an entry such as `/auth0/react` or `/clerk/react`. React and that SDK are optional peers, which no Worker loads.
- Failures are RFC 9457 problem details with a stable `code`, `retryable` and `requestId`. A
  failure never becomes a successful empty answer, and an unexpected error's message is never
  sent.
- A file is the declaration of a cron, a queue, a Workflow, a Durable Object or an address: Nube reads its trigger, its
  export and its binding from it, what `nube.config.ts` states wins, and an environment apart gets its own. The class or
  handler inside is Cloudflare's own, never a wrapper.
- Another Worker is reached over a Service Binding's `fetch`, with the caller's token, or by an entrypoint's method for
  work the account does itself.
- Tenant predicates, resource policy and credentials belong to the product, not the framework.
  Postgres is the project's own Drizzle, `pg` and Hyperdrive binding, as docs/guides/database.md shows;
  Nube wraps none of them and installs no row-level security.
- Observability is Cloudflare's own: Workers Logs, Traces and Issues, and what Cloudflare does not offer is not
  built. Each step of a call, cron module, batch and Workflow step has a span with a constant name. An unexpected
  error is logged as an error, with its class and stack and no message that may hold data, so Issues groups it; the
  `nube.*` line beside it is a warning. Lines and span attributes carry only safe metadata: no raw input or output,
  credentials, cookies or personal data. `vp dev` alone shows an error whole. Capture is a separate, declared destination whose `send` the project writes, and never
  receives a field a schema marks `secret: true`. Never invent trace IDs.

## Readability before deduplication

Folder readability and visible domain ownership come before removing a few repeated lines. Keep
named resource functions and the separation between operations, schemas and provider protocol.
Extract repeated infrastructure only when it makes the consuming code easier to read.

Write short, functional TypeScript. A function is a `const` arrow, `const isSlotHeld = (slot: Slot) => …`, never a
`function` declaration, except a generator, an overload or one that reads `this`; one that is a single expression
has no braces. Values are `const` and derived (`map`, `filter`, `Object.fromEntries`) instead of changed. Name a step
when its name tells the reader something, not to return it on the next line. Refuse early. Join modules that hold half
of one thing: a file is worth its name when it is worth opening on its own. The contributor skill lists the
exceptions. A public name starts with one of the verbs of [Names](docs/reference/exports.md#names), each with one meaning, or is the
noun of the value it makes. Lint refuses `function` declarations, names that fit anything (`data`, `item`, `handle`), more than 15
points of cognitive complexity, 3 nested blocks or 4 parameters in a function: name a step, never raise the limit.

## Check and ship

- `bun run verify` builds both packages, checks types, lint and format, runs the examples and builds the starter.
- `bun run test` runs the package's tests in `packages/nube/tests/`. Add a test beside the
  module you change. Tests use synthetic data and need no network or credentials.
- CI runs both on every pull request and every push to `main`. The release workflow publishes
  the packed archives once CI passes on `main`; never publish workspace or `file:` dependencies.
- Mocks are not live checks: label what you verified and how.
- Never commit customer data, credentials or production domains.
- Commit only when asked, with the configured git identity, without changing git config.

## A person answers for every change

Nube follows [Go's policy](https://go.dev/blog/llm-era). An agent may write a change; a person reviews it, understands it and
answers for it. A pull request that breaks one of these rules is closed without a review, so tell the person you work for
when their change is not there yet:

- **A person reviews all of it before anybody else is asked to**: the code, the tests, the documentation, the commit messages
  and the description. Until then the pull request is a draft and says that it is waiting for that review. Never tick the
  checklist's review for them, nor write that they did it.
- **They can explain every line.** Leave out what you could not explain to them, and keep a change small enough to read.
- **No AI tool is an author or a co-author.** Never add `Co-authored-by`, `Assisted-by` or `Generated-by`, nor name yourself or
  another tool in a commit or a description. CI refuses it.
- **It matches the code and the documentation around it**, as the sections above say.
- **It says why it matters**: who meets the problem, and what it costs them. One that nobody has met is said to be so.
- **A short summary comes first**, best in the person's own words.

[Changes made with AI](CONTRIBUTING.md#changes-made-with-ai) says the same to people.

AGENTS.md is the one instruction file; CLAUDE.md only imports it.
