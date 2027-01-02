---
name: nube-contributing
description: Change the Nube framework itself, the getarbol/nube repository - add or change an entry, a build check, a schema helper, an MCP or HTTP rule, a starter template, a guide or the nube skill, then verify and ship it. Use when working inside that repository or reviewing a pull request to it. For a project built with Nube, use the nube skill instead.
---

# Contributing to Nube

Nube is a TypeScript framework for Cloudflare Workers: one declared operation becomes an HTTP
endpoint, an MCP tool and a typed browser call. This skill is how we change it. `AGENTS.md` holds the
rules, `CONTRIBUTING.md` the layout and setup, `docs/README.md` the user documentation. Read all
three before your first change.

## Decide what to build

1. **Standards first**, in this order: an open standard (MCP and its extensions, OpenAPI 3.1, OAuth
   2.1, RFC 9728, RFC 9457, `Idempotency-Key`, Standard Webhooks, CloudEvents), a Cloudflare service
   the framework integrates, a maintained package that runs on Workers, and only then our own code,
   with the reason in the pull request.
2. **Extend the house convention** rather than adding a parallel one. The API follows Stripe:
   resources with `id` then `object`, lists with `limit`, `startingAfter`, `endingBefore` and
   `{ object: 'list', data, hasMore }`, problem details with a stable `code`. Read
   `.agents/skills/nube/references/conventions.md`.
3. **AI first.** Every public surface is used by an agent as much as by a person:
   - one contract for HTTP, MCP and the client, never a second declaration;
   - a description on every public field, with its limits;
   - lists that page, items that say what they are (`object`), failures with `code` and
     `retryable`;
   - a mistake in a project is refused when the application is built, naming the field and what
     to write instead, never discovered by a host or a user.
4. **No vendor code in the core.** A provider's SDK lives only in its entry. Identity providers are
   configuration (`tokens.issuer`), not dependencies. Docs may name a provider as an example.

## Find where the change goes

| Change | Where | Test beside |
| --- | --- | --- |
| A rule every operation keeps | `src/core/application/operation-rules.ts` (`checkOperation`) | `tests/core/operation-rules.test.ts` |
| What a field of a contract, of `nube.config.ts` or of an error takes | its table (`operationFields`, `configurationFields`, `DEFINITION`), whose descriptions end the refusal | the rules' tests |
| What a schema may say: its rules, formats and defaults | `src/core/schemas/rules.ts` | `tests/core/schema-rules.test.ts` |
| What an MCP tool lists or refuses | `src/core/tools/`, `src/mcp/server.ts` | `tests/mcp/` |
| HTTP routing, query parsing, problem details | `src/core/http/` | `tests/http/` |
| Running an operation | `src/core/execution/execution.ts` | the surface's tests |
| A schema helper (`List`, `ListQuery`, ids) | `src/core/schemas/`; export from `src/index.ts` and `src/schemas/index.ts` | `tests/core/` |
| Tokens and scopes | `src/core/identity/` | `tests/core/scopes.test.ts`, `tests/http/` |
| Features and `requires` | `src/core/execution/features.ts`, `src/mcp/server.ts` | `tests/core/features.test.ts` |
| A root module (`auth.ts`, `features.ts`, `meter.ts`, …) | `src/config/plugins.ts` (`ROOT_MODULE`), `src/tooling/prepare/index.ts` | `tests/tooling/generator.test.ts` |
| How people sign in to a web app | `src/react/`, the same for every provider; a provider is a `SessionProvider` in `src/<provider>/react.ts` | `tests/react/`, `tests/<provider>/`, then a browser |
| An optional capability | a new `src/<entry>/`, an `exports` entry in `packages/nube/package.json`, `docs/reference/exports.md` | `tests/core/<entry>.test.ts` |
| What a file of `workflows/`, `queues/`, … gives the Worker | `src/config/file-bindings.ts`, `src/tooling/prepare/` | `tests/config/file-bindings.test.ts` |
| `nube prepare`, `nube check`, `nube gen` and `nube init` | `src/tooling/` | `tests/tooling/` |
| What is logged or traced | `src/core/observability/`, `src/workers/tracing.ts` | `tests/core/telemetry.test.ts` |
| The starter | `packages/nube/templates/` | `bun scripts/build-starter.ts` |
| An integration made with `--payer` | `templates/payer/`, and `examples/payer/` for the files every insurer shares, which `scripts/prepare-package.ts` copies | `scripts/check-insurer.ts`, which the starter's build runs: it fills one in with `scripts/insurer/`, and breaks it in five ways |
| An example | `examples/` | `bun run examples` |

`src/core/` never imports from outside itself, which lint checks, and runtime code never imports the CLI, `process`,
templates or the filesystem.

## Write a build check

A rule a project can break is checked in `.build()`, so `vp exec nube check`, the build, the local
server and the tests all refuse it the same way. The Worker `vp build` bundles leaves these checks out, because the
build made them: a check only refuses, and nothing a call needs may come from one. Follow `checkToolInput` and
`checkToolOutput`:

```text
Operation "listNotes": agents cannot use the output of its MCP tool "list_notes" as declared.
  output.notes: a list with no bound, which can outgrow … Write output: List(Item) with input: ListQuery(ItemId), …
Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ …
The MCP guide covers this under "Answer what an agent can use".
```

- First line: the operation, the surface and what fails, in the user's terms. Then one line per
  field, using the input's own path (`input.filters[]`, `output.notes`): the problem, who refuses
  it, and `Write …` with the fix. Then a way out, if there is one, and the guide heading.
- Throw a `TypeError`. Collect every fault before throwing, so one build shows them all.
- Refuse only what someone documented as refused, or what cannot work. Cite the source in the
  code comment (the specification, an API reference, a reported error) and the date.
- Test the refusal, the message and the accepted forms. Add a row to the guide's table.

## Name things

- **Schemas are PascalCase nouns, and so are their types**: `Note`, `CreateNote`, `NoteList`, never
  `NoteSchema`. A function that builds a schema from arguments is PascalCase too: `List(Note)`,
  `ListQuery(NoteId)`, `Deleted(NoteId)`. The `$id` is the same PascalCase name, a list is
  `<Item>List`, and the build refuses any other `$id`.
- **Functions that work on values are camelCase**, and start with a verb of [Names](../../../docs/reference/exports.md#names), each with
  one meaning, or are the noun of the value they make: `defineId`, `readPhone`, `quantity`. [Choose a new
  name](../nube/references/conventions.md#choose-a-new-name) before you add one. A name says what happens at the place it is read, to someone who never opened this
  repository: `externalScopes`, not `sharedScopes`, which says nothing of whose they are. It never stops at a preposition:
  `readKeys`, not `keysOf`, and lint refuses one that does (`repository/whole-names`). What TypeBox already does, such as a
  codec or a refinement, has no second name here.
- Operations are camelCase (`listNotes`), MCP tools snake_case (`list_notes`), failure codes
  UPPER_SNAKE (`NOTE_NOT_FOUND`), scope keys UPPER_SNAKE (`Scope.NOTES_READ`) and scope values
  `<namespace>:<resource>:<action>`.
- Comments say what a thing is and why, in full sentences. Names describe the domain, never
  `data`, `info`, `item` or `handle`.

## Write the words an editor shows

A person and their agent read them on hover and while they write, more often than any guide. They belong to every name a
project imports and to every field it writes or reads, those of what `nube prepare` generates included:

- **A comment**, one sentence, with what the type does not say: what happens without it, its unit, who decides. None that
  repeats the name, and none for a field or a parameter that no project sees.
- **On the parameter itself** when a project calls the function with two or more positional ones:
  `(/** The kind of id, such as \`note\`. */ prefix: string)`. During the call an editor shows no `@param`, since our
  functions are `const`. The package has no `@param`, `@returns` or `@throws`, and an overload has words once.
- **`@default`** when the default is a value, `@default 15_000`. When leaving it out means a behavior, a sentence.
- **`@example`** on each `define*` and on what a project calls with a contract or options. It compiles.
- **`@see`**, one, on each of those, to its guide:
  `@see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md)`. A person clicks it, and an
  agent finds the same path in the installed skill.

A generic that infers what it is given shows that, and not the words of the type it extends. Ask for both,
`contract: C & Contract`, and hover it in a project.

A mistake the compiler can see is refused there too, with the sentence the build says: `Mistake<'Name each action in lowercase, such
as read'>` of `core/internal/checks.ts`, and `OnlyKnownFields` for a field that a type does not know. Test it with
`// @ts-expect-error`.

## Write code a reader follows once

The framework is read far more than it is written, by people and by agents. Keep each function easy
to follow top to bottom:

- **Short and functional.** A function is a `const` arrow, and one that is a single expression has no braces.
  `function` stays for a generator, an overload or a function that reads `this`. A `const` arrow is not hoisted: one
  that a module's top level calls is defined above that call, and any other keeps its place below its reader.
- **Name a step for the reader**, not to return it on the next line: `return required.every(has);` says it all.
- **Stay within the limits lint keeps**, which this repository passes too: 15 points of cognitive
  complexity, 3 nested blocks or callbacks, 4 parameters and no generic name. Name a step or pass one
  object; never raise a limit or disable the rule to fit a function.
- **Return early.** Refuse first, then do the work. No nested ternaries.
- **One thing per line of thought.** A long expression becomes named steps: what is matched, what
  is kept, what is answered.
- **Let the types say it.** Annotate a value when its type is the contract (`const page: TList<Note> = …`).
- **One file, one thing worth opening.** Two modules that hold half of one thing are one module, and a helper used
  in one place stays there.

## Keep the documentation true

- `docs/` is for people building with Nube; `.agents/skills/nube/` is the same knowledge for
  their agents and ships in the package. Change both in the same pull request. Never edit
  `packages/nube/skills/`, which the build copies.
- In the skill, keep supporting Markdown below `references/` and link it from `SKILL.md` with relative
  paths. The package build copies the whole directory to `packages/nube/skills/nube/`, which the
  package's `files` list ships; `docs/` does not ship, so a link from the skill to a guide is an absolute
  `https://github.com/getarbol/nube/blob/main/docs/...` URL. `agents/openai.yaml` supplies the display
  name and default request in compatible clients, `hooks/pre-commit` is the starter's Git hook and
  `assets/` holds opt-in templates. Installing the library never runs the inspection script or a test.
- One topic has one canonical explanation. The skill holds what an agent decides and must never do;
  `docs/reference/` holds the exhaustive options and API; `docs/guides/` holds walk-throughs. Where both
  touch a topic, the other place keeps a pointer and only what its audience needs.
- Before a release, inspect the packed archive for all references, install it in an isolated starter,
  resolve each project link and check that referenced files open from the installed package. Keep the
  package version unchanged for a documentation PR unless releasing: a merged change reaches projects
  when they install a release that contains it.
- Every example must work against today's exports: real imports, real options, `Scope` keys rather
  than raw scope strings in route code, `id` then `object`, `ListQuery` and `List` for lists.
- When an export changes, update `docs/reference/exports.md`. When behavior changes, add it to the
  unreleased section of `CHANGELOG.md`, under `Breaking` when a project must change.
- English only, plain sentences, one idea each. No customer data, credentials or production
  domains; examples use `example.test` or `acme.example`.

## Verify

```sh
bun run verify   # builds both packages, types, lint and format, runs the examples, then builds the starter
bun run test     # the package's tests, synthetic data, no network
```

- In the package: `bunx --no-install tsc --noEmit -p .`, `bun test --isolate <file>` and
  `bun lint --fix <files>` and `bun fmt <files>` for a fast loop.
- What the compiler says of the names a project registers is checked in `packages/nube/tests/types`, a program of its own:
  `bunx --no-install tsc --noEmit -p tests/types`. Each `@ts-expect-error` there is a mistake that must not compile.
- A change a project sees gets a live check: pack the framework, scaffold a starter from it, run
  `vp dev` and call the route or tool with the development token. Say what you checked live and
  what only a mock covered.
- A doc example you add or change is compiled once in a scratch starter before it ships.

## Ship

- Commit with the configured git identity, without changing git config, and only when asked. No AI tool is an author or a
  co-author, and a person reviews every line first: CI refuses the first, and a maintainer closes what skips the second.
- The pull request says what changed, why, what was checked and how, and what is left.
- Nothing in CI deploys. The release workflow publishes the packed archives once CI passes on
  `main`.
