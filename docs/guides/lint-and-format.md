# Lint and format

New projects use Bun 1.5 or later and the Nube presets. Run `bun run check` for the contract,
`bun fmt --check` and `bun lint`. Run `bun run fix` to apply lint fixes and format the source.
`bun run verify` also checks the types, runs the tests and builds the Worker and browser.

The project's `bunfig.toml` is the only configuration: `[fmt]` for the format and `[lint]` for the rules. Bun runs its own
rules natively and loads one plugin, `@arbol-ai/nube/lint-plugin`, with what only Nube can check. TypeScript checks types separately.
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

| Rule                        | Refuses                                                                                                            | Instead                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `nube/cognitive-complexity` | A function that costs more than 15 points to follow                                                                | Return early, or give a step a name in a function of its own.                                                      |
| `max-depth`                 | More than 3 nested blocks                                                                                          | Refuse first, then do the work.                                                                                    |
| `max-nested-callbacks`      | More than 3 nested callbacks                                                                                       | Name the inner one.                                                                                                |
| `max-params`                | More than 4 parameters                                                                                             | One object with named fields.                                                                                      |
| `func-style`                | A `function` declaration                                                                                           | A `const` arrow: `const isSlotHeld = (slot: Slot) => …`.                                                           |
| `no-restricted-syntax`      | Any other `function`                                                                                               | A `const` arrow, or a method when it reads `this`. A generator keeps it: `const pages = async function* () { … }`. |
| `arrow-body-style`          | Braces around a single `return`                                                                                    | The expression alone.                                                                                              |
| `nube/no-generic-name`      | A declared name made only of words that fit anything: `data`, `item`, `result`, `handle`, `processData`, `newItem` | What it holds or does in the domain: `note`, `page`, `delay`, `listNotes`.                                         |

Points follow Sonar's [Cognitive Complexity](https://www.sonarsource.com/resources/cognitive-complexity/): a
branch, a loop or a `catch` costs one, and one more per level it is nested in; an `else` and each run of `&&` or
`||` cost one. `??` and `?.` cost nothing, and a function inside another is counted on its own. The message says
how many points the function has and which line costs the most. A flat list of checks stays cheap, so
`complexity`, which counts every branch alike, is off.

`nube/no-generic-name` reads what your code declares: variables, parameters, functions, types and file names such
as `utils.ts`. It leaves alone a field another API names, as in `const { data } = useQuery()` or
`{ object: 'note' }`, a pair such as `[key, value]`, and a parameter typed `unknown` or `T`, of which nothing more
is known.

## What only the types show

Bun reads the types of the project for these, which takes a second or two more:

| Rule                                             | Refuses                                                         | Instead                                                               |
| ------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `@typescript-eslint/no-floating-promises`        | A promise that nobody waits for                                 | `await` it, return it or give it to `ctx.waitUntil`.                  |
| `@typescript-eslint/no-misused-promises`         | A promise used as a condition, or spread                        | `await` it first.                                                     |
| `@typescript-eslint/await-thenable`              | An `await` of what is no promise                                | Remove it.                                                            |
| `@typescript-eslint/switch-exhaustiveness-check` | A `switch` over a union that misses a case and has no `default` | Handle the case.                                                      |
| `@typescript-eslint/only-throw-error`            | Throwing what is no error                                       | An `Error`. TanStack Router's `redirect()` and `notFound()` are fine. |
| `@typescript-eslint/no-deprecated` (warning)     | What its library is about to remove                             | What its message names.                                               |
| `no-restricted-syntax`                           | `as unknown as`                                                 | The right type, or a schema that checks the value.                    |

The rules against `any` that arrives from elsewhere (`no-unsafe-*`), and those that ask for `readonly` parameters, strict
conditions or `return await`, are off: on four services they reported hundreds of lines, more than anybody would correct.

## The rest of the rules

`[lint.categories]` turns on four of Bun's groups, `correctness`, `suspicious`, `pedantic` and `perf`, as errors. `[lint.rules]`
adds a few by name and turns off what those groups ask and Nube code does not. `flavor = "eslint"` asks for Bun's own rules: a
project with `vite-plus` in its `package.json` gets the defaults of oxlint without it.

- **Modules read top-down.** `no-redeclare` and `import/no-named-as-default` are off, for a value and a type of one name, as
  `List` is both a schema function and its type.
- **Some loops are sequential on purpose.** `no-await-in-loop` is off, for paginating a provider or retrying one step at a time.
- **Protocol code works with bytes.** `require-unicode-regexp` and `unicorn/prefer-code-point` are off.
- **Fetch handlers may be `async`.** `oxc/no-async-endpoint-handlers` is off: it is about Express.
- **A size is not a fault.** `max-lines`, `max-lines-per-function` and `import/max-dependencies` are off: the cognitive
  measure says when a function is hard to follow.
- **Route files keep their names.** `unicorn/filename-case` asks for kebab-case, except for a file named by its parameter,
  such as `routes/v1/notes/$noteId.get.ts` or `app/routes/notes/[noteId].tsx`, with or without a `.dev` or `.prod` suffix.

Bun leaves out `node_modules` and what `.gitignore` names, such as `dist`, `.nube` and `.wrangler`. `ignorePatterns` adds what is
committed and nobody writes by hand: `.agents`, `.claude`, `.codex`, `*.gen.ts`, `worker-configuration.d.ts` and `paraglide`.

## The format

`[fmt]` states only what differs from Bun's defaults: lines of 110 characters, single quotes, trailing commas where ES5 allows
them, and sorted imports, `package.json` keys and Tailwind classes, including strings passed to `cn()`. The starter pins
`tailwindcss` so Bun can read its class order. `AGENTS.md`, `CLAUDE.md` and `openapi*.json` are left as they are.

## Change a rule

Edit `bunfig.toml`. A rule is `"off"`, `"warn"` or `"error"`, or a list with its options, and `[[lint.overrides]]` changes it for
some files. `bun lint --explain <rule>` says what a rule asks, and Bun refuses a name it does not know:

```toml
[lint.rules]
no-console = "error"

[[lint.overrides]]
files = ["scripts/**"]
rules = { no-console = "off" }
```

Existing Vite+ projects can still import the `@arbol-ai/nube/oxlint` and `@arbol-ai/nube/oxfmt` presets, which keep their own rules.
