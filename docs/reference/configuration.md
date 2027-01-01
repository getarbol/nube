# Configuration

`nube.config.ts` configures a project: its application, the Cloudflare Worker that serves it and its tools.

```ts
import { defineConfig } from '@arbol-ai/nube/config';

export default defineConfig({
  origin: 'https://notebook.example.com',
  compatibilityDate: '2026-12-21',
  tokens: { issuer: 'https://auth.example.com' },
});
```

`vite.config.ts` holds one line and never changes. Vite+ looks for its configuration under that name:

```ts
export { default } from './nube.config';
```

The Cloudflare CLI reads `cloudflare.config.ts`. New projects include the following file. Add it alongside
`nube.config.ts` in an existing project to run `cf dev`, `cf build --mode production` and `cf build --mode preview`
from the app directory. Cloudflare delegates the dev server and bundle to the same Vite plugins as `vp dev` and
`vp build`. Declare the Worker and its bindings once in `nube.config.ts`.

```ts
import { cloudflareConfig } from '@arbol-ai/nube/config';

export default cloudflareConfig(import.meta.dirname);
```

`defineConfig` takes the application's options below and, beside them, the Worker's settings as Cloudflare's
`WorkerConfig` names them: `compatibilityDate`, `compatibilityFlags`, `triggers`, `domains`, `observability`,
`assets` and the rest. Nube owns the Worker's entry and adds `nodejs_compat`.

## The service

| Option           | Default                                      | What it sets                                                                                                                                                                                                                                                                |
| ---------------- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `origin`         | Required                                     | Production's HTTPS origin: where it is hosted, and what OpenAPI, MCP, OAuth discovery, the web app's OAuth redirect URIs and token audiences name. A Worker Preview, an environment apart at a `workers.dev` host and `vp dev` name the origin each request reached instead |
| `name`           | The package's name without its scope         | The Worker's, the MCP server's and the scopes' name                                                                                                                                                                                                                         |
| `namespace`      | `name`                                       | The prefix of the project's own scopes                                                                                                                                                                                                                                      |
| `externalScopes` | None                                         | Exact scopes of other services that a route may require                                                                                                                                                                                                                     |
| `title`          | `name`                                       | The human name OpenAPI, the MCP server and OAuth discovery show                                                                                                                                                                                                             |
| `description`    | None                                         | A sentence or two OpenAPI publishes as `info.description`                                                                                                                                                                                                                   |
| `version`        | The package's version                        | The version OpenAPI, the MCP server and `/health` report                                                                                                                                                                                                                    |
| `icon`           | A web app's `public/favicon.svg`, png or ico | The icon MCP clients show; a path on the origin or an HTTPS URL; `false` names none                                                                                                                                                                                         |
| `groups`         | The first path segment after the version     | Each group's description, `{ Notes: "The notes of the caller's organization." }`                                                                                                                                                                                            |
| `resourceNames`  | `false`                                      | `true` [names operations by resource](../guides/api-first.md#name-operations-by-resource) in OpenAPI and in the web client: `notes.versions.get`                                                                                                                            |
| `problemTypes`   | `urn:nube:problem:…`                         | What the [`type` of a problem](wire-formats.md#the-address-of-a-problem) starts with, before its code: `{ standard, project }`, such as the page that documents your errors                                                                                                 |

`forbiddenWords` lists names the contract must not say, such as the provider the service runs on: `nube check` refuses a
route, a tool or an error with [one of them](../guides/provider-integrations.md#keep-the-providers-name-to-yourself).

## Requests and tokens

| Option                                       | Default                                                                 | What it sets                                                                                                                 |
| -------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `http.basePath`                              | `/api`                                                                  | Where the API answers                                                                                                        |
| `http.cors`                                  | Off                                                                     | [Allowed browser origins](../guides/cors.md) for HTTP operations, independent of the Worker host and token audiences         |
| `http.healthPath`                            | `/health`                                                               | Where the liveness check answers                                                                                             |
| `http.audiences`                             | `<origin><basePath>` only                                               | Other HTTPS audiences an access token may carry                                                                              |
| `tokens.machine`                             | Off                                                                     | [Machine tokens](../guides/identity-providers.md#use-a-separate-machine-issuer) for explicitly scoped HTTP service routes    |
| `tokens.issuer`                              | None                                                                    | The authorization server, exactly as the token's `iss` names it                                                              |
| `tokens.jwksUri`                             | The issuer's metadata                                                   | The issuer's key set, when its metadata names none                                                                           |
| `tokens.authorizationUrl`, `tokens.tokenUrl` | `<issuer>/authorize`, `<issuer>/token`                                  | The issuer's endpoints, as the OpenAPI document states them                                                                  |
| `tokens.development`                         | `{ binding: 'DEVELOPMENT_TOKEN', organizationId: 'local-development' }` | The development token of `vp dev`, either field on its own; `false` turns it off                                             |
| `maxBodyBytes`                               | 32 KiB                                                                  | The request body limit of a route that sets none                                                                             |
| `maxOutputBytes`                             | 256 KiB                                                                 | The output limit of a route that sets none                                                                                   |
| `errorMessages`                              | `'withheld'`                                                            | `'logged'` says [the message of each unexpected error](../guides/observability.md#errors) in the log, personal data included |
| `rateLimit`                                  | None                                                                    | `{ binding, retryAfter }`: a rate limiting binding per organization and actor; `retryAfter` is 60 seconds by default         |
| `mcp.skillsBucket`                           | None                                                                    | The R2 binding with [skills that change without a deployment](../guides/mcp.md#change-skills-without-a-deployment)           |
| `mcp.skillTool`                              | None                                                                    | The name of a read-only tool that also serves the skills, for clients that import only tools                                 |
| `mcp.authorizationServer`                    | `tokens.issuer`                                                         | [Where an MCP client signs a person in](../guides/mcp.md#sign-in-through-a-server-of-your-own)                               |

See [Authentication and scopes](../guides/authentication-and-scopes.md).

## Bindings and environments

| Option           | Default     | What it sets                                                                                                                              |
| ---------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `env`            | None        | The Worker's [bindings](../guides/bindings.md), from `cf/config`'s `bindings`; `Env` is inferred from them                                |
| `remoteBindings` | `true`      | Whether `vp dev` connects Workers AI and the other bindings that only run on Cloudflare to your account; `false` starts it without one    |
| `inspectorPort`  | A free port | The port of `vp dev`'s debugger, which `/__debug` opens; name one, such as `9229`, for an editor that attaches to it, or `false` for none |
| `secretsStore`   | None        | The account's [Secrets Store](../guides/bindings.md#secrets) the Worker reads, `{ id, secrets }`: each secret is a binding of its name    |
| `containers`     | None        | Container applications from `cf/config`'s `defineContainer`, linked to a class in `exports`                                               |
| `environments`   | None        | Per Vite mode, what changes: `env` and `tokens` key by key, any other option whole; `preview` states no `origin`                          |

Another Worker is an ordinary Service Binding in `env`, `bindings.worker({ worker })`, whose `fetch` reaches
its HTTP API; see [Bindings](../guides/bindings.md#other-workers). An environment other than `production` and
`development` is served at addresses of its own and shares no data with production by accident:
[Bindings per environment](../guides/bindings.md#bindings-per-environment) lists the rules.

## Usage and discovery

| Option                  | Default                            | What it sets                                                                                                                |
| ----------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `meter.queue`           | `false`: sent after the response   | `true` delivers `meter.ts`'s usage through the queue `<name>-usage`; see [Metering](../guides/metering.md)                  |
| `discovery.serverCard`  | `true` when the project serves MCP | The MCP Server Card at `/mcp/server-card`                                                                                   |
| `discovery.oauthClient` | `true` for a web app               | The OAuth client document at `/oauth/client.json`; `{ redirectPaths }` names its redirect paths, `['/callback']` by default |
| `discovery.llmsTxt`     | `true`                             | `llms.txt` and each operation's Markdown reference below the API's base path                                                |

## Vite+

`vite` takes what the project adds to [Vite+'s configuration](https://viteplus.dev/config/), such as `server`,
`test` or `run`:

| Option         | Default                                                                                           | What it sets                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vite.plugins` | None                                                                                              | Plugins that run after Nube's, TanStack Router's, React's and Cloudflare's. A React plugin here replaces the default one. One instance serves the browser and the Worker, in `vp build` as in `vp dev`: [keep what a plugin knows of each by `this.environment`](https://vite.dev/guide/api-environment-plugins#per-environment-state-in-plugins), or build with an instance for each with `vite.builder.sharedConfigBuild: false` |
| `vite.lint`    | The deprecated `@arbol-ai/nube/oxlint`, when its peers are installed                              | Deprecated: write lint [in `bunfig.toml`](../guides/lint-and-format.md#move-from-the-presets)                                                                                                                                                                                                                                                                                                                                      |
| `vite.fmt`     | The deprecated `@arbol-ai/nube/oxfmt`, when its peers are installed                               | Deprecated: write the format [in `bunfig.toml`](../guides/lint-and-format.md#move-from-the-presets)                                                                                                                                                                                                                                                                                                                                |
| `vite.staged`  | `{ '*': ['bun lint --fix', 'bun fmt'] }`; `{ '*': 'vp check --fix' }` with the deprecated presets | What the pre-commit hook runs on staged files                                                                                                                                                                                                                                                                                                                                                                                      |

## Worker settings Nube defaults

| Setting            | Default                                                                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `observability`    | On, with invocation logs, traces and issues, query strings redacted                                                                             |
| `exports`          | A Durable Object for each file of `durable-objects/`, over SQLite, and a Workflow for each of `workflows/`; an export you state wins            |
| `triggers`         | A schedule for each file of `crons/`, a consumer for each of `queues/` and the addresses of `email/`; a trigger you state for the same one wins |
| `previewUrls`      | `true` for the `preview` environment, and for production once `environments.preview` is declared; otherwise `false`                             |
| `assets` (web app) | `notFoundHandling: 'single-page-application'` and `runWorkerFirst` listing the Worker's paths; a key you state replaces the default whole       |

A project with `index.html` at its root is a [web app](../guides/web-apps.md). Its response headers come from
`public/_headers`.

## Root modules

The code that completes the configuration lives in modules at the project's root, each optional:

| Module        | What it declares                                                                                                |
| ------------- | --------------------------------------------------------------------------------------------------------------- |
| `auth.ts`     | Who enters, its default export with `defineAuth`, and the `Scope` enum, which types every route's `permissions` |
| `features.ts` | The `Feature` enum, which types every route's `requires`                                                        |
| `policy.ts`   | The resources access is decided on one by one, and [who decides](../guides/access.md)                           |
| `errors.ts`   | The project's domain errors                                                                                     |
| `context.ts`  | What every handler receives besides its input                                                                   |
| `capture.ts`  | Where call records go                                                                                           |
| `meter.ts`    | The usage each billable call is, and where it is sent                                                           |

`vp dev` prepares the project again when one of them is added or removed. The issuer is public
configuration. Never commit a secret or a token.
