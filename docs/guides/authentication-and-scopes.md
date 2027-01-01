# Authentication and scopes

Every HTTP and MCP call carries an OAuth 2.0 access token as `Authorization: Bearer <token>`. Nube
bundles no identity provider: name the authorization server that signs your tokens, and the Worker
verifies each one against the keys that server publishes. Any OAuth 2.0 or OpenID Connect issuer that
signs JWT access tokens works. Sign-in, organizations, membership and the scopes a caller is granted stay
with your identity provider.

[Connect your identity provider](identity-providers.md) lists what to configure at the provider so the
Worker admits its tokens: the audiences, the claims, the scopes and the clients.

## Configure the issuer

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';

export default defineConfig({
  origin: 'https://api.example.com',
  tokens: { issuer: 'https://auth.example.com' },
  environments: {
    preview: { tokens: { issuer: 'https://auth.preview.example.com' } },
  },
});
```

`tokens.issuer` is the authorization server exactly as the tokens' `iss` claim names it: an HTTPS URL
without a query or a fragment, trailing slash included when the claim has one. An environment overrides
`tokens` key by key under `environments.<name>.tokens`. The issuer is public configuration, so the
Worker needs no secret and no binding to verify a token.

The Worker finds the issuer's signing keys in its metadata, which names a `jwks_uri`: first RFC 8414's
`/.well-known/oauth-authorization-server`, then OpenID Connect's `/.well-known/openid-configuration`.
The metadata must name the same issuer. When the issuer publishes no metadata, give the key set directly:

```ts
// nube.config.ts
tokens: {
  issuer: 'https://auth.example.com',
  jwksUri: 'https://auth.example.com/keys.json',
},
```

Keys are read over HTTPS, kept for the isolate's life and read again when the issuer rotates them.

Under `vp dev`, the Worker also admits the development token: the value of `DEVELOPMENT_TOKEN` in
`.dev.vars`, at least 32 characters, presented to `localhost`, `127.0.0.1` or `[::1]`. It acts as the
user `local-developer` in the organization `local-development` with every scope the application
declares. `tokens.development: { organizationId: 'org_1' }` has it act in another organization, `binding` reads it from
another binding, and `tokens.development: false` disables it. No deployed Worker carries the binding.

A deployed Worker needs an issuer, an [API key verifier](#admit-an-api-key) or an explicit
[machine issuer](identity-providers.md#use-a-separate-machine-issuer). The development token
works only in local development.

## What the Worker verifies

By default each bearer token is verified as a JWT access token (RFC 9068):

- its signature, against the issuer's published keys and by an asymmetric algorithm (RS, PS, ES or
  EdDSA), so no shared secret ever verifies a token;
- its `iss`, which must be the configured issuer;
- its `aud`, which must name the surface it was presented to;
- its expiry, and that it names a subject.

The API and `/mcp` read no cookie, so a page of another site cannot make a browser call them in somebody's name. Your app needs none
either: a preference goes in the browser's storage, a private file opens with [a signed link](files.md#link-to-a-private-file), and
the return from another service is a page of the app, which calls the API with its token.

| Call                                        | The token's `aud` must name                                                             |
| ------------------------------------------- | --------------------------------------------------------------------------------------- |
| MCP                                         | `<origin>/mcp`                                                                          |
| HTTP, below a base path (`/api` by default) | `<origin><basePath>`, such as `https://api.example.com/api`, or one of `http.audiences` |
| HTTP, without a base path                   | One of `http.audiences` when it lists any, otherwise `<origin>/mcp`                     |

`<origin>` is the configured `origin` on production and on an environment that states its own. A Service
Binding routes by the binding, not by host, so the Worker it calls must not let the caller choose the
audience with the host it writes in the URL; production and such environments therefore keep their own
origin. A Worker Preview, an environment apart served at a `workers.dev` host and `vp dev` name the origin
the request reached instead: Workers Builds injects no deployment URL, the runtime learns no Preview URL,
and no Service Binding reaches a Preview. Cloudflare routes public requests by hostname, so that origin is
always one of the Worker's own hosts. A token issued for one host is refused on another, so a
production token is refused on a Preview and a Preview's on production. An identity provider must issue
tokens whose audience is the URL the client actually calls. `http://localhost` and `http://127.0.0.1`
keep plain HTTP under `vp dev`; any other host is named by its HTTPS origin. The configured `origin` no
longer decides an audience.

A token for the MCP audience is not admitted on the API, nor one for the API on MCP. List in
`http.audiences` the other HTTPS audiences an API token may carry, such as the origin of a proxy that
serves the API too:

```ts
nube({
  origin: 'https://records.example.com',
  tokens: { issuer: 'https://auth.example.com' },
  http: { audiences: ['https://api.example.com'] },
});
```

| Outcome                                                                                    | Status | Code                   |
| ------------------------------------------------------------------------------------------ | ------ | ---------------------- |
| No token, or one that is malformed, expired, signed by another key or for another audience | 401    | `UNAUTHORIZED`         |
| A verified token that lacks the scope the operation requires                               | 403    | `FORBIDDEN`            |
| The issuer's metadata or keys cannot be read                                               | 503    | `UPSTREAM_UNAVAILABLE` |

A 401 carries `WWW-Authenticate: Bearer resource_metadata="…"`, and a 403 for a missing scope carries
`error="insufficient_scope"` with the scopes that would admit the call. A request with an `x-api-key`
header is refused: every credential travels as a bearer token.

## Who the token names

The default mapping, `readPrincipal`, reads the actor from `sub`, the client from `client_id`, else `azp`,
the organization from `org_id`, else the subject, and the scopes from `scope`, `scp` and `permissions`
together. A token whose subject is its client was issued with the client credentials grant: the caller is
a `service`, any other a `user`. A token without a subject or a client is refused, and so is one whose
organization id does not fit `OrganizationId`: a letter or a digit followed by up to 127 letters, digits,
`_` and `-`. [Put the caller in the claims](identity-providers.md#put-the-caller-in-the-claims) lists each
claim with its limits and an example token; for an issuer that names these in other claims,
[map them yourself](#map-another-issuers-claims).

## Name the scopes

A scope is `<namespace>:<resource>:<action>` in lowercase kebab-case, such as `notebook:notes:read`.
`namespace` in `nube.config.ts` is the prefix of the project's own scopes; by default, the service's name.
A scope another service issues is listed exactly in `externalScopes` before an operation may require it.

```ts
// nube.config.ts
namespace: 'notebook',
externalScopes: ['directory:members:read'],
```

Nube keeps no list of scopes and never asks your identity provider for one: a scope exists once an
operation requires it, and a caller holds it once the issuer puts it in a token. Create the same names
in your identity provider and grant them there. Changing someone's grants requires no new build.
[Design scopes](scopes.md) shows how `auth.ts` names them once with `defineScopes`, which `nube
prepare` registers so `permissions` take only those scopes and the `externalScopes`, and covers naming the
actions, constraints such as `:own`, roles, and a set of more than a hundred.

## Declare required scopes

Use the same declaration on `defineHandler` and `defineTool`.

| Requirement  | Declaration                                                             |
| ------------ | ----------------------------------------------------------------------- |
| One scope    | `permissions: [Scope.NOTES_READ]`                                       |
| Both scopes  | `permissions: [Scope.NOTES_READ, Scope.NOTES_WRITE]`                    |
| Either scope | `permissions: [Scope.NOTES_READ, Scope.NOTES_WRITE], scopeMatch: 'any'` |
| No scope     | `permissions: false`                                                    |

Several entries require **all** by default. `scopeMatch` is `'all'` or `'any'` and applies only to
several entries. Empty and duplicate entries are invalid. An operation names whole scopes, never a
wildcard. `permissions: false` requires no scope and still requires a verified token.

A caller may be granted a wildcard: `notebook:*` covers every scope of the namespace and
`notebook:notes:*` every scope under that resource. A wildcard ends in `:*`; `*`, `notebook:notes*` and
`notebook:*:read` grant nothing. `auth.hasPermission` reads wildcards, so ask it instead of looking a scope
up in `auth.permissions`.

Omitting the declaration infers the scope from the file: a route requires
`<namespace>:<resource>:read` when it reads and `<namespace>:<resource>:write` otherwise, where the
resource is the first fixed path segment after the version, and a tool requires
`<namespace>:<file>:read` or `:write`. A [directly composed Worker](worker-composition.md) uses the same
declarations and checks every permission by default.

For a field or a record that needs more authority than the call, declare `conditionalScopes` and check
the scope in the handler with `auth.hasPermission(scope)` before using it. A call without `authority`,
whose principal names no client, is refused with `FORBIDDEN`. `actorKinds: ['user']` or
`['service']` narrows an operation to people or to services, and `credentials` to
[what they present](#choose-what-a-caller-may-present).

OpenAPI, MCP and the generated client carry the same scopes. The OpenAPI document declares the
credentials the service admits: `oauth2` for the tokens of its issuer, whose flow describes each scope, and `apiKey` when
`auth.ts` verifies keys. Each operation lists its scopes under every one that admits it, `security: [{ oauth2: [...] },
{ apiKey: [...] }]`, so an SDK, a gateway or an MCP server built from the document knows who may call it: one for people
alone, `actorKinds: ['user']`, lists no key, and one that states `credentials` lists the schemes of those. A service with
neither declares `bearer`. A generated client method exposes `permissions` and `scopeMatch`. These describe admission, which
precedes resource and field checks.

A scope says the caller is allowed; it does not say the organization has the feature. A route that needs a
plan entitlement, a flag or a connected integration declares `requires: Feature.CALENDAR_SYNC` beside its
`permissions`, and an organization without it answers `FEATURE_NOT_ENABLED`. See
[Turn features on per organization](features.md).

## Choose what a caller may present

One scope may come by four credentials. An operation for some of them alone says which in its contract. One that takes a
password, for example, is for a person at your own screen:

```ts
// routes/v1/connections/index.post.ts
export default defineHandler({
  description: 'Connect an account of the organization with its login.',
  permissions: [Scope.CONNECTIONS_WRITE],
  credentials: ['session'],
  // …
});
```

| Credential | What the caller presents                                                                      |
| ---------- | --------------------------------------------------------------------------------------------- |
| `session`  | The token of a person signed in to your own web app. The development token of `vp dev` is one |
| `consent`  | The token of an application a person allowed, such as an MCP client                           |
| `machine`  | The token of a service that acts for itself                                                   |
| `api_key`  | An API key, of an organization or of a person                                                 |

A caller that presents another is answered `FORBIDDEN`, over HTTP and MCP and when a [task](mcp.md#answer-a-task) runs, and
`tools/list` does not show it the tool. The log gives the reason, `credential`. The answer names no scope to ask for, since
none would admit it. A handler that serves several reads `authority.credential`.

An agent knows it before it calls: `/api/llms.txt`, the operation's page and `.nube/permissions.md` say it in words beside the
scopes, `Only a person signed in to this service's own app`. They do for `actorKinds` too, so a description need not.

Who verifies the caller says what it presented:

- [The entry of your provider](identity-providers.md#provider-notes), such as `clerkAuth`, says it of every caller.
- `readPrincipal`, the default mapping, says `machine` of a token whose subject is its client, and `tokens.machine` of each of
  its own. Of a person they say nothing: the standard claims do not tell a session from a consent.
- [`apiKey`](#look-up-only-your-own-keys-and-cache-them) of `/api-key` says `api_key`, unless your `verify` says another.
- Your own `principal`, `accessToken` or `apiKey` states `credential` in its answer.

A caller of whom nobody says it is refused too, and so is one without a `clientId`. Where people come by the client of your
web app or by an application they allowed, the client tells which:

```ts
// auth.ts
import { defineAuth, readPrincipal } from '@arbol-ai/nube';

export default defineAuth({
  principal(claims) {
    const caller = readPrincipal(claims);
    if (!caller || caller.credential) {
      return caller;
    }
    return { ...caller, credential: caller.clientId === 'client_web' ? 'session' : 'consent' };
  },
});
```

The build refuses a contract that nobody could call:

- One whose `actorKinds` leave out everybody who presents its `credentials`. A session and a consent are a person's and the token
  of a machine is a service's, so `actorKinds: ['service']` with `credentials: ['session']` admits nobody. Leave `actorKinds`
  out: `credentials` already says who calls. State both for an API key, which may be of either.
- A tool for a `session` alone. An MCP client presents only
  [tokens issued for the server](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization#token-handling).

## What the handler receives

- `principal` is the verified caller: `actorId`, `actorKind` (`user` or `service`), `organizationId`
  and `requestId`.
- `auth.organizationId` comes from the verified token. Scope each query to it.
- `auth.userId` identifies a person or is `null` for a service. Refuse an authorless call before
  recording an authored action.
- `auth.permissions` contains the scopes the token grants, and `auth.hasPermission(permission)` tells
  whether they include one scope, `{ all: [...] }` or `{ any: [...] }`.
- `claims` holds the verified token's claims as the issuer signed them. For an API key they are the
  `claims` your `apiKey` returned, and they are empty for the development token.
- `authority` holds the `surface` (`http` or `mcp`), the granted `scopes`, the `clientId` of the OAuth
  client the token was issued to, the `credential` the caller [presented](#choose-what-a-caller-may-present)
  when who verified it says so and, for a token the issuer signed, the `token` itself, to call
  another service as the same caller. It is absent when the principal names no client. Never log,
  store or return the token.

## Map another issuer's claims

When the issuer signs the tokens but names the organization, the scopes or the client in claims of its
own, make `defineAuth({ principal })` the default export of `auth.ts`, beside [`Scope`](scopes.md#define-them-once). The Worker still
verifies the signature, issuer, audience and expiry; `principal` only reads the claims.

```ts
// auth.ts
import { defineAuth, readPrincipal } from '@arbol-ai/nube';

export default defineAuth({
  // This issuer names the organization in a claim of its own.
  principal(claims) {
    const caller = readPrincipal(claims);
    const tenant = claims['https://example.com/tenant'];
    if (typeof tenant !== 'string') {
      return { refused: 'tenant' };
    }
    return caller && { ...caller, organizationId: tenant };
  },
});
```

`principal(claims, context)` returns a `TokenPrincipal`, or `null` to refuse the token. `readPrincipal`
is the default mapping, exported so a project can start from it. `context` carries `env`, the
`request`, the `surface`, the `operation` an HTTP request reaches, by its name, and `applicationScopes`, every scope the
application declares. Write a rule about one operation by its name, never by `request.url`: `/v1/note%73` reaches the same
operation as `/v1/notes`, and so does the [former address](api-first.md#move-a-route) of its route. The editor completes the
name, and the type check refuses one no operation has.

`{ refused: 'tenant' }` refuses the token too, and says why in your log, as Nube's own check does:
`GET /api/v1/notes  401 UNAUTHORIZED (tenant)  3 ms`. The reason is a name you write, of up to 32 lowercase letters and `_`. The
value of a claim is none, and the type refuses it. Whoever presents the token learns only that it is refused.

A `TokenPrincipal` is strict: `actorId`, `actorKind` (`'user'` or `'service'`), `organizationId`,
`scopes`, and an optional `clientId` and [`credential`](#choose-what-a-caller-may-present), and nothing else. `actorKind`
alone says whether the caller is a person or a service. Anything else, or a function that throws, refuses the token with
`UNAUTHORIZED`. Name the client: without `clientId` the handler receives no `authority`,
`auth.permissions` is empty and an operation with `conditionalScopes` or `credentials` answers `FORBIDDEN`.

`defineAuth` holds code only. The issuer, its keys and the audience stay in `nube.config.ts`, and
`defineAuth` throws when given any of them.

### Require an organization or certain clients

`authJwt` is a ready-made `principal` for a Worker that serves organizations only, or only some OAuth
clients:

```ts
// auth.ts
import { defineAuth } from '@arbol-ai/nube';
import { authJwt } from '@arbol-ai/nube/auth-jwt';

export default defineAuth({
  principal: authJwt({ requireOrganization: true, clients: ['client_notebook'] }),
});
```

It maps the verified claims with `readPrincipal`, refuses a token without its own `org_id` and admits only the
`client_id` or `azp` listed. An empty list refuses every caller. Keep the permissions on each operation and
check who owns each record in the project.

## Admit an API key

Nube tells the two kinds of bearer credential apart by their shape. A JWT, three base64url segments
whose first decodes to a JSON header with an `alg`, goes to the issuer's verification and then to
`principal`. Any other credential, such as an API key or an opaque machine token, goes to
`defineAuth({ apiKey })`. Without `apiKey` it is refused with `UNAUTHORIZED`. A JWT never reaches
`apiKey`, even one the issuer refuses: that token is refused.

```ts
// auth.ts
import { defineAuth } from '@arbol-ai/nube';

import { findApiKey } from '#lib/api-keys';

export default defineAuth({
  // A key this service issued: findApiKey reads its record by the key's digest.
  async apiKey(key, context) {
    const found = await findApiKey(context.env, key);
    if (!found) {
      return null;
    }
    const caller = {
      actorId: found.id,
      actorKind: 'service' as const,
      organizationId: found.organizationId,
      scopes: found.scopes,
      clientId: found.id,
      credential: 'api_key' as const,
      claims: { key_name: found.name },
    };
    return caller;
  },
});
```

`apiKey(key, context)` answers the caller, `null` or a refusal, and owns the key's whole policy: check it with the
service that issued it, or against a digest you keep, and check expiry and tenant yourself. `context`
carries the same `env`, `request`, `surface`, `operation` and `applicationScopes` as for `principal`, and
[`expected`](#verify-a-token-yourself). An opaque access token was issued for one service, and only who issued it says which:
refuse one whose audience is not in `expected.audience`.

- The answer is a `TokenPrincipal`, as strict as [above](#map-another-issuers-claims), with an
  optional `claims` record. Those claims reach the handler's `claims` and `authority.claims`.
  Anything else, such as an extra field or an `actorKind` other than `'user'` or `'service'`,
  answers `UNAUTHORIZED`.
- `null` answers `UNAUTHORIZED`, and so does `{ refused: 'revoked' }`, whose reason [your log says](#map-another-issuers-claims).
- A throw answers `UPSTREAM_UNAVAILABLE` (503, retryable): the service that knows the key did not
  answer, which is not an invalid key.
- Scopes are admitted as for a token: an operation whose scope the key does not grant answers
  `FORBIDDEN`.
- The key is never forwarded: a handler receives no `authority.token` for it, so a call to another
  service as the same caller needs a credential of its own.

### Look up only your own keys, and cache them

`apiKey` from `@arbol-ai/nube/api-key` wraps that check. `prefix` refuses any other credential without
looking it up:

```ts
// auth.ts
import { defineAuth } from '@arbol-ai/nube';
import { apiKey } from '@arbol-ai/nube/api-key';

import { findCaller } from '#lib/api-keys';

export default defineAuth({
  apiKey: apiKey({ prefix: 'notes_', verify: (key, env) => findCaller(env, key) }),
});
```

`verify(key, env)` answers what `apiKey(key, context)` does. The callers it admits stay in memory for thirty seconds, by
the key's digest and at most 256 per environment, so a revoked key can work for that long. `cacheTtlMs` says how long, up
to 300,000 milliseconds: state zero when each request needs a fresh decision.

A service with one caller, such as an integration, needs no table of keys. Keep the key as a secret and compare it with
`matchesSecret`, in constant time:

```ts
verify: async (key, env) => ((await matchesSecret(key, env.CLINIC_API_KEY)) ? clinic : null),
```

[`examples/payer`](../../examples/payer/auth.ts) does.

## Verify a token yourself

A provider whose tokens come from several issuers, or that must be asked about each one, needs a check of its own.
`accessToken(token, context)` in `defineAuth` replaces Nube's: it answers the caller as `apiKey` does, `null` or a `refused`
refuses the token and a throw answers `UPSTREAM_UNAVAILABLE`. It owns the whole check, and takes the place of `principal` and
`tokens.machine`. `context.expected` is what Nube would have checked, the configured issuer and the resources this
request's token may name:

```ts
// auth.ts
import { defineAuth, readPrincipal, verifyAccessToken } from '@arbol-ai/nube';

import { isSuspended } from '#lib/members';

export default defineAuth({
  async accessToken(token, { env, expected }) {
    const claims = expected && (await verifyAccessToken(token, expected));
    const caller = claims ? readPrincipal(claims) : null;
    if (!claims || !caller) {
      return null;
    }
    return (await isSuspended(env, caller)) ? { refused: 'suspended' } : { ...caller, claims };
  },
});
```

WorkOS, Auth0 and Clerk need no code of yours: [each has an entry](identity-providers.md#provider-notes) that admits the credentials it
issues.

A test proves whom it admits on tokens really signed, with `createTestIssuer` and without the `verify` that would take its
place. See [Testing](../../.agents/skills/nube/references/testing.md).

`verifyAccessToken(token, { issuer, audience?, jwksUri? })` answers the verified claims of an access
token, or `null` for a token it refuses, and throws when the issuer's metadata or keys cannot be read. Take the
issuer and the audience from trusted configuration. `readPrincipal` only reads claims: alone it verifies nothing.
The root also exports the types `AccessTokenPolicy`, `AccessTokenContext`, `Admitted`, `Refused`, `Claims`, `Credential`,
`TokenPrincipal` and `TokenPolicy`. [Connect your identity provider](identity-providers.md#when-the-provider-uses-claims-of-its-own)
shows `principal` for a provider that names the organization in a claim of its own.

## OAuth discovery

The Worker publishes RFC 9728 protected-resource metadata, which names `authorization_servers:
[issuer]`. Without an issuer the key is omitted.

- `/.well-known/oauth-protected-resource` and `/.well-known/oauth-protected-resource/mcp` describe the
  resource `<origin>/mcp` and the scopes of its tools: a client asks for all of them, so a person is never asked for
  one that no tool uses. `mcp.authorizationServer` names
  [another place to sign in](mcp.md#sign-in-through-a-server-of-your-own) here alone.
- The API is a protected resource of its own. With a
  base path, `/api` by default, `/.well-known/oauth-protected-resource/api` publishes `<origin>/api`
  as its resource, the same authorization server and the scopes of the HTTP operations, and a 401 or
  `insufficient_scope` 403 on a route names it in `resource_metadata`.
- A 401 or `insufficient_scope` 403 also names, in `scope`, the scopes the operation requires, so a
  client asks for those first (RFC 6750 and MCP's scope challenge). With `issuerScopes`, below, it names those too.
- A web app publishes its own OAuth client as a Client ID Metadata Document at `/oauth/client.json`:
  `client_id` is that URL at the origin the request reached, a public client with PKCE
  (`token_endpoint_auth_method: none`) whose `redirect_uris` are `<origin>/callback`, or each of
  `discovery.oauthClient.redirectPaths` at that origin, so production and each Preview return to themselves,
  and whose `logo_uri` is the service's icon. An authorization server that sets
  `client_id_metadata_document_supported` signs people in to the app with no registration; with any
  other, register the app as usual and ignore the document.

Each document is standard, public, built from configuration and named at the origin the request reached:
the same Worker answers each Preview URL with that URL. Turn one off in `nube.config.ts`:

```ts
// nube.config.ts
discovery: { oauthClient: false, serverCard: false, llmsTxt: false },
```

`defineAuth` also takes the code of discovery: `resources`, the documents to serve instead of the
default one, by absolute path at or below `/.well-known/oauth-protected-resource`, each with its
`audience`, `authorizationServers` and `scopes`, and a `name` when it is not the service's `title`;
`resourceMetadataUrl`, the URL a 401 challenge names, or `null` for a plain `Bearer` challenge; and
`challenge(failure, context)`, the `WWW-Authenticate` value of a 401 or 403. They change what clients are told, never who is admitted. For MCP clients see
[MCP](mcp.md#connect-an-oauth-client).

An MCP client asks the issuer for the scopes your service names and for no other. When the issuer has a scope of its own that the
token needs, such as one that puts the organization in it, name it in `issuerScopes`:

```ts
// auth.ts
import { defineAuth } from '@arbol-ai/nube';

export default defineAuth({ issuerScopes: ['organization'] });
```

`checkScopes(scopes)` gets every scope the operations declare and throws when the issuer could not grant them apart, as `clerkAuth`
does. `nube check` and the build call it.

The metadata and every challenge list an `issuerScopes` entry after the scopes of the operations, and no caller needs to hold it. The documents of
`resources` list what each one states. The build refuses `offline_access` there: a client asks for it by itself.

## Check one resource

A scope admits the call. Which record the caller may touch is the handler's decision. Here `notes` is
the project's own store, and the route declares `conditionalScopes: [Scope.NOTES_MANAGE]`.

```ts
const note = await notes.find(auth.organizationId, input.noteId);
if (!note) {
  throw errors.NOTE_NOT_FOUND();
}
if (note.authorId !== auth.userId && !auth.hasPermission(Scope.NOTES_MANAGE)) {
  throw errors.FORBIDDEN();
}
```

Verify that the record belongs to the authenticated organization and can still be changed. A missing
record and another organization's record look the same: both answer the same declared error, such as `NOTE_NOT_FOUND`.

When the decision lives elsewhere, such as a role a person holds on one project rather than on the whole
organization, name the resource in `policy.ts` and state it in the route's contract. Nube asks WorkOS FGA, Auth0 FGA
or your own code before the handler runs, and answers a denial and an outage differently.
[Decide access to one resource](access.md) shows how to choose.

## Call another service

To call another Nube Worker's operation as the same caller, forward `authority.token` to its HTTP
API, through a Service Binding's `fetch` or over the network; [Bindings](bindings.md#other-workers)
shows how. The other Worker verifies the token again: its `aud` must name that Worker's API, or one of
that Worker's `http.audiences`, and it must grant the scopes the operation requires. A Service Binding
alone grants no access to any organization's data.
