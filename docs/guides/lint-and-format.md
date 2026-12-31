# Lint and format

New projects use Bun 1.5 or later. Run `bun run check` for the contract,
`bun fmt --check` and `bun lint`. Run `bun run fix` to apply lint fixes and format the source.
`bun run verify` also checks the types, runs the tests and builds the Worker and browser.

The project's `bunfig.toml` is the only configuration: `[fmt]` for the format and `[lint]` for the rules. Bun runs its own
rules natively and loads one plugin, `@arbol-ai/nube/lint-plugin`, with what only Nube can check. TypeScript checks types separately.
The Vite+ pre-commit dispatcher runs `bun lint --fix` and `bun fmt` on staged files.
Projects that configure Nube by hand receive the same staged commands. With the peers of the deprecated presets installed,
`defineConfig` keeps the Vite+ staged command unless the project sets its own. Use `vp hooks status` to inspect the dispatcher.

## The guardrails

Each guardrail stops a mistake type checking cannot see, and its message says what to do instead:

| Rule                            | Refuses                                                                  | Because                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `nube/no-fetch-redirect-error`  | `redirect: 'error'` in any object literal                                | A Worker's `fetch` throws on it before it sends the request. Use `redirect: 'manual'` and refuse a `3xx` answer yourself.            |
| `no-restricted-properties`      | `process.env`                                                            | A Worker reads its configuration from its `env` bindings, and secrets from Secrets Store (`await env.NAME.get()`).                   |
| `no-restricted-imports`         | `zod`                                                                    | Nube schemas are TypeBox: `t` from `@arbol-ai/nube`, or from `@arbol-ai/nube/schemas` in a browser.                                  |
| `no-restricted-imports`         | `hono`, `elysia`                                                         | Nube serves HTTP and MCP from one definition, and a second router splits the contract. Plain routes and the fallback serve the rest. |
| `nube/throw-error`              | A bare or returned `errors.X()`                                          | Building an error stops nothing: alone, the handler goes on, and returned it is an output. Write `throw errors.X()`.                 |
| `nube/await-access`             | An `access.check(…)`, or any other verb of `access`, that nothing awaits | A promise is always true, so `if (!access.check(…))` refuses nobody. Write `await`, or keep the promise and await it later.          |
| `nube/tenant-filter`            | A tenant table queried without `organizationId` in `where`               | A table with an `organizationId` column holds every tenant's rows. Filter on the verified organization.                              |
| `nube/tenant-input`             | `input.organizationId` in a tenant predicate                             | The caller chooses its input. Use `auth.organizationId`.                                                                             |
| `nube/no-generated-description` | The description `nube gen` writes                                        | It describes nothing yet. Write what the operation does for its caller.                                                              |

The tenant rules find the tables with an `organizationId` column in the `database/` folder beside the
nearest `package.json`; name them yourself with `settings: { nube: { tenantTables: ['notes'] } }` when
they live elsewhere. They recognize Drizzle's `select().from()`, `update()`, `delete()` and
`query.<table>.findFirst|findMany()`, and leave joins and raw SQL to a person. The
[agent hooks](../../.agents/skills/nube/references/agent-hooks.md) run these rules while an agent edits.

Code that runs in Node rather than in a Worker may use `redirect: 'error'` and `process.env`, and may read
every tenant's rows: tests
(`tests/`, `*.test.ts`, `*.spec.ts`), `scripts/` and configuration files (`*.config.ts`), so
`nube.config.ts` can read an id from the environment. Tests also relax a few rules that fight assertions
on JSON and promises: `require-await`, `nube/no-unknown-cast`, the `no-unsafe-*` rules,
`unicorn/consistent-function-scoping` and `unicorn/consistent-assert`.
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
| `func-style`                | `function`, declared or not, except in a generator                                                                              | A `const` arrow: `const isSlotHeld = (slot: Slot) => …`.                   |
| `arrow-body-style`          | Braces around a single `return`                                                                                                 | The expression alone.                                                      |
| `nube/no-generic-name`      | A declared name made only of words that fit anything: `data`, `item`, `result`, `handle`, `processData`, `fetchData`, `newItem` | What it holds or does in the domain: `note`, `page`, `delay`, `listNotes`. |

Points follow Sonar's [Cognitive Complexity](https://www.sonarsource.com/resources/cognitive-complexity/): a
branch, a loop or a `catch` costs one, and one more per level it is nested in; an `else` and each run of `&&` or
`||` cost one. `??` and `?.` cost nothing, and a function inside another is counted on its own. The message says
how many points the function has and which line costs the most. A flat list of checks stays cheap, so
`complexity`, which counts every branch alike, is off.

`nube/no-legacy-syntax` completes `func-style`, which reads declarations alone: a function that reads `this` is a method, and a
generator is `const pages = async function* () { … }`.

`nube/no-generic-name` reads what your code declares: variables, parameters, functions, types and file names such
as `utils.ts`. It leaves alone a field another API names, as in `const { data } = useQuery()` or
`{ object: 'note' }`, a pair such as `[key, value]`, a parameter typed `unknown` or `T`, of which nothing more
is known, and `fetch`, the platform's own.

## Nothing that a newer version replaced

Workers and Bun have all of ES2026, so what it replaced is an error, and its message says what to write:

| Rule                                                                               | Refuses                                                                                                                     | Instead                                                                                                |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `nube/no-legacy-syntax`                                                            | `function` outside a generator, `.prototype`, `new Promise`, `for in`, `enum`, `export =`, `private` and `public`           | An arrow or a method, a class, `Promise.withResolvers()`, `Object.entries`, a union, `export`, `#name` |
| `nube/no-legacy-api`                                                               | `new Date()`, `Date.now()`, `Buffer`, `btoa`, `atob`                                                                        | `Temporal`, and `Uint8Array` with `toBase64()` and `fromBase64()`                                      |
| `nube/no-unknown-cast`                                                             | `as unknown as`                                                                                                             | The right type, or a schema that checks the value                                                      |
| `no-restricted-imports`                                                            | `axios`, `node-fetch`, `moment`, `dayjs`, `luxon`, `date-fns`, `lodash`, `uuid`, and `forwardRef` and `useContext` of React | `fetch`, `Temporal`, the methods of arrays and objects, `defineId`, `ref` as a prop and `use`          |
| `no-var`, `prefer-object-spread`, `prefer-object-has-own`, `prefer-optional-chain` | `var`, `Object.assign({}, …)`, `hasOwnProperty`, `note && note.title`                                                       | `const`, `{ ...note }`, `Object.hasOwn`, `note?.title`                                                 |
| `require-unicode-regexp`                                                           | An expression without the `v` flag                                                                                          | `/^note_[a-z]+$/v`                                                                                     |
| `promise/prefer-await-to-then`, `bun/prefer-timeout-signal`                        | `.then()`, `.catch()`, a timer that aborts                                                                                  | `await`, `AbortSignal.timeout(5000)`                                                                   |
| `unicorn/no-array-for-each`, `unicorn/no-array-reduce`                             | `forEach`, `reduce`                                                                                                         | `for (const note of notes)`, `map`, `Object.groupBy`                                                   |
| `react/function-component-definition`, `react/prefer-function-component`           | A component that is a `function` or a class                                                                                 | A `const` arrow. A class stays only for an error boundary                                              |

A library that asks for a `Date` takes `new Date(instant.epochMilliseconds)`, which passes. In `app/`, `nube/no-legacy-api` is off:
a page runs in the browser of whoever opens it, and Vite adds no `Temporal` where it is missing.
A `pattern` of a schema is read with the `u` flag, as JSON Schema says, so write it without what only `v` has.

Two rules stay off because they were wrong more often than right. `no-unnecessary-boolean-literal-compare` turns `=== true` into a
condition, and a setting written as the text `'false'` then passes. `no-await-in-loop` refuses pages and retries, which go one
after another on purpose.

## What only the types show

Bun reads the types of the project for these, which takes a second or two more. They need what `nube prepare` generates, which
`bun run check` does first:

| Rule                                             | Refuses                                                         | Instead                                                               |
| ------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `@typescript-eslint/no-floating-promises`        | A promise that nobody waits for                                 | `await` it, return it or give it to `ctx.waitUntil`.                  |
| `@typescript-eslint/no-misused-promises`         | A promise used as a condition, or spread                        | `await` it first.                                                     |
| `@typescript-eslint/await-thenable`              | An `await` of what is no promise                                | Remove it.                                                            |
| `@typescript-eslint/switch-exhaustiveness-check` | A `switch` over a union that misses a case and has no `default` | Handle the case.                                                      |
| `@typescript-eslint/only-throw-error`            | Throwing what is no error                                       | An `Error`. TanStack Router's `redirect()` and `notFound()` are fine. |
| `@typescript-eslint/no-deprecated`               | What its library is about to remove                             | What its message names.                                               |
| `@typescript-eslint/no-unsafe-*`                 | An `any` that is assigned, passed, called, read or returned     | Its type, or `unknown` and a schema. `JSON.parse` answers `any`.      |
| `@typescript-eslint/no-base-to-string`           | An object in a text, which reads `[object Object]`              | The field that you mean.                                              |
| `@typescript-eslint/prefer-nullish-coalescing`   | `\|\|` where only `null` and `undefined` are missing            | `??`, which keeps a `0`.                                              |

The rules that ask for `readonly` parameters or strict conditions are off: on four services they reported hundreds of lines
that were right.

## The rest of the rules

`[lint.categories]` turns on five of Bun's groups, `correctness`, `suspicious`, `pedantic`, `perf` and `style`, as errors: no rule is a warning. `[lint.rules]`
adds a few by name and turns off what those groups ask and Nube code does not. `flavor = "eslint"` asks for Bun's own rules: a
project with `vite-plus` in its `package.json` gets the defaults of oxlint without it.

- **Modules read top-down.** `no-redeclare` and `import/no-named-as-default` are off, for a value and a type of one name, as
  `List` is both a schema function and its type.
- **Fetch handlers may be `async`.** `oxc/no-async-endpoint-handlers` is off: it is about Express.
- **A size is not a fault.** `max-lines`, `max-lines-per-function` and `import/max-dependencies` are off: the cognitive
  measure says when a function is hard to follow.
- **Route files keep their names.** `unicorn/filename-case` asks for kebab-case, except for a file named by its parameter,
  such as `routes/v1/notes/$noteId.get.ts` or `app/routes/notes/[noteId].tsx`, with or without a `.dev` or `.prod` suffix.

Bun leaves out `node_modules` and what `.gitignore` names, such as `dist`, `.nube` and `.wrangler`. `ignorePatterns` adds what is
committed and nobody writes by hand: `.agents`, `.claude`, `.codex`, `*.gen.ts`, `worker-configuration.d.ts` and `paraglide`.

## The format

`[fmt]` states only what differs from Bun's defaults: lines of 110 characters and single quotes. It sorts imports, the keys and
scripts of `package.json`, and Tailwind classes, including strings passed to `cn()`. It also formats what JSDoc holds: its lines,
its tags and the code of each `@example`. The starter pins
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

## Move from the presets

`@arbol-ai/nube/oxlint` and `@arbol-ai/nube/oxfmt` are deprecated. They work as they did, with their own rules and a warning, and the
next major version removes them. In a project that has them:

1. Copy the configuration: `cp node_modules/@arbol-ai/nube/templates/project/bunfig.toml.template bunfig.toml`. Keep what the
   project's own `bunfig.toml` said.
2. Delete `oxlint.config.ts` and `oxfmt.config.ts`, and in `nube.config.ts` the imports of the presets with `vite.lint` and `vite.fmt`.
   Write the project's own rules in `bunfig.toml`.
3. Remove `oxlint`, `oxfmt` and `ultracite` from `package.json`, and write `bun fmt --check` and `bun lint` where a script says `vp check`,
   `vp lint` or `vp fmt`. Without a preset those run the defaults of Vite+, with no rule of Nube.
4. Run `bun lint --fix`, then `bun fmt`, and correct what is left.
