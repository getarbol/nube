# Connect your identity provider

A Nube Worker admits the callers your identity provider signs in. Sign-in, organizations, membership and the scopes each caller holds
are configured there, and the Worker verifies the access tokens it issues. With WorkOS, Auth0 or Clerk, start at
[the page of your provider](#provider-notes). This page holds what every provider has in common, which is all that any other OAuth 2.0
or OpenID Connect provider needs. It uses the names the standards give, which yours may call otherwise.

The examples use the origin `https://notebook.example.com`, the issuer `https://auth.example.com`
and the namespace `notebook`. [Authentication and scopes](authentication-and-scopes.md) describes
what the Worker does with a token.

## Provider notes

Each of these three has an entry of Nube, for `verifier.ts`, and a page: what to create at the provider, what to write, and what to do
when a caller is refused. The pages have the same headings in the same order.

|                                       | [WorkOS](workos.md)                                                         | [Auth0](auth0.md)                                   | [Clerk](clerk.md)                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The entry                             | `workosAuth`, of `/workos`                                                  | `auth0Auth`, of `/auth0`                            | `clerkAuth`, of `/clerk`                                                             |
| Secrets the Worker keeps              | An API key and, to admit applications, the client secret of one of your own | None                                                | The secret key of the instance                                                       |
| Each request asks it about            | Every caller                                                                | Nobody: the token says it all                       | An application or an API key, never a session                                        |
| A role somebody loses counts until    | Their next request                                                          | Their token expires, which you set to a few minutes | Their next request, or up to a minute later in your own web app                      |
| Your own web app is known by          | Its client, in `sessions.clients`                                           | Its client, in `sessions.clients`                   | The origin of its pages: the project's own, and `sessions.origins`                   |
| A machine presents                    | A token of its own, or an API key                                           | A token of its own                                  | An API key of the organization                                                       |
| An API key belongs to                 | An organization or a person                                                 | Auth0 issues none                                   | An organization                                                                      |
| The scope `notebook:notes:read` is    | A permission of that name                                                   | A permission of that name, in each API              | The permission `org:notes:read` and, for an application, an OAuth scope of that name |
| [One resource](access.md) is asked of | `workosPolicy`                                                              | `auth0Policy`                                       | Your own table                                                                       |
| A test stands in for it with          | `createTestWorkos`                                                          | `createTestAuth0`                                   | `createTestClerk`                                                                    |

Two settings mean the same in the three entries. `sessions` admits people signed in to your own web app, over the HTTP API alone.
`connect` admits people who allowed an application, such as an MCP client, and never beyond what they allowed. Leave one out and those
callers are refused.

### WorkOS

[WorkOS](workos.md) has its own page, with `workosAuth` of `/workos`.

### Auth0

[Auth0](auth0.md) has its own page, with `auth0Auth` of `/auth0`.

### Clerk

[Clerk](clerk.md) has its own page, with `clerkAuth` of `/clerk`.

## Change provider

No route knows who signs its callers in, so none changes. Set the new provider up first, as its page says and with the same scopes.
Then change the files that know the old one:

| File                         | What changes                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `verifier.ts`                | The entry, and whom it admits                                                           |
| `nube.config.ts`             | `tokens`, which names the issuer and its endpoints, and the secret that the entry reads |
| `app/auth.tsx`               | How people sign in to the web app                                                       |
| `public/_headers`            | The provider's addresses that a page may reach                                          |
| `policy.ts`, if there is one | Who decides access to one resource                                                      |
| The tests                    | The stand-in, such as `createTestClerk`. What a test reads of it has the same names     |

Then look for what still speaks of the old one:

- **Ids.** `auth.organizationId` and `auth.userId` are the new provider's. Nobody finds a record kept under an old id, so rewrite the
  ids in the same release.
- **Claims.** Each provider names its own, so what reads `claims` changes, such as `features.ts`.
- **`credentials: ['machine']`.** A machine presents an API key at Clerk, and a token at Auth0. `actorKinds: ['service']` admits it with
  any provider.

From that release on everybody signs in again, each MCP client connects again and each machine needs a new credential. Try the whole
change first in [an environment of its own](#configure-each-environment).

## What the provider must do

- **Issue access tokens that are JWTs** (RFC 9068). An opaque access token is refused. Some
  providers issue one unless the request names a registered audience: see
  [Register the audiences](#register-the-audiences).
- **Sign them with an asymmetric algorithm**: RS256, RS384, RS512, PS256, PS384, PS512, ES256,
  ES384, ES512 or EdDSA. A token signed with a shared secret, such as HS256, is refused.
- **Publish its signing keys** as a JWK Set over HTTPS, named by `jwks_uri` in its metadata. When
  the provider publishes no metadata, set the key set's URL as `tokens.jwksUri`. When the set holds
  more than one key, each token names its key in a `kid` header.
- **Name itself the same way everywhere.** The tokens' `iss`, the metadata's `issuer` and
  `tokens.issuer` are one string, trailing slash included.
- **Put `exp`, `sub`, and `client_id` or `azp` in every token**, and the claims of
  [the caller](#put-the-caller-in-the-claims).

```ts
// nube.config.ts
origin: 'https://notebook.example.com',
tokens: { issuer: 'https://auth.example.com' },
```

The Worker reads the first metadata document that names the issuer. For an issuer with a path,
such as `https://auth.example.com/tenants/notebook`, it tries in order:

1. `https://auth.example.com/.well-known/oauth-authorization-server/tenants/notebook` (RFC 8414)
2. `https://auth.example.com/.well-known/openid-configuration/tenants/notebook`
3. `https://auth.example.com/tenants/notebook/.well-known/openid-configuration` (OpenID Connect)

For an issuer without a path it tries the first and the last:
`https://auth.example.com/.well-known/oauth-authorization-server`, then
`https://auth.example.com/.well-known/openid-configuration`. A document counts when it answers 200
within 5 seconds with at most 64 KiB of JSON whose `issuer` is `tokens.issuer` and whose `jwks_uri`
is an HTTPS URL. The Worker keeps the keys for the isolate's life and reads them again when the
provider rotates them. Publish a new key in the set before the provider signs with it.

## Register the audiences

A provider calls them APIs, resource servers, resource identifiers or audiences. Register each one
the project serves, exactly as written here:

| Register                           | The `aud` of tokens for                                                  |
| ---------------------------------- | ------------------------------------------------------------------------ |
| `https://notebook.example.com/api` | The HTTP API: `<origin><basePath>`, with the base path `/api` by default |
| `https://notebook.example.com/mcp` | MCP, `<origin>/mcp`, when the project serves MCP                         |
| Each entry of `http.audiences`     | The HTTP API reached under another origin, such as a proxy's             |

- On production the audiences are at the configured `origin`; a Worker Preview names the URL the request
  reached, so the provider must issue tokens whose audience is the URL the client actually calls, such as
  `https://feature-x-notebook.acme.workers.dev/api` or a custom-domain preview host. No build knows a
  Preview's URL: register the audiences of the Previews whose clients sign in, or
  [call a Preview](staging.md#call-it) with an API key or a machine's token. [What the Worker verifies](authentication-and-scopes.md#what-the-worker-verifies)
  explains why, and what an API without a base path expects.
- `aud` may be a list: the token is admitted where one of its entries is the audience expected. An MCP
  token is refused on the API and the reverse, so a client that calls both surfaces asks for a token
  for each.
- Ask for the audience in each token request, with RFC 8707's `resource` parameter or the parameter
  your provider documents for it. A provider may answer a request that names none with an opaque
  token, or with a token for its own user-info endpoint, and the Worker refuses both.

A credential that is not a JWT, such as an API key, never reaches this verification: an
[`apiKey`](authentication-and-scopes.md#admit-an-api-key) in `verifier.ts` checks it.

## Put the caller in the claims

The default mapping, `principalOf`, reads the caller from these claims:

| Claim                            | Read as                                                                          |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `sub`                            | The actor, up to 255 characters. Required                                        |
| `client_id`, else `azp`          | The OAuth client the token was issued to. Required                               |
| `org_id`                         | The organization: a letter or digit, then up to 127 letters, digits, `_` and `-` |
| `scope`, `scp` and `permissions` | The scopes, together. Each is a space-separated string or a list of strings      |

A token whose `sub` equals its client was issued to the client itself, with the client credentials
grant: the caller is a service. Any other token acts for a person. Without `org_id` the subject is
its own organization, so the subject must then fit the organization's pattern: a `sub` with `|`,
`@`, `:` or `.` in it is refused. Configure the provider to add `org_id`, naming the organization
the person signed in to, whenever your product has organizations. When a person belongs to several,
the provider decides which one the token names, usually by asking at sign-in.

```json
{
  "iss": "https://auth.example.com",
  "sub": "user_1234567890abcdef",
  "aud": "https://notebook.example.com/api",
  "client_id": "client_1234567890abcdef",
  "org_id": "org_1234567890abcdef",
  "scope": "notebook:notes:read notebook:notes:write",
  "exp": 1798761600
}
```

### When the provider uses claims of its own

When the provider names the organization or the scopes in claims of its own, export
`defineAuth({ principal })` from `verifier.ts` at the project root. The Worker still verifies the
signature, `iss`, `aud` and `exp` first; `principal` only reads the claims, and `null` refuses the
token.

```ts
// verifier.ts
import { defineAuth, principalOf } from '@arbol-ai/nube';

export default defineAuth({
  // This provider names the organization in a claim of its own and lists scopes in `roles`.
  principal(claims) {
    const caller = principalOf(claims);
    const organization = claims['https://notebook.example.com/organization'];
    if (!caller || typeof organization !== 'string') {
      return null;
    }
    const roles = Array.isArray(claims.roles) ? claims.roles : [];
    const scopes = roles.filter((role): role is string => typeof role === 'string');
    return { ...caller, organizationId: organization, scopes: [...caller.scopes, ...scopes] };
  },
});
```

The principal it returns is strict; see
[Map another issuer's claims](authentication-and-scopes.md#map-another-issuers-claims).

## Create the scopes

A scope is a string an operation declares, `<namespace>:<resource>:<action>`, such as
`notebook:notes:read`. Nube keeps no list of scopes and never asks the provider for one. Create
exactly these strings at the provider, on the API and MCP audiences that serve them, and grant them
there to the people, usually through roles, and to the clients that need them. A scope matches
exactly, letter case included, and a caller may also be granted a wildcard, such as `notebook:*`:
[Declare required scopes](authentication-and-scopes.md#declare-required-scopes) says which count. A provider that prefixes or rewrites scope names
needs a [`principal`](#when-the-provider-uses-claims-of-its-own) that maps them back.

Find the project's scopes in:

- `.nube/permissions.md`, which `vp dev`, `vp build` and `nube prepare` write: each HTTP
  operation and the scopes it requires, published in OpenAPI or not;
- `.nube/openapi.json`, whose `components.securitySchemes.oauth2` lists every scope of
  the published routes (`openapi: true`), `conditionalScopes` included;
- `vp exec nube check --json`, whose `tools` lists each MCP tool with its `permissions`;
- the deployed Worker's protected-resource metadata: `scopes_supported` in
  `/.well-known/oauth-protected-resource/api` for the HTTP API and in
  `/.well-known/oauth-protected-resource/mcp` for MCP.

A scope in `externalScopes` belongs to another service's namespace: it is
created once, for that service.

## Sign people in to the web app

Register the web app at the provider as a public client: a single-page application with no client
secret, which uses the authorization code grant with PKCE (S256).

- **Redirect URIs.** Add the address the provider returns to on the app's origin, such as
  `https://notebook.example.com/callback`, and the local address of `vp dev` if you sign in locally.
  Pick a path the app's router answers, outside `/api`, `/mcp` and `/.well-known`, which reach the
  Worker first. Add the sign-out return address too, and the app's origin wherever the provider
  lists the web origins allowed to call it.
- **Audience and scopes.** Ask for a token for `https://notebook.example.com/api` and for the scopes
  the app's pages need.
- **The access token.** Send the access token, never the ID token: an ID token's audience is the
  app's client, so the API refuses it. The token's lifetime and its renewal belong to the
  provider's SDK; the Worker checks `exp` on every call.

`app/auth.tsx` is the only file of the app that knows the provider. It calls the provider's entry, `auth0Session` or
`clerkSession`, which works over the provider's browser SDK, and exports `Authenticated`, `getAccessToken` and `useSession`.
[Sign people in](web-apps.md#sign-people-in) says what each one does, and what to write for a provider without an entry. Under
`vp dev` the development token still answers, and no build carries it; remove `VITE_DEVELOPMENT_TOKEN` from
`.env.development.local` to sign in for real there.

The browser calls the provider from the app's pages, so add the provider's origin to `connect-src`
in `public/_headers`, and to `frame-src` if its SDK renews the session in a hidden frame:

```text
/*
  Content-Security-Policy: default-src 'self'; base-uri 'self'; connect-src 'self' https://auth.example.com; …
```

## Let MCP clients connect

An MCP client finds the provider through the Worker. A call to `/mcp` without a token answers:

```text
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer resource_metadata="https://notebook.example.com/.well-known/oauth-protected-resource"
```

That document, also served at `/.well-known/oauth-protected-resource/mcp`, names the resource and
its authorization server:

```json
{
  "resource": "https://notebook.example.com/mcp",
  "resource_name": "Notebook",
  "authorization_servers": ["https://auth.example.com"],
  "bearer_methods_supported": ["header"],
  "scopes_supported": ["notebook:notes:read", "notebook:notes:write"],
  "resource_documentation": "https://notebook.example.com/api/openapi.json"
}
```

The Worker serves nothing more of OAuth. From there the client talks to the provider, which must:

- publish its metadata at one of the addresses above, where the client finds its endpoints;
- support the authorization code grant with PKCE (S256);
- issue the token for the resource the client asks for, `https://notebook.example.com/mcp`, as its
  `aud`: register it as an audience;
- know every scope in `scopes_supported`, since a client may ask for all of them;
- let the MCP clients you serve register: dynamic client registration (RFC 7591) when those clients
  rely on it, or another registration method they and the provider share. A client you register at
  the provider in advance skips this step, and so does one that
  [a server of your own](mcp.md#sign-in-through-a-server-of-your-own) registers;
- ask for consent, and limit who may authorize which clients, as your product requires.

The generated project requires no transport scope. Each tool requires its operation's scopes, and a
caller sees only the tools its scopes, actor kind and credential admit. A call refused for a missing scope
answers 403 with `WWW-Authenticate: Bearer error="insufficient_scope", scope="…"`, naming the
scopes that would admit it, so the client can ask for them. See
[Serve operations to agents](mcp.md#connect-an-oauth-client).

## Let machine clients call

A service that calls the Worker on its own behalf uses the client credentials grant:

- register it at the provider as a confidential client, and keep its secret or private key at the
  calling service;
- ask for the audience it calls, `https://notebook.example.com/api` or
  `https://notebook.example.com/mcp`, and grant it the scopes it needs;
- issue its token with `sub` equal to `client_id` (or `azp`), so the Worker reads a service, and
  with `org_id` naming the organization it acts in. Without `org_id` the client is its own
  organization.

```json
{
  "iss": "https://auth.example.com",
  "sub": "client_1234567890abcdef",
  "aud": "https://notebook.example.com/api",
  "client_id": "client_1234567890abcdef",
  "org_id": "org_1234567890abcdef",
  "scope": "notebook:notes:read",
  "exp": 1798761600
}
```

A provider whose client credentials tokens carry another `sub` makes the caller read as a person:
map it in [`principal`](#when-the-provider-uses-claims-of-its-own) with `actorKind: 'service'` and
`credential: 'machine'`. A service's `auth.userId` is `null`, and an operation that declares
`actorKinds: ['user']` refuses it.

### Use a separate machine issuer

Some issuers give all machine clients the same environment audience. To admit them on an HTTP
route, configure a separate issuer with an explicit audience and bind each application to one
organization. Keep the regular user issuer and its resource URLs in place.

```ts
// nube.config.ts
tokens: {
  issuer: 'https://users.example.com',
  machine: {
    issuer: 'https://services.example.com',
    jwksUri: 'https://services.example.com/oauth2/jwks',
    audience: 'client_environment',
    clients: [{ clientId: 'client_importer', organizationId: 'org_notes' }],
  },
},
```

```ts
// Inside defineHandler({ ... }) in routes/v1/notes.get.ts
actorKinds: ['user', 'service'],
permissions: [Scope.NOTES_READ],
```

The machine token must have a valid signature, the configured issuer and audience, an expiry,
`sub` equal to `client_id`, the client's bound `org_id` and the required grants in the OAuth
`scope` string. The application can further narrow this caller in `principal`. It cannot change
that service identity or add scopes. If you use `authJwt({ clients })`, include the allowed
machine clients there too. An unrecognized application gets 401. An admitted client without
the required scope gets 403.

The policy is off by default. Each named staging or Preview environment must opt in separately.
Routes that omit `actorKinds`, require users alone or set `permissions: false` refuse this
credential. MCP keeps its resource URL. When forwarding a machine token through a Service Binding,
configure both receivers independently. A user operation still needs the original user's grant.

## Share it between services

Services of one organization admit the same callers. In a workspace, write the verifier once, in a package of your own, here with
WorkOS:

```ts
// packages/identity/index.ts
import { defineAuth } from '@arbol-ai/nube';
import type { Secret } from '@arbol-ai/nube/workos';
import { workosAuth } from '@arbol-ai/nube/workos';

/** The bindings a service needs to admit the organization's callers. */
export interface IdentityEnv {
  WORKOS_API_KEY: Secret;
  WORKOS_CONNECT_CLIENT_SECRET: Secret;
}

export const issuer = 'https://auth.example.com';

export default defineAuth<IdentityEnv>(
  workosAuth((env) => ({
    apiKey: env.WORKOS_API_KEY,
    sessions: { issuer: 'https://api.workos.com/user_management/client_app', clients: ['client_app'] },
    connect: { introspection: { client_gateway: env.WORKOS_CONNECT_CLIENT_SECRET } },
  }))
);
```

Each service then has one line, and `tokens: { issuer }` in its `nube.config.ts`:

```ts
// verifier.ts
export { default } from '@acme/identity';
```

`defineAuth<IdentityEnv>` gives `env` its type, since a package has no environment of its own. Name it there and not on
`workosAuth`, where the compiler would then miss a misspelled setting. A service that lacks one of those bindings does not
compile, and the error names it.

## Configure each environment

An environment states `tokens` key by key under `environments.<name>.tokens`, and its own origin:

```ts
// nube.config.ts
origin: 'https://notebook.example.com',
tokens: { issuer: 'https://auth.example.com' },
environments: {
  staging: {
    origin: 'https://staging.notebook.example.com',
    tokens: { issuer: 'https://auth.staging.example.com' },
  },
},
```

- **A separate host.** An environment that states its own `origin` names its audiences there, so it
  never admits production's tokens, even with the same issuer. Register its
  audiences, such as `https://staging.notebook.example.com/api`. A named environment other than
  `preview` states its `origin` to be served at that host. `preview` states none, and the build refuses one: no
  build knows a Preview's URL.
- **A separate issuer** where the provider offers separate tenants, so a person's grants in one
  environment mean nothing in another. Create the same scope strings in each.
- **Key by key.** An environment that changes `issuer` keeps the shared `jwksUri`: state its own
  `jwksUri` too when the shared options set one.
- **Its own clients.** Register the web app's redirect URIs at each URL it is served from (production and each
  Preview URL or custom-domain preview host), and its
  machine and MCP clients for each environment's audiences.

`vp build --mode staging` builds the environment, and its protected-resource metadata names its
issuer. Under `vp dev` the development token needs none of this.

## Check the setup

```sh
# The provider's metadata: its issuer must equal tokens.issuer, and its jwks_uri must be HTTPS.
curl -s https://auth.example.com/.well-known/openid-configuration
# What the Worker tells clients: the resource, the issuer and the scopes.
curl -s https://notebook.example.com/.well-known/oauth-protected-resource/api
# A call with a token the provider issued.
curl -i https://notebook.example.com/api/v1/notes -H "authorization: Bearer $ACCESS_TOKEN"
```

To compare a token's claims with this guide, decode its middle part, which is base64url JSON, on
your own machine. Never paste a real token into a website.

Whom `verifier.ts` admits needs no provider to prove: a test signs any claims with `createTestIssuer`, as
[Testing](../../.agents/skills/nube/references/testing.md) shows.

- [ ] `tokens.issuer`, the metadata's `issuer` and the tokens' `iss` are one string.
- [ ] The metadata names an HTTPS `jwks_uri`, or `tokens.jwksUri` is set.
- [ ] Access tokens are JWTs signed with an asymmetric algorithm.
- [ ] `<origin>/api`, `<origin>/mcp` and each `http.audiences` entry are registered audiences, for
      production and for each Preview URL clients call.
- [ ] Tokens carry `sub`, `client_id` or `azp`, `org_id` and the scopes, or `principal` maps them.
- [ ] Every scope the operations declare exists at the provider and is granted.
- [ ] The web app is a public client with PKCE, its redirect URIs and the API's audience, and
      `connect-src` names the provider.
- [ ] MCP clients can register and obtain a token for `<origin>/mcp` at the origin they call.
- [ ] Machine clients' tokens have `sub` equal to their client.
- [ ] Each environment has its own origin, its issuer and its registered audiences and clients.

## Troubleshooting

The Worker answers with a code and never tells its caller which check refused a token. A 401 names the
protected-resource metadata in `WWW-Authenticate`, and a 403 for a missing scope names the scopes.

Its log does tell you: `vp dev` prints the reason beside the code, `GET /api/v1/notes  401 UNAUTHORIZED (aud)  3 ms`, and a
deployed Worker writes it as the `reason` of the request's `nube.admission.rejected` line and the `nube.reason` of the call's
[span](observability.md#the-spans-of-a-call). The entry of a provider has reasons of its own too, which
[the provider's page](#provider-notes) lists.

| Answer                     | Reason       | Usual cause                                                                                                                                          | Change                                                              |
| -------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 401 `UNAUTHORIZED`         | `iss`        | A trailing slash, another tenant, another environment's provider; no `tokens.issuer` in this environment's build                                     | Make `tokens.issuer` the exact `iss`                                |
| 401 `UNAUTHORIZED`         | `aud`        | An MCP token on the API or the reverse, another origin's or environment's token, an ID token, no audience requested                                  | Register and request the audience of the surface called             |
| 401 `UNAUTHORIZED`         | `exp`        | It expired                                                                                                                                           | Renew the token                                                     |
| 401 `UNAUTHORIZED`         | `signature`  | Signed with HS256, or with a key the set lacks; no `kid` while the set holds several keys                                                            | Sign with an asymmetric key the set publishes, and name it in `kid` |
| 401 `UNAUTHORIZED`         | `opaque`     | A token that is no JWT, which an issuer may give when no audience is requested, and no `apiKey` that reads it                                        | Request the audience, or read it in `apiKey`                        |
| 401 `UNAUTHORIZED`         | `missing`    | No `Authorization: Bearer` header, or an `x-api-key` header                                                                                          | Send it as a bearer token                                           |
| 401 `UNAUTHORIZED`         | `sub`        | No `sub`                                                                                                                                             | Add the claim                                                       |
| 401 `UNAUTHORIZED`         | `caller`     | Verified, and nobody's: no `client_id` or `azp`, an organization that does not fit, such as a `sub` with `\|` and no `org_id`, or `null` of your own | Add the claims, or map them in `principal`                          |
| 401 `UNAUTHORIZED`         | your own     | Your `principal`, `accessToken` or `apiKey` answered `{ refused: 'tenant' }`, whose name is the reason                                               | Meet the rule it names                                              |
| 403 `FORBIDDEN`            | `scope`      | Missing scope (`insufficient_scope`): not created, not granted, not requested, or spelled otherwise                                                  | Create and grant the exact scope string, then request a new token   |
| 403 `FORBIDDEN`            | `credential` | The operation's `credentials` lists others than the caller presented, or its verifier does not say what that was, or names no client                 | Call with one it lists, or state `credential` in `principal`        |
| 403 `FORBIDDEN`            |              | No scope named: the operation's `actorKinds` excludes the caller, such as a client credentials token whose `sub` is not its client                   | Fix `sub`, map `actorKind` in `principal`, or widen `actorKinds`    |
| 503 `UPSTREAM_UNAVAILABLE` |              | Keys unreachable: no metadata names `tokens.issuer` exactly, it answers slowly or not at all, or `jwks_uri` is not HTTPS                             | Fix the issuer or the metadata, or set `tokens.jwksUri`             |

A 503 answers every token while the keys cannot be read, before its signature is checked, and the
next request tries again. The error in the log says which issuer has no keys, which status the provider answered, or
which setting of its entry is wrong. An answer of `principal`, `apiKey` or `accessToken` that is neither a caller nor
a refusal, and what they throw, is logged too, with the field that is wrong.
