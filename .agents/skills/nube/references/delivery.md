# Cloudflare delivery

From the app directory, `bun run dev` starts the local Worker and `bunx cf build --mode production` builds it.
New apps include `cloudflare.config.ts`. To add it to an existing app, follow the
[configuration reference](https://github.com/getarbol/nube/blob/main/docs/reference/configuration.md).
Keep bindings and environment overrides in `nube.config.ts`.

## Deploy with Workers Builds

Workers Builds is the recommended way to deploy a Nube project. Connect the Git repository
to the Worker in the Cloudflare dashboard (**Workers & Pages**, or the Worker's **Settings** >
**Builds** > **Connect**). Workers Builds then checks, builds and deploys each push to the
production branch, keeps the build log beside the Worker and needs no Cloudflare token in
another CI system. Name the Worker after the project's `name`, the package's by default.

| Setting                                              | Value                                                                  |
| ---------------------------------------------------- | ---------------------------------------------------------------------- |
| Production branch                                    | `main`                                                                 |
| Root directory                                       | The app's folder, `apps/laboratory`                                       |
| Build command, of every branch                       | `bun run verify`                                                       |
| Deploy command, of the production branch             | `bunx cf deploy --prebuilt --mode production`                          |
| Preview command, of the others                       | `bun run deploy:preview`                                               |
| **Settings** > **Build** > **Enable Preview Builds** | On once `nube.config.ts` declares `environments.preview`               |

`bun run` and `bunx` run the app's own scripts and pinned `cf`; Workers Builds installs with the committed lockfile. The build command verifies
and builds once and the deploy command uploads exactly that build. `deploy:preview` is
`cf build --mode preview && cf previews deploy --prebuilt`: it builds the branch with what the
[`preview` environment](#previews) states and uploads it. Workers Builds runs Node.js
24 by default, which has no `Temporal`, and Nube refuses to build on it: keep the `.node-version` that a new project has
beside `nube.config.ts`, or set `NODE_VERSION`. Runtime secrets belong to
the Worker or Secrets Store, never to build variables. A project without that environment
keeps Preview builds off, and `vp build` refuses one, so that a branch never builds with production's bindings and issuer.

A deployment that uploads can still fail to answer. End the deploy command with a check of the
Worker's own health, and the build is red when it does not:

```sh
bunx cf deploy --prebuilt --mode production && curl -fsS --retry 4 --retry-all-errors https://notebook.example.com/health
```

`cf deploy` leaves the crons of a Worker whose build has none, and each then fails. In a project that has or had `crons/`, add
`&& bunx nube crons --push` right after `cf deploy`: it leaves the Worker with the crons of the build. First run `bunx nube crons`, which
only reads, and ask the owner about each cron it would take away: one added by hand is not in the build. Never add it to a Preview
command. [Remove the last cron](https://github.com/getarbol/nube/blob/main/docs/guides/background-work.md#remove-the-last-cron)
has the details.

A container adds its image to the deployment. Docker waits 30 seconds for the registry to store each layer, with no setting for more,
and a layer of 100 MB or more, such as a browser, can take longer: `timeout awaiting response headers`. The Worker of a container with
`schedulingPolicy: 'durable-object'` is then not published, and the former version stays. Publish that image apart, when what it runs
changes, and name it by its digest. A release then sends nothing, needs no Docker and replaces no container:

```ts
images: { base: { reference: 'registry.cloudflare.com/<account>/payer-portal@sha256:<digest>' } },
```

Keep GitHub Actions, or the repository's CI, for checks that need no credentials: the starter's
workflow verifies, tests and runs `cf deploy --prebuilt --dry-run`. Pick one deployer per target
and revision: never leave Workers Builds and Actions deploying the same branch to the same
environment. Preserve an existing Wrangler or Actions deployment until its migration is
requested. A guide to a new project does not authorize an infrastructure migration.

Use `nube.config.ts` with `defineConfig`, `bindings` from `cf/config` and one compatibility date.
Keep `name`, `namespace`, existing bindings, exports, routes and storage identities stable.

## Separate environments

| Target                 | Build                                                         | Boundary                                                                   |
| ---------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Local                  | `vp dev`                                                      | Local storage, nonproduction settings and synthetic data                   |
| Local build inspection | `vp preview`                                                  | Review the built app locally. Check what its bindings can reach            |
| Branch                 | `environments.preview` and `vp run deploy:preview`            | Worker Preview, with the data the project chose for it and restricted access |
| Named staging          | Declared environment and matching mode                        | Its own Worker, origin and explicit bindings                               |
| Production             | `vp build --mode production`                                  | Production branch, runtime secrets and reviewed triggers only              |

The build and CLI reject undeclared modes other than production and development.
A build uses production-phase code even for a named mode. Select the actual environment by
mode. Do not decide that a build is production just because `command === 'build'`. Require
an explicit allowed mode and reject missing target settings. Keep the origin, the token
issuer and the audiences aligned through preparation, checking, bundling and upload. Set an
environment's issuer with `environments.<name>.tokens`. Register the exact HTTPS origin and
the app's redirect URI with your identity provider. At runtime the Worker names the origin each
request reached on a Preview and its configured origin on production, so have the provider issue
access tokens whose audience is the URL the client actually calls: `<origin>/mcp` and, for the API, `<origin>/api` by default, for
production and for each Preview URL or custom-domain preview host clients call. The issuer URL is public. Provision
secrets for each runtime independently, as Worker secrets or in Secrets Store.
Review `.nube/permissions.md` and `.nube/errors.json` before publishing.

A named environment's build refuses a shared binding that reaches production's data, and gives
a Preview the Worker's own Durable Objects instead of the deployed ones. The
[bindings guide](https://github.com/getarbol/nube/blob/main/docs/guides/bindings.md#bindings-per-environment)
lists the rules. A secret of the account's Secrets Store and a client certificate are production's too: the
environment declares its own under the same name. The build cannot judge what the environment itself declares, nor the
value of a Worker secret, email and paid providers: review those. A Preview that declares production's own binding
[shares its data on purpose](https://github.com/getarbol/nube/blob/main/docs/guides/staging.md#choose-its-data): do it only when
the project's owner asks, and say what the branch can write.
Named environments need their own triggers. Disable outgoing effects by default in Previews.
A Service Binding targets a deployed Worker. A token for a Preview alone gets 401 there. Try a Preview's API and MCP with an API key or a
machine's token, [which name no address](https://github.com/getarbol/nube/blob/main/docs/guides/staging.md#call-it).
Never broaden production audiences to make a Preview pass. A Preview deploy dry run that reports
`validated: arguments only` establishes only CLI syntax. Inspect the built bindings separately.

## Configure the build commands

First inspect the project's install, lifecycle, check and build commands. The starter's production
path is a frozen install, `vp run verify` and `cf deploy --prebuilt --mode production`: Workers
Builds runs the last two as its build and deploy commands. A CI install can use `--ignore-scripts`
because verification prepares the generated types explicitly.

### Previews

`environments: { preview: {} }` in `nube.config.ts` is enough to start, and a new project has it. Each branch is then a copy of
the Worker at an address of its own, `<branch>-<worker>.<subdomain>.workers.dev`, which Workers Builds
writes in the pull request. State there what a Preview changes: a test issuer in `tokens`, and a binding
of its own for each one the build refuses: it would reach production's data, or it is a KV, a D1 or an R2 that names no store, which
`cf previews deploy` would leave out without a word.

```sh
vp build --mode preview && vp exec cf previews deploy --prebuilt
```

- `--mode preview` is all a Preview build needs. `cf deploy` refuses what it builds, so a Preview never
  replaces production.
- Build before `cf previews deploy`, and keep `--prebuilt`: `cf` cannot build a web app of TanStack Router by itself.
- `CLOUDFLARE_PREVIEW_BUILD=true` in a build's environment gives every command that names no `--mode` the
  same one, so `CLOUDFLARE_PREVIEW_BUILD=true bun run verify` checks and builds the Preview at once. Where Previews have
  a build command of their own, use it with `bunx cf previews deploy --prebuilt` as the Preview command: each branch builds once.
- Once `environments.preview` is declared, production's deployment turns on the Worker's `workers.dev` Preview URLs. Set
  `previewUrls: false` when Previews are served from a custom domain alone.
- `cf previews deploy --dry-run` checks only its arguments. Read what was built instead:
  `.cloudflare/output/v1/config.json` says `"isPreview": true`, and
  `.cloudflare/output/v1/workers/default/worker.config.json` lists the bindings and no domain or route.

Include the project's existing UI checks and preparation when applicable. A project can route
these steps through a mode-aware `verify` command. Preview identifiers can come from the
branch. Confirm the exact target and allowed domain. Restrict untrusted builds from secrets.
`environments.preview` states no `origin`, and the build refuses one: Workers Builds injects no
deployment URL and every Preview has its own. OAuth metadata, OpenAPI `servers`, MCP resources, the
web app's OAuth redirect URIs and the audience a token must carry all follow the origin the request
reached, as above. Production, and an environment that states its own `origin`, keep their
configured origin whatever host a request names, because a Service Binding's caller writes the host
and Service Bindings reach only deployed Workers.
Check [Preview isolation](https://developers.cloudflare.com/workers/previews/resources/)
and [Preview configuration](https://developers.cloudflare.com/workers/previews/configuration/).
A [Version URL](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
can use that version's live bindings. It provides no separate data boundary.

## Gates and rollback

- Respect the repository's controls in every build path, reusable jobs included.
- Discover Cloudflare account commands with `cf cli search` using an anonymous description,
  then inspect the selected help or schema. Check account, Worker, mode and change scope.
  A local build, a dry run, an uploaded version and a live deployment prove different things.
- For an authorized release record the previous working versions and binding targets. Apply
  compatible schema changes before dependents. Publish a new owner capability before consumers.
  To remove one, migrate its consumers first. Keep data and receipt formats backward compatible.
- Verify the deployment record, active version and traffic, then a safe health endpoint if
  authorized. Check scheduled work and error rates without exposing payloads. For rollback,
  halt unsafe traffic, restore compatible versions and reconcile pending effects, grants and
  migrations. Restoring code does not undo data writes or revoke issued credentials.

See [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/),
[its configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/),
[cf in CI](https://developers.cloudflare.com/cf/ci/) and
[Preview examples](https://developers.cloudflare.com/workers/previews/examples/).
