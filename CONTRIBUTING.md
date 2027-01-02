# Contributing to Nube

Start with a local checkout. You can build the framework and starter without a Cloudflare
account, identity provider credentials or access to another repository. Use synthetic examples and
keep reports of security problems [private](SECURITY.md).

## Set up

You need [Bun](https://bun.sh) 1.4.4 or later, which runs every command and script, and Node.js 26.12 or later
installed beside it: Vite+ and Cloudflare's local runtime, Miniflare, run on Node.js underneath, since
Miniflare reaches workerd through an undici dispatcher that Bun's `fetch` does not take. Publishing uses
npm's CLI for one step, the upload, which alone exchanges the workflow's OIDC token for npm's trusted
publishing and provenance.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run build
```

| Path                                | Contains                                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/nube/`                    | `@arbol-ai/nube`: the core at the root of `src/`, one folder per entry (`workers/`, `mcp/`, `project/`, `config/`, `tooling/`, …) and the starter `templates/`.                   |
| `packages/create-nube/`             | `create-nube`: `bun create nube`, `pnpm create nube` or `npm create nube`, which runs `nube init` of its own release for that package manager.                                    |
| `examples/`                         | Two services of a clinic, which use each piece of Cloudflare once. `bun run examples` runs them.                                                                                  |
| `docs/`                             | The documentation.                                                                                                                                                                |
| `.agents/skills/nube/`              | The canonical Agent Skill. `.claude/skills` links to it; `bun run build` copies it into `packages/nube/skills/` and the LICENSE beside it; both copies are generated and ignored. |
| `.agents/skills/nube-contributing/` | The skill for changing the framework itself, for you and your agent. It stays in the repository; `npx skills add getarbol/nube` offers it beside `nube`.                          |
| `scripts/`                          | Build, verification and publication scripts.                                                                                                                                      |

### Where the code lives

Read a call top-down: `application/builder.ts` declares, `application/define-app.ts` checks, a transport admits,
and `execution/execution.ts` runs. The core is `packages/nube/src/core/`, a folder per concern:

| Folder of `core/` | Holds                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `application/`    | What applications and operations are (`manifest.ts`), the builder, `defineHandler` and `defineTool` (`handler.ts`), what `.build()` checks (`define-app.ts`, `operation-rules.ts`) |
| `execution/`      | Running an operation: eligibility, input, context, middleware, handler and output checks (`execution.ts`), and what a call may use: features, events, tasks and metering           |
| `identity/`       | JWT verification and the caller its claims name (`access-tokens.ts`), what a transport admits (`admission.ts`), principals, scopes and permissions, RFC 9728 metadata (`oauth.ts`) |
| `http/`           | The `fetch` handler (`dispatcher.ts`), the router (`paths.ts`), who owns which path (`routes.ts`), queries, bodies and files, problem details and CORS                             |
| `documents/`      | What the service says about itself: OpenAPI, the Markdown references and discovery                                                                                                 |
| `schemas/`        | Ids, lists, codecs, validation, shared schemas, bundling, and what a schema marks secret                                                                                           |
| `tools/`          | What an MCP tool lists or is refused for, and the names derived from routes                                                                                                        |
| `errors/`         | `Result`, the error catalogs and the standard errors                                                                                                                               |
| `observability/`  | The `nube.*` log lines, the spans, safe error descriptions and the capture of calls                                                                                                |
| `internal/`       | What every module shares: checks, identifiers and waiting                                                                                                                          |

Beside `core/`, each folder of `src/` is the entry it is named after, `src/webhook/` for `/webhook`. `project/` is
what generated code imports, `config/` what `nube.config.ts` imports and `tooling/` the CLI. They depend on the
core and the core on none of them, which lint checks.

## Check your change

| Command            | Runs                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| `bun run verify`   | Build packages, check types, lint and format, run the examples and build the generated starters. |
| `bun run test`     | Run the package's tests, in `packages/nube/tests/`.                                              |
| `bun run examples` | Build `examples/` and follow one lab request through all of it, under `vp dev`.                  |
| `bun run fix`      | Apply the configured formatting and automatic lint fixes.                                        |

Run `bun run verify` and `bun run test` before pushing. CI runs both on every pull request and
every push to `main`; `verify` builds a generated project from a local archive. Nothing in CI
deploys. Record what you checked and any gaps in the pull request.

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) puts three Workers on Cloudflare with the package of each
commit: `main` deploys them, and every other branch gets a Preview of each, whose address is in the pull request's checks.

| Worker                 | What it is                             | `<project>` |
| ---------------------- | -------------------------------------- | ----------- |
| `project-nube-starter` | The project that `create-nube` creates | `starter`   |
| `project-nube-clinic`  | [`examples/clinic`](examples/clinic)   | `clinic`    |
| `project-nube-payer`   | [`examples/payer`](examples/payer)     | `payer`     |

Its build command is `bun run cloud:build <project>`, its deploy command `bun run cloud:deploy <project>` and its Preview command
`bun run cloud:preview <project>`. A build fails unless the API and the MCP server answer there, and the page and its files too for the
starter; an example also has to answer a tool to an agent with an API key, which each build makes anew. Nobody can sign in to them,
and none holds anything real. A Preview behind Cloudflare Access, which only the team opens, is checked no further than its deployment, and
its log says so. In a new account, first deploy each once, `payer` before `clinic`, and create the buckets
`nube-clinic-reports-preview` and `nube-clinic-skills-preview`. A Preview has no queue, no Workflow and no key of another
Worker, so `bun run examples` is what follows a lab request from start to end.

When a change touches behavior, add a test beside the ones for the module you changed:
`tests/core/` covers the pure modules, `tests/http/` the handler, `tests/mcp/` the MCP transport,
`tests/config/` the configuration and `tests/tooling/` the generator. Tokens are signed by a key the test generates and checked against an
issuer served by a stubbed `fetch`. A test needs no network, account or credential.

For work on the installer, inspect the tarball with `bun pm pack` in each built
package. Check the manifest, license and files shipped. Nube links the skill
in a local consumer during [postinstall](.agents/skills/nube/references/activation.md),
when the package manager runs it. A generated project installs and builds with Bun, pnpm and
npm alike: try a change to the starter with each, its `@arbol-ai/nube` pointed at the tarball.
Nothing in the package changes a coding agent's project settings; the
[agent hooks](.agents/skills/nube/references/agent-hooks.md) are a block a person copies.

### The FHIR schemas

`packages/nube/src/fhir/r4/` is written by `bun scripts/generate-fhir.ts` from HL7's definitions, and the three guides beside it,
`colombia.ts`, `international.ts` and `united-states.ts` of `fhir/guides/`, by `bun scripts/generate-guides.ts` from what each
publisher says. Edit the script and commit what it writes. The types are those of `@types/fhir`.

## Rules the framework keeps

These are the design constraints reviewers check. The [architecture](docs/architecture.md) explains
why.

- Native Web `fetch` routing, TypeBox and TypeScript. No Elysia, Hono, Zod or runtime code
  generation.
- The root and core entries import no MCP or Workers runtime code.
  Optional entries depend toward the core, and provider SDKs live only in their entry. Runtime entry points never
  import a CLI, environment variables, templates or file-system code.
- Each check has one owner: authentication, input validation, middleware, execution and output
  validation happen once, in the shared execution path. Never replace a check with a cast or a trust
  flag.
- Middleware cannot bypass authentication; annotations and visibility never authorize.
- Keep request and response bodies, credentials and cookies out of diagnostics. Workers Logs
  can show exception messages. Traces and structured events omit them. Never invent a trace id.
- Failures never become successful empty data.
- A project costs in proportion to its size. A page pays for the types of the routes it names, never for all of them, and
  a command evaluates the application once: `verify` counts both in a project that grows to 60 pages.
- Readability comes before deduplication: keep named functions and clear folders rather than
  indirect registries.
- Defaults, fixtures, tests and documentation contain no customer data, credentials, private
  evidence, production domains or operator identities. Use `example.com`, `example.test` and
  identifiers such as `org_1234567890abcdef`.

## Documentation and the skill

- Code, comments and documentation are in English.
- Each module, test and script opens with a comment saying what it owns or covers. In the package's
  `src/`, each declaration, exported or not, has a doc comment saying what it is.
  A comment inside a function says why, never what the next line does.
- An editor shows those comments, so each field a developer writes or reads has one too: what its type does not say, such as
  what happens without it. `verify` refuses a field without words, an `@example` that does not compile and an `@see` that
  leads nowhere. An example that needs another name of a project declares it in `packages/nube/tests/types/examples.ts`.
- A change in behavior updates the guide or reference page that describes it in the same pull
  request. Prose in `docs/` is not formatted automatically; keep lines near 100 characters.
- Edit the skill only in `.agents/skills/nube/`, never the generated copy.

## Commits

Write the subject in the imperative, saying what changes for users (for example, "Let an explicit
route live beneath a transport's path"), without a type prefix. Use the body to explain why, and what
a consumer must do, if anything. Keep one logical change per commit.

## Changes made with AI

No AI tool is an author or a co-author here, and a person reviews every line. Before you ask for a review:

- **Review all of it yourself**: the code, the tests, the documentation, the commit messages and what the issue or the
  pull request says. Take out what you do not need.
- **Understand every line.** A reviewer may ask why any of them is there, and you answer, not the tool.
- **Commit as yourself.** An AI tool is never an author or a co-author: no `Co-authored-by`, `Assisted-by` or
  `Generated-by` line, for anyone. CI refuses a pull request that has one, or a commit by a tool.
- **Say why the change matters**, in a short description of your own: who the problem affects, and what you checked.

A maintainer may close, without a review, a pull request that no person reviewed first. Someone who keeps sending them
may lose access to the project. Mark a draft you have not reviewed yet as one.

## Propose a change

1. For a new capability or a breaking change, open an issue first and describe the problem it
   solves.
2. Open a pull request with the change and its documentation. Add a line under
   **Unreleased** in [CHANGELOG.md](CHANGELOG.md) when the change is visible to users.
3. Report security problems privately, as described in [SECURITY.md](SECURITY.md), never in an issue
   or pull request.

## Releases

Maintainers release by merging a version change, with its CHANGELOG section, to `main`: once CI passes
on that commit, the **Publish** workflow publishes every package npm does not have at that version yet
and releases the version on GitHub with its CHANGELOG section (it can also be started by hand on
`main`). `@arbol-ai/nube` and `create-nube` are released together at one
version. Keep changes under `## Unreleased` until release day. A release needs a nonempty
`## <version> - <date>` section. Run `bun scripts/publish.ts --plan` to check eligibility without
uploading. Only a 404 for a particular package version counts as missing. After a partial release,
rerun the workflow to publish the remaining package. A breaking change goes out in a minor
version, and its CHANGELOG entry begins with `Breaking:`. Projects pin an exact version, so it reaches one when it upgrades. The release workflow publishes
packed tarballs from the reviewed commit and enables npm provenance for public source.
Keep `workspace:` and `file:` dependencies out of releases. Published versions never change.
Installing from the registry and verifying a real deployment are separate gates after publication.

## License

Nube is released under the [MIT License](LICENSE). By contributing, you agree that your
contributions are licensed under the same terms.
