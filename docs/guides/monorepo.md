# Keep every app in one repository

`bun create nube acme` starts a [Bun](https://bun.sh) workspace that [Vite+](https://viteplus.dev/guide/monorepo) runs.
Each app is one Cloudflare Worker, and what they all need is declared once, at the root:

```text
acme/
  package.json          workspaces, the tools and their versions
  vite.config.ts        one lint and one format, for every app and package
  .github/  .vite-hooks/  AGENTS.md
  apps/
    acme/               a Worker: nube.config.ts, routes/, crons/, app/ …
    billing/            another one
  packages/
    contracts/          types and pure functions that apps share
```

An app has its own `nube.config.ts`, name, scopes, bindings and deployment. Nothing in it depends on where the
repository is, so a project made with `--no-monorepo` moves into `apps/` as it is.

## Add an app

Create it inside the workspace, and it joins:

```sh
bun create nube apps/laboratory
bun install
```

It gets the app's files alone: the tools, the hooks, the lint and CI are already at the root. A folder that no
`workspaces` glob names is refused.

## Run and check

| From the root               | Does                                                               |
| --------------------------- | ------------------------------------------------------------------ |
| `vp dev`                    | Starts the app, or asks which one when there are several           |
| `vp -C apps/laboratory dev` | Starts that one                                                    |
| `vp run -r --parallel dev`  | Starts all of them                                                 |
| `vp run verify`             | Lints and formats once, then checks the types and builds every app |
| `vp run test`               | Every app's tests                                                  |

`verify` runs several apps at once, prints the output of each step whole and goes on after a failure, so one run says all that is
wrong. `vp run --cache verify` repeats only the steps whose files changed since they passed, so an app nobody touched is not
checked again.

## Call one app from another

Bind the other Worker and call it. Under `vp dev` the two servers find each other, so run both:

```ts
// apps/clinic/nube.config.ts
env: { SHIPPING: bindings.worker({ worker: 'shipping', exportName: 'Quotes' }) },
```

`Quotes` is a class of `apps/shipping/entrypoints/quotes.ts`. Its methods are typed by an interface the two apps share,
[as the examples do](../../examples/README.md); see [other Workers](bindings.md#other-workers). An app never imports
another app: it would bundle its code, and its bindings are not there.

## Share code

A package of `packages/` holds types, schemas and pure functions, with an `exports` map and no build:

```json
{
  "name": "@acme/contracts",
  "private": true,
  "type": "module",
  "exports": { ".": "./index.ts" }
}
```

An app names it as `"@acme/contracts": "workspace:*"`. Vite bundles its source with the app that uses it.

## Deploy

Connect the repository to each Worker with [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/#monorepos),
one connection per app:

- **Root directory**: `apps/laboratory`
- **Build command**: `bun run verify`
- **Deploy command**: `bunx cf deploy --prebuilt --mode production`
- **Preview command**: `bun run deploy:preview`, with **Enable Preview Builds** on
- **Build watch paths**: `apps/laboratory/*`, `packages/*` and `bun.lock`, so a push builds only what it changed

## Other package managers

`pnpm create nube` and `npm create nube@latest` create the same workspace for theirs: pnpm lists its folders in
`pnpm-workspace.yaml`, which it needs for its own settings too.
