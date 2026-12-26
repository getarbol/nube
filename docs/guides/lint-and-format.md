# Lint and format

Every project lints with the Nube preset for oxlint and formats with its preset for oxfmt: Ultracite's
rules, plus the guardrails a Nube service needs. This guide covers how a project gets them, what they
enforce and how to extend them.

## Run them

| Command         | Runs                                                                     |
| --------------- | ------------------------------------------------------------------------ |
| `vp run check`  | `nube check && vp check` validates the contract, formatting and lint.    |
| `vp run fix`    | `vp check --fix`: formats the files and applies the fixes lint can make. |
| `vp run verify` | The contract, format and lint, then the types and the build at once.     |

The starter installs `oxlint`, `oxfmt` and `ultracite` beside Vite+, as optional peers of
`@arbol-ai/nube`.

`defineConfig` sets `staged: { '*': 'vp check --fix' }`, and new projects include an executable
`.vite-hooks/pre-commit` running `vp staged`. The project prepare step installs the
dispatcher with `vp config --no-agent`. Check `vp hooks status` before adopting the hook
in an existing project. Preserve commit guards and ignore the generated `.vite-hooks/_/`.

## Where the presets come from

`defineConfig` in `nube.config.ts` puts the presets in the configuration that `vp check`, `vp lint` and
`vp fmt` read, without loading the project's Vite plugins:

- `lint`: `@arbol-ai/nube/oxlint`. oxlint runs its type-aware rules only when `options: { typeAware: true }`
  asks for them, and `tsc` checks the types in `vp run typecheck`.
- `fmt`: `@arbol-ai/nube/oxfmt`.

Each one applies unless the project sets its own under `vite`: a configuration with its own `vite.lint` keeps
it, and still receives the `fmt` preset, and the reverse. A `vite.lint` that does not extend the preset drops the guardrails
below, and every `vp` command says so. When oxlint, oxfmt or Ultracite is not installed,
Vite+'s own defaults apply instead; a preset that fails to load for any other reason fails the
configuration, so its guardrails never drop out unnoticed.

## The guardrails

Each guardrail stops a mistake type checking cannot see, and its message says what to do instead:

| Rule                                      | Refuses                                                                  | Because                                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `nube/no-fetch-redirect-error`            | `redirect: 'error'` in any object literal                                | A Worker's `fetch` throws on it before it sends the request. Use `redirect: 'manual'` and refuse a `3xx` answer yourself.            |
| `no-restricted-properties`                | `process.env`                                                            | A Worker reads its configuration from its `env` bindings, and secrets from Secrets Store (`await env.NAME.get()`).                   |
| `no-restricted-imports`                   | `zod`                                                                    | Nube schemas are TypeBox: `t` from `@arbol-ai/nube`, or from `@arbol-ai/nube/schemas` in a browser.                                  |
| `no-restricted-imports`                   | `hono`, `elysia`                                                         | Nube serves HTTP and MCP from one definition, and a second router splits the contract. Plain routes and the fallback serve the rest. |
| `nube/throw-error`                        | A bare or returned `errors.X()`                                          | Building an error stops nothing: alone, the handler goes on, and returned it is an output. Write `throw errors.X()`.                 |
| `nube/await-access`                       | An `access.check(…)`, or any other verb of `access`, that nothing awaits | A promise is always true, so `if (!access.check(…))` refuses nobody. Write `await`, or keep the promise and await it later.          |
| `nube/tenant-filter`                      | A tenant table queried without `organizationId` in `where`               | A table with an `organizationId` column holds every tenant's rows. Filter on the verified organization.                              |
| `nube/tenant-input` (warning)             | `input.organizationId` in a tenant predicate                             | The caller chooses its input. Use `auth.organizationId`.                                                                             |
| `nube/no-generated-description` (warning) | The description `nube gen` writes                                        | It describes nothing yet. Write what the operation does for its caller.                                                              |

The tenant rules find the tables with an `organizationId` column in the `database/` folder beside the
nearest `package.json`; name them yourself with `settings: { nube: { tenantTables: ['notes'] } }` when
they live elsewhere. They recognize Drizzle's `select().from()`, `update()`, `delete()` and
`query.<table>.findFirst|findMany()`, and leave joins and raw SQL to a person. The
[agent hooks](../../.agents/skills/nube/references/agent-hooks.md) run these rules while an agent edits.

Code that runs in Node rather than in a Worker may use `redirect: 'error'` and `process.env`, and may read
every tenant's rows: tests
(`tests/`, `*.test.ts`, `*.spec.ts`), `scripts/` and configuration files (`*.config.ts`), so
`nube.config.ts` can read an id from the environment. Tests also relax a few rules that fight assertions
on JSON and promises: `require-await`, `no-plusplus`, `unicorn/prefer-structured-clone`,
`unicorn/consistent-function-scoping`, `unicorn/no-await-expression-member` and `unicorn/consistent-assert`.
`describe` and `it` are callbacks of their own, so a test may nest five.

## Code a reader follows once

Four limits, one way to write a function and one rule about names keep code readable. They are errors, in the
framework's own code too:

| Rule                        | Refuses                                                                                                            | Instead                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `nube/cognitive-complexity` | A function that costs more than 15 points to follow                                                                | Return early, or give a step a name in a function of its own.              |
| `max-depth`                 | More than 3 nested blocks                                                                                          | Refuse first, then do the work.                                            |
| `max-nested-callbacks`      | More than 3 nested callbacks                                                                                       | Name the inner one.                                                        |
| `max-params`                | More than 4 parameters                                                                                             | One object with named fields.                                              |
| `func-style`                | A `function` declaration that is no generator or overload                                                          | A `const` arrow: `const isSlotHeld = (slot: Slot) => …`.                   |
| `arrow-body-style`          | Braces around a single `return`                                                                                    | The expression alone.                                                      |
| `nube/no-generic-name`      | A declared name made only of words that fit anything: `data`, `item`, `result`, `handle`, `processData`, `newItem` | What it holds or does in the domain: `note`, `page`, `delay`, `listNotes`. |

Points follow Sonar's [Cognitive Complexity](https://www.sonarsource.com/resources/cognitive-complexity/): a
branch, a loop or a `catch` costs one, and one more per level it is nested in; an `else` and each run of `&&` or
`||` cost one. `??` and `?.` cost nothing, and a function inside another is counted on its own. The message says
how many points the function has and which line costs the most. A flat list of checks stays cheap, so
`complexity`, which counts every branch alike, is off.

`nube/no-generic-name` reads what your code declares: variables, parameters, functions, types and file names such
as `utils.ts`. It leaves alone a field another API names, as in `const { data } = useQuery()` or
`{ object: 'note' }`, a pair such as `[key, value]`, and a parameter typed `unknown` or `T`, of which nothing more
is known.

## The rest of the lint preset

The preset is Ultracite's core rules with these changes, each explained beside it in the preset:

- **Definitions keep their order.** `sort-keys` is off: a contract reads in its own order, its input before
  its output.
- **Modules read top-down.** `no-use-before-define`, `no-redeclare` and `import/no-named-as-default` are off, for a
  function defined below the one that calls it and for a value and a type of one name, as `List` is both a schema
  function and its type, with `unicorn/prefer-export-from`, `unicorn/prefer-ternary` and
  `unicorn/no-useless-undefined`.
- **Workers keep their shapes.** `class-methods-use-this` is off for entrypoints and Durable Objects, whose
  methods need not use `this`; `typescript/consistent-type-definitions`, `typescript/no-empty-interface`
  and `typescript/no-empty-object-type` are off for `Env` and the interfaces of Worker entrypoints.
- **Protocol code works with bytes.** `require-unicode-regexp`, `prefer-named-capture-group`,
  `unicorn/prefer-code-point` and `no-bitwise` are off.
- **Some loops are sequential on purpose.** `no-await-in-loop` is off, for paginating a provider or retrying one
  step at a time.
- **Cleanup stays best effort.** `promise/prefer-await-to-then` and `no-empty-function` are off, so cancelling
  a body never masks the original failure; `unicorn/import-style` and
  `unicorn/no-object-as-default-parameter` are off as well, and fetch handlers may be `async`
  (`oxc/no-async-endpoint-handlers`).
- **Route files keep their names.** `unicorn/filename-case` asks for kebab-case, except for a file named by
  its parameter, such as `routes/v1/notes/$noteId.get.ts` or `app/routes/notes/[noteId].tsx`, with or
  without a `.dev` or `.prod` suffix.

Lint leaves out what the project does not write: Ultracite's ignored files (dependencies, builds, coverage,
lockfiles, generated code such as `routeTree.gen.ts`) and `.cloudflare`, `.nube`, `.wrangler`, `.private`,
`.agents`, `.claude`, `.codex`, and what a web app's tools generate: `.tanstack` and `paraglide` folders.

## The format preset

Formatting is Ultracite's, two spaces, semicolons, trailing commas where ES5 allows them and sorted
imports, with three changes: single quotes, lines of 110 characters, and Markdown prose kept as written
(`proseWrap: 'preserve'`). It leaves alone Ultracite's ignored files and `.private`, `.cloudflare`,
`.nube`, `.wrangler`, `dist`, `.agents`, `.claude`, `.codex`, `.tanstack`, `paraglide`, `bun.lock`,
`CLAUDE.md` and `AGENTS.md`.

## Extend a preset

To change a preset, set `vite.lint` or `vite.fmt` in `nube.config.ts` from the preset. Extend the lint preset, and repeat its `ignorePatterns`, which oxlint does not carry through
`extends`; spread the format preset:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import fmt from '@arbol-ai/nube/oxfmt';
import lint from '@arbol-ai/nube/oxlint';
import { bindings } from 'cf/config';
import react from 'ultracite/oxlint/react';

export default defineConfig({
  origin: 'https://notes.example.com',
  env: { NOTES: bindings.kv() },
  compatibilityDate: '2026-10-27',
  vite: {
    // The Nube preset and Ultracite's React rules. oxlint does not carry ignorePatterns through extends.
    lint: {
      extends: [lint, react],
      ignorePatterns: [...lint.ignorePatterns, 'app/generated/**'],
    },
    fmt: { ...fmt, ignorePatterns: [...fmt.ignorePatterns, 'app/generated/**'] },
  },
});
```

To turn a guardrail off for some files, add an override to that `vite.lint`, and say why:

```ts
overrides: [
  {
    // These scripts run in Node, which honors redirect: 'error' and reads its own environment.
    files: ['tools/**'],
    rules: { 'nube/no-fetch-redirect-error': 'off', 'no-restricted-properties': 'off' },
  },
],
```

The `nube` rules run through oxlint's JavaScript plugins, which the preset loads itself.
