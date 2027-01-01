# Local development and verification

From the generated workspace root, `bun run dev` starts its only app. When there are several, pass its folder to
`bunx nube dev apps/<name>` in scripts. A root-level `nube check --json` returns the paths and argument arrays
for checking each app. To inspect a live MCP tool, follow the Inspector command the dev server prints.

## Pick a safe level first

Read the project's instructions, Vite config, hooks, package commands and invoked scripts.
Where a run needs explicit approval, keep it separate. Use synthetic tenants and records. A loopback address alone does not
isolate a remote binding.

## Prepare a checkout

From the Worker root, use its package manager and a supported Node version. Inspect the current checkout
without running project code with `node .agents/skills/nube/scripts/inspect-project.mjs`.
For a starter with a lockfile and Vite Plus available, use this static path.

```sh
vp install --frozen-lockfile --ignore-scripts
vp exec nube prepare
vp exec tsc --noEmit
vp exec nube check --json
bun fmt --check
bun lint
vp build
```

Use the reviewed `vp run verify` when it covers the same work and any project-specific
generation. For a UI project include its own UI checks. Inspect the generated Worker,
`.nube/permissions.md`, `.nube/errors.json` and the project's generated client.
Verify that the binding names and mode match the target. A successful build cannot
demonstrate an authenticated request or a database migration.

Use [Bun tests](testing.md) for contract and unit tests. Starter verification includes the suite.

For local commits inspect `vp hooks status`. Script-free installs skip
`prepare`. Preserve existing guards, install the reviewed dispatcher and inspect the staged
diff after fixes. Use `vp staged --verbose` only when edits to staged files
are intended. See [hooks and commands](toolchain.md).

## Exercise locally when authorized

1. Choose nonproduction settings and review every binding for remote access. Use a local
   database or disposable branch and synthetic fixtures. Disable real email, provider calls,
   paid challenges, model spending and outgoing jobs. Keep sensitive keys out of Vite,
   browser bundles and shell history. Follow [Cloudflare local development](https://developers.cloudflare.com/workers/development-testing/).
2. Use `vp dev`. Read the loopback URL Vite prints, and the Local Explorer's beside it, which has traces, logs, a button
   for each cron and the data of every local store. Do not assume a fixed port or
   expose the dev server through a public tunnel. Confirm the configured health path.
   Restart after changing bindings. Inspect generated route metadata for the exact base path.
3. For the unmodified starter, the local-only development bearer lives in ignored
   `.dev.vars` as `DEVELOPMENT_TOKEN`; the first `vp dev` of a clone writes it. The web starter's app sends the same value from
   ignored `.env.development.local`. Keep it in the local client and avoid printing it or
   pasting it into a command. If disabled, leave it disabled. Use an authorized
   nonproduction issuer to check sign-in, scopes, expiry and revocation. A development
   bearer cannot prove those decisions.
4. With a local client, request `GET /api/v1/greetings?q=hello` on the starter. Look for
   the declared data and pagination fields. For a protected feature compare two synthetic
   organizations with similar records: `tokens.development: { organizationId: 'org_2' }` acts in another one. An
   inaccessible item must disclose no foreign data.
5. Connect an MCP client to the configured local `/mcp`. Complete initialization, inspect
   `tools/list` and call a harmless read. Verify the tool name, allowed inputs and result
   against the HTTP contract. Check a caller without the grant. Avoid writes and costly
   lookups. For the browser, confirm the loader, action controls and cache after switching
   organizations.
6. Stop the dev server. Remove only disposable state created for the exercise. Record the
   exact build mode, evidence and limitations, without sensitive request or response data.

## Diagnose the first broken boundary

| Symptom | Inspect first |
| --- | --- |
| Editor cannot infer `db`, `Env` or `note` | Generated declarations, TS includes and the closest middleware import after preparation |
| A scope is refused at build | Installed version, the `<namespace>:<resource>:<action>` form, the project's `namespace` and `externalScopes` |
| 401 versus 403 | The reason in the request's line: for 401 the claim that is wrong (`iss`, `aud`, `exp`), `signature`, `caller`, `opaque` or `missing`; for 403 `scope` or `credential`, else actor kind, tenant and resource policy |
| 503 `UPSTREAM_UNAVAILABLE` at admission | The error in the log. The issuer's metadata and `jwks_uri` are reachable over HTTPS and the metadata names the same issuer. Otherwise set `tokens.jwksUri` |
| `vp dev` asks for a Cloudflare login | A binding that only runs on Cloudflare, such as Workers AI. Log in, or set `remoteBindings: false` |
| `env.X` says a Preview has none | A Worker Preview has no Workflows and consumes no queue. Use an environment such as `staging` |
| Missing MCP tool | Route exposure, standalone discovery inputs, generated transport, caller permissions and tool name |
| A check asks for credentials | Preparation, checks, lint and build never contact the issuer. Find the project script that does. Never fix it by putting an administrative key in CI |
| Build uses stale code | Confirm the resolved package, regenerate the correct mode and inspect Vite Plus cache inputs |
| Hooks did not run | Repository root, dispatcher status, script-free installation and tracked hook path |

## Verify a framework change

Build the scoped package and its starter using the repository's reviewed verification
command. Where caching hides a source change, use `vp run -r --no-cache build` and
`vp run -r --no-cache typecheck` in the framework workspace. Pack from the package
directory into a temporary path. Install that archive in a disposable starter and an
existing project. Check generated types, hooks, permission semantics and tool discovery
for both the previous and current declaration forms. Confirm every skill link and
reference resolves. Keep local archives and file dependencies out of the committed lockfile.
