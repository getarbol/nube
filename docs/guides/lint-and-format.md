# Lint and format

New projects use Bun 1.5 or later and the Nube presets. Run `bun run check` for the contract,
`bun fmt --check` and `bun lint`. Run `bun run fix` to apply lint fixes and format the source.
`bun run verify` also checks the types, runs the tests and builds the Worker and browser.

The starter's `bunfig.toml` contains the formatting policy, the lint plugin families and the test preload.
Its `bunfig.toml` selects `bun-lint.json`, the project's portable rule configuration. Bun runs the Nube rules
and JSDoc checks with the project's installed JavaScript plugins. TypeScript checks types separately.
The Vite+ pre-commit dispatcher runs `bun lint --fix` and `bun fmt` on staged files.
Projects that configure Nube by hand receive the same staged commands. With the legacy preset peers installed,
`defineConfig` keeps the Vite+ staged command unless the project sets its own. Use `vp hooks status` to inspect the dispatcher.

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

| Rule                        | Refuses                                                                                                                         | Instead                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `nube/cognitive-complexity` | A function that costs more than 15 points to follow                                                                             | Return early, or give a step a name in a function of its own.              |
| `max-depth`                 | More than 3 nested blocks                                                                                                       | Refuse first, then do the work.                                            |
| `max-nested-callbacks`      | More than 3 nested callbacks                                                                                                    | Name the inner one.                                                        |
| `max-params`                | More than 4 parameters                                                                                                          | One object with named fields.                                              |
| `func-style`                | A `function` declaration that is no generator or overload                                                                       | A `const` arrow: `const isSlotHeld = (slot: Slot) => …`.                   |
| `arrow-body-style`          | Braces around a single `return`                                                                                                 | The expression alone.                                                      |
| `nube/no-generic-name`      | A declared name made only of words that fit anything: `data`, `item`, `result`, `handle`, `processData`, `fetchData`, `newItem` | What it holds or does in the domain: `note`, `page`, `delay`, `listNotes`. |

Points follow Sonar's [Cognitive Complexity](https://www.sonarsource.com/resources/cognitive-complexity/): a
branch, a loop or a `catch` costs one, and one more per level it is nested in; an `else` and each run of `&&` or
`||` cost one. `??` and `?.` cost nothing, and a function inside another is counted on its own. The message says
how many points the function has and which line costs the most. A flat list of checks stays cheap, so
`complexity`, which counts every branch alike, is off.

`nube/no-generic-name` reads what your code declares: variables, parameters, functions, types and file names such
as `utils.ts`. It leaves alone a field another API names, as in `const { data } = useQuery()` or
`{ object: 'note' }`, a pair such as `[key, value]`, a parameter typed `unknown` or `T`, of which nothing more
is known, and `fetch`, the platform's own.

## The rest of the lint preset

The preset is Ultracite's core rules with these changes, described below:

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
imports and Tailwind classes, including strings passed to `cn()`. The starter pins `tailwindcss` so Bun can read
its class order. The preset makes three changes: single quotes, lines of 110 characters, and Markdown prose kept as written
(`proseWrap: 'preserve'`). It leaves alone Ultracite's ignored files and `.private`, `.cloudflare`,
`.nube`, `.wrangler`, `dist`, `.agents`, `.claude`, `.codex`, `.tanstack`, `paraglide`, `bun.lock`,
`CLAUDE.md` and `AGENTS.md`.

## Extend the lint preset

Keep `nube.config.ts` for Worker options and Vite plugins. Edit the project's `bun-lint.json` to change a rule or override for specific files.
The template includes the core syntax rules and the generated project's licenses folder carries their upstream notice. The Nube rules
load from the installed `@arbol-ai/nube/lint-plugin` package entry.
Existing Vite+ consumers can still import the `@arbol-ai/nube/oxlint` and `@arbol-ai/nube/oxfmt` presets.
