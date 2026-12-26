# Package managers, types and Vite Plus

## Pick the right Vite Plus command

Run `vp toolchain` first. Check `node_modules/vite-plus/docs/guide/` for the version in
this checkout. Use the project-local binary. After installing, `node_modules/.bin/vp` and
`node_modules/.bin/vpx` work without a global installation, and so do the project's scripts
through its package manager (`bun run verify`). A compatible global `vp` takes the package
manager from `packageManager`, then `pnpm-workspace.yaml`, then the lockfile.

| Task | Command | What it owns |
| --- | --- | --- |
| Start or inspect a build | `vp dev`, `vp build`, `vp preview` | Local server, production output and local preview respectively |
| Run a local binary | `vp exec nube prepare` | Generated types, route modules, the typed client and bindings. Check the local CLI exists first |
| Run the diagnostic file | `vpx ./.agents/skills/nube/scripts/inspect-project.mjs` | Local file execution. Keep the explicit path so the argument cannot be mistaken for a package |
| Check a file | `vp check routes/v1/notes/index.get.ts` | Built-in format and lint. Use `--fix` for intended edits |
| Check the project | `vp run check` | Starter task including `nube check` before `vp check` |
| Check types | `vp run typecheck` | Starter preparation followed by TypeScript |
| Build after static checks | `vp run verify` | Starter verification sequence. Inspect an existing project's scripts before running |
| Run an eligible suite | `vp test` | Built-in Vitest. Follow [testing](testing.md) before use |
| Inspect workspace tasks | `vp run` or `vp run -r --no-cache typecheck` | Select a task or rerun each workspace type check without cache reuse |

The built-in command and the package task can have the same name. `vp check` alone
cannot prove that a Nube contract is valid. See [task execution](https://viteplus.dev/guide/run)
and [running scripts](https://viteplus.dev/guide/vpx).

## Bootstrap once

Read `packageManager`, `pnpm-workspace.yaml`, the lockfile and `engines` first. Use that package
manager, Bun for a new project, and a supported Node version. Check
`npm view @arbol-ai/nube version` and `npm view create-nube version` when selecting a
release. Keep the pair aligned. Match the starter's Vite Plus core alias, overrides and Cloudflare
plugin peers. Check what actually resolved after installation.

```sh
# New agent-facing API, in a parent directory with the scoped CLI installed
vp exec nube init notebook --no-web
# Existing checkout, without running dependency or project lifecycle hooks
vp install --frozen-lockfile --ignore-scripts
vp exec nube prepare
```

For a new project without an installed CLI, use `bun create nube@<version> notebook <flags>`, which starts a workspace
with the app in `apps/notebook`; inside a workspace, `bun create nube@<version> apps/laboratory` adds an app. pnpm and npm
have the same command. Create the first lockfile with the package manager that created the project. Review
`.dev.vars` handling before scaffolding. Never print the generated development credential.
For an existing project inspect `prepare` before running it after a script-free install.

## Keep commands in package.json

Use native commands directly. A small API with the hook below can use these entries.
Adjust the mode for a named build throughout generation, checking and bundling.

```json
{
  "imports": {
    "#nube/*": "./.nube/*.ts",
    "#lib/*": "./lib/*.ts"
  },
  "scripts": {
    "prepare": "nube prepare && vp config --no-agent",
    "dev": "vp dev",
    "typecheck": "nube prepare && tsc",
    "check": "nube check && vp check",
    "fix": "vp check --fix",
    "build": "vp build",
    "verify": "nube check && vp check && vp run --no-bail --log grouped types-and-build"
  }
}
```

`types-and-build` is a task of `nube.config.ts`, which runs the two slowest steps at once. Each prints its output whole, and a
failure of either fails `verify`, and `deploy` after it:

```ts
vite: {
  run: { tasks: { 'types-and-build': { command: [], dependsOn: ['types', 'build'] }, types: 'tsc' } },
},
```

Keep deployment in the selected delivery workflow. Add `#database` or `#auth` only if a
source module uses the alias. Skip custom `scripts/` wrappers for preparing types, running
lint, generating contracts, installing hooks or deploying. Before retiring a helper, search
workflow commands, package consumers, documentation and scheduled jobs for its callers.

## Install the staged-file hook

1. Import `defineConfig` from `vite-plus`. In that configuration, beside `plugins`, add
   `staged: { '*': 'vp check --fix' }`. Leave `lint` and `fmt` unset for the Nube defaults.
   Keep `oxlint`, `oxfmt` and `ultracite` installed. Missing peers can cause Vite Plus to use
   its own defaults. Remove redundant config files after checking for real exceptions.
2. Use the [packaged hook](../hooks/pre-commit) as the executable `.vite-hooks/pre-commit`.
   New projects already receive this file. For an existing project, review its hooks
   first. If no existing hook owns the path, copy the file and set its executable bit.
   Keep `vp staged` as its only command. Ignore
   `.vite-hooks/_/` and `.vite-plus/`. Inspect `vp hooks status` and any existing hook before
   installing the dispatcher. Preserve existing commit guards. `vp config --no-agent` keeps
   agent instructions intact. Run once after creating the hook or via the reviewed prepare step.
3. Confirm the dispatcher with `vp hooks status` and inspect the resolved
   rules with `vp lint --print-config`. Check for
   `nube/no-fetch-redirect-error`, `nube/throw-error`, `nube/await-access` and `nube/tenant-filter`. When authorized to fix staged files, review the staged
   diff again after `vp staged`. Keep hooks free of tests, network calls and publication.

Vite Plus may load development configuration while checking a production change. Nothing in
preparation, lint or a build contacts the token issuer. Keep runtime secret
reads out of `nube.config.ts`. See [Vite Plus hooks](https://viteplus.dev/guide/commit-hooks).

For a Git root without a pre-commit hook, after reviewing the existing dispatcher:

```sh
mkdir -p .vite-hooks
cp -n .agents/skills/nube/hooks/pre-commit .vite-hooks/pre-commit
chmod +x .vite-hooks/pre-commit
vp config --no-agent
vp hooks status
```

In a workspace keep one dispatcher at the Git root. If it already owns a commit guard,
integrate the staged command there. A nested Worker does not need its own dispatcher.

## Diagnose type generation

- Use TypeScript's strict settings, `module: "preserve"`, `moduleResolution: "bundler"`,
  `isolatedModules`, `verbatimModuleSyntax` and `noEmit`.
  Include `nube.config.ts`, root modules, source folders, `tests` and `.nube/*.ts`. Add
  `@cloudflare/workers-types` and the starter's tooling types. Web projects add DOM libraries,
  `vite/client` for CSS imports, `jsx: "react-jsx"` and `app/`. Follow the installed template
  when upgrading.
- Declare bindings in `env` of `nube.config.ts` using `cf/config`. Run `nube prepare` after
  changing bindings, middleware, context, schemas, permissions or the name of an operation. Check the generated
  `env.d.ts`, `register.d.ts`, `names.d.ts` and the nearest generated route module. Correct the source
  if inference is missing. Avoid shadow interfaces, manual global declarations and casts.
- Keep `.nube/`, `.cloudflare/`, build output, `.dev.vars` and local environment
  files out of Git. A web app's route tree, `app/routeTree.gen.ts`, is written by TanStack
  Router's plugin under `vp dev` and `vp build`. The web starter tracks it, so a
  clean checkout typechecks. After adding a route file, let `vp dev` or `vp build` rewrite it
  before typechecking.

## Contracts

Use `nube check` for descriptions and routes, and `vp lint` for tenant checks. Run TypeScript separately.
Inspect generated permissions and failures. New projects normally need **no tracked
OpenAPI file, generation script or snapshot gate**. Preparation can produce internal artifacts
and the Worker can serve discovery. Consume the typed client directly.

If an SDK or external consumer explicitly uses a versioned snapshot, preserve its
existing check, paths and wire format. Use `nube openapi --check` to compare. Regenerate
only after reviewing the intentional contract change and coordinating the consumer. Remove a
legacy snapshot only after confirming the last reader has migrated.
