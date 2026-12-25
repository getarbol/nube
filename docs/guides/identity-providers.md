# Connect your identity provider

A Nube Worker verifies the access tokens your identity provider issues. It calls the provider
only to read its metadata and signing keys: sign-in, organizations, membership and the scopes each
caller holds are configured at the provider. This guide lists what to set there so the Worker admits
its tokens. It applies to any OAuth 2.0 or OpenID Connect provider. Each provider names these
settings in its own words, so the guide uses the names the standards give them.

The examples use the origin `https://notebook.example.com`, the issuer `https://auth.example.com`
and the namespace `notebook`. [Authentication and scopes](authentication-and-scopes.md) describes
what the Worker does with a token.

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
  Preview's URL: register the audiences of the Previews whose clients sign in, or call a Preview with a
  token requested for its URL. [What the Worker verifies](authentication-and-scopes.md#what-the-worker-verifies)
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
exactly, letter case included, with no wildcards. A provider that prefixes or rewrites scope names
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

Return the token from `getAccessToken` in `app/main.tsx`. Here `./session` is the app's own module
around the provider's browser SDK, created once with the client's id, the redirect URI and the
API's audience. Under `vp dev` the development token still answers, and no build carries it; remove
`VITE_DEVELOPMENT_TOKEN` from `.env.development.local` to sign in for real under `vp dev`:

```tsx
// app/main.tsx
import { accessToken } from './session';

/** The access token of the person signed in, issued for https://notebook.example.com/api. */
const getAccessToken = (): Promise<string> => {
  const development: unknown = import.meta.env.VITE_DEVELOPMENT_TOKEN;
  if (typeof development === 'string') {
    return Promise.resolve(development);
  }
  return accessToken();
};
```

The browser calls the provider from the app's pages, so add the provider's origin to `connect-src`
in `public/_headers`, and to `frame-src` if its SDK renews the session in a hidden frame:

```text
/*
  Content-Security-Policy: default-src 'self'; base-uri 'self'; connect-src 'self' https://auth.example.com; …
```

See [A single-page web app](web-apps.md#sign-people-in) for the client and the development token.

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
  the provider in advance skips this step;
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

## Provider notes

Each provider below issues JWT access tokens that the Worker verifies against `tokens.issuer`, and some
also issue opaque credentials that only their own API can check. Nube tells the two apart by shape:
a JWT goes to the issuer's verification and `principal`, anything else to `apiKey`. WorkOS has an entry of its own,
since its tokens come from two issuers and are asked about live. The examples
were compiled in a generated project against this version of Nube. The request and answer
shapes come from each provider's published reference, as of December 2026: WorkOS's API reference,
Clerk's Backend API OpenAPI document and Auth0's access token profiles. Verify the grants
against your own provider in an [isolated environment](staging.md).

### WorkOS

`workosAuth` from `@arbol-ai/nube/workos` admits every credential WorkOS issues. Name the AuthKit domain as the
issuer, and say in `verifier.ts` whom the service admits:

```ts
// nube.config.ts
tokens: { issuer: 'https://auth.example.com' },
```

```ts
// verifier.ts
import { defineAuth } from '@arbol-ai/nube';
import { workosAuth } from '@arbol-ai/nube/workos';

export default defineAuth(
  workosAuth((env) => ({
    apiKey: env.WORKOS_API_KEY,
    sessions: { issuer: env.WORKOS_SESSION_ISSUER, clients: [env.WORKOS_CLIENT_ID] },
    connect: { introspection: { [env.WORKOS_CONNECT_CLIENT_ID]: env.WORKOS_CONNECT_CLIENT_SECRET } },
  }))
);
```

| Credential                                                                                                     | Admitted when                                                                    | May do                                                                    |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| A person's [AuthKit session](https://workos.com/docs/authkit/sessions)                                         | `sessions.clients` lists its application. HTTP only: a session names no resource | What the session's `permissions` and the person's roles now both grant    |
| The token of an [application a person allowed](https://workos.com/docs/authkit/connect), such as an MCP client | Its `aud` is this service, and introspection says the consent still stands       | What the token's `scope` and the person's roles now both grant            |
| A [machine's token](https://workos.com/docs/authkit/connect/m2m)                                               | Its application still exists for the same organization                           | What the application is granted now. The caller is a service              |
| An [API key](https://workos.com/docs/reference/api-keys)                                                       | WorkOS validates it                                                              | Its `permissions`; for a person's key, only those their roles still grant |

A signature alone proves what was true when a token was issued. Nube verifies it first and then asks WorkOS about the
caller, so removing a member, a role, a consent or an application takes effect on the next request. WorkOS out of reach
is asked once more, within the same five seconds, and then answers `UPSTREAM_UNAVAILABLE`, never `UNAUTHORIZED`. An
answer of WorkOS that says neither yes nor no does the same. An impersonated session, a widget's token and an agent
acting for a person are refused.

- **Session issuer.** It is `https://api.workos.com/user_management/<client id>`, or the same path at your custom
  authentication domain. Decode one session and copy its `iss`. It is not the AuthKit domain. Nube finds the signing keys
  in the issuer's metadata; `sessions.jwksUri` names them instead: `https://api.workos.com/sso/jwks/<client id>`.
- **Introspection.** List the client secret of one first-party application, by its client id. It answers for every
  application without a secret, as MCP clients are. An application with a secret answers for its own tokens alone, so
  list each of those you admit too. The first one listed must be the first-party one.
- **`connect.clients`** holds the HTTP API to the applications it lists. MCP admits any application the person allowed.
- **Leave out** `sessions` or `connect` to refuse that kind of credential. Machines and API keys are always admitted: a
  route for people alone says `actorKinds: ['user']`.
- **Wildcards.** A role may hold `notebook:*` or `notebook:notes:*`, which keeps the token of a person with many
  roles under WorkOS's size limit. `scopeGroups: ['integrations:notebook']` also lets `integrations:*` and
  `integrations:notebook:*` reach the scopes of `notebook`, so one permission covers a group of services.
- **Speed.** One request asks WorkOS three to five things. A
  [JWT template](https://workos.com/docs/authkit/jwt-templates) that adds `organization_membership_id` lets them all go
  at once. `cacheTtlMs`, zero by default, keeps an answer for up to 300,000 milliseconds: a revocation can wait that
  long, so set it only where that is acceptable. The signature, the audience and the expiry are checked every
  time, and no answer is kept past the expiry of its token or key.
- **Secrets** are Worker secrets or those of `secretsStore`: pass the binding itself, and Nube reads it.
- **A mistake in the settings.** The compiler refuses a setting that does not exist, where you write it. What only the
  environment shows, such as a variable it does not have, answers every caller `UPSTREAM_UNAVAILABLE`, and the log says what
  to correct:
  `ProjectError: workosAuth: sessions takes the issuer of a session and the client ids of the applications it admits.`

A handler reads the membership as `claims.organization_membership_id`, whatever credential the person used, and
[`workosAccess`](access.md#decide-with-workos), from the same entry, decides access to one resource with it.
[`workosConnections` and `workosLogins`](provider-integrations.md#the-accounts-an-organization-connected) read the accounts
an organization connected at another service. To read anything else of WorkOS, use its own SDK in `context.ts`. Check
[features](features.md#from-the-tokens-claims) separately.

Each row of the table is a [credential](authentication-and-scopes.md#choose-what-a-caller-may-present): `session`, `consent`,
`machine` and `api_key`. Roles grant the same scopes whichever it is, so an operation for a person at your own screen, such as
one that takes a password, says `credentials: ['session']` in its contract.

#### Share it between services

Services of one organization admit the same callers. In a workspace, write the verifier once, in a package of your own:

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

### Auth0

Auth0 issues no API keys for your API: every credential is a JWT, so no `apiKey` is needed.

- `permissions` holds the caller's permissions only when the API enables RBAC and **Add Permissions
  in the Access Token**. Name those permissions as Nube scopes, such as `notebook:notes:read`.
- `org_id` names the organization only when the user signed in through Auth0 Organizations. Without
  it the caller is its own organization.
- A client credentials token's `sub` is `<client_id>@clients`, never its `azp`, so `principalOf`
  reads a person. Mark it a service in `principal`: the Auth0 token profile says
  `gty: "client-credentials"`, and the RFC 9068 profile, which has no `gty`, keeps the suffix.

```ts
// verifier.ts
import { defineAuth, principalOf } from '@arbol-ai/nube';

export default defineAuth({
  principal(claims) {
    const caller = principalOf(claims);
    if (!caller) {
      return null;
    }
    // A client-credentials token names the client as `<client>@clients`, never equal to `azp`.
    // The RFC 9068 profile carries no `gty`, so the suffix tells it too.
    const isMachine = claims.gty === 'client-credentials' || caller.actorId.endsWith('@clients');
    if (!isMachine) {
      return caller;
    }
    return { ...caller, actorKind: 'service' as const, credential: 'machine' as const };
  },
});
```

### Clerk

A Clerk session token, version 2, names the active organization in `o.id`. Its permissions are not a
list: `o.per` names the permissions, `fea` the features, and `o.fpm` holds, for each feature, a
bitmask over `o.per`. A `principal` turns them into scopes, and refuses a session with no active organization. Clerk's opaque API keys (`ak_…`) and
M2M tokens (`mt_…`) go to `apiKey`, which checks them with Clerk's Backend API:
`POST https://api.clerk.com/v1/api_keys/verify` with `{ "secret": key }`, and
`POST https://api.clerk.com/v1/m2m_tokens/verify` with `{ "token": key }`, both authenticated with
the Clerk secret key. Each answers 404 for a credential it does not know, and `subject`, `scopes`,
`revoked` and `expired` for one it does. An M2M token Clerk issues as a JWT is verified against the
issuer like a session token.

```ts
// verifier.ts
import { defineAuth, principalOf } from '@arbol-ai/nube';
import type { Claims } from '@arbol-ai/nube';

declare global {
  interface Env {
    /** The Clerk secret key that verifies API keys and M2M tokens: a Worker secret. */
    CLERK_SECRET_KEY: string;
  }
}

/** This service's namespace, the first part of each scope it declares. */
const NAMESPACE = 'notebook';

/** The comma-separated entries of a Clerk claim, empty when it is absent. */
const listOf = (entry: unknown): string[] =>
  typeof entry === 'string' && entry !== '' ? entry.split(',') : [];

/**
 * The permissions of a Clerk session token, version 2: `fpm[i]` is a bitmask over `o.per` for the
 * feature `fea[i]`, and only organization features (`o:`) carry organization permissions.
 */
const sessionScopes = (claims: Claims): string[] => {
  const organization = claims.o;
  if (typeof organization !== 'object' || organization === null) {
    return [];
  }
  const { per, fpm } = organization as Record<string, unknown>;
  const permissions = listOf(per);
  const masks = listOf(fpm).map(Number);
  const features = listOf(claims.fea);
  const scopes = features.flatMap((feature, index) => {
    const mask = masks[index] ?? 0;
    if (!feature.startsWith('o:')) {
      return [];
    }
    const resource = feature.slice(2);
    return permissions
      .filter((_, bit) => ((mask >> bit) & 1) === 1)
      .map((permission) => `${NAMESPACE}:${resource}:${permission}`);
  });
  return scopes;
};

/** Asks Clerk's Backend API about an opaque credential: `null` when Clerk does not know it. */
const verified = async (env: Env, path: string, body: object): Promise<Record<string, unknown> | null> => {
  const response = await fetch(`https://api.clerk.com/v1${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status === 400 || response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Clerk answered ${response.status}`);
  }
  const answer = (await response.json()) as Record<string, unknown>;
  if (answer.revoked === true || answer.expired === true) {
    return null;
  }
  return answer;
};

export default defineAuth({
  // A session token: the organization is `o.id`, and the permissions come from `o.per`, `o.fpm` and `fea`.
  principal(claims) {
    const caller = principalOf(claims);
    const organization = claims.o as { id?: unknown } | undefined;
    if (!caller || typeof organization?.id !== 'string') {
      return null;
    }
    return { ...caller, organizationId: organization.id, scopes: sessionScopes(claims) };
  },
  // An API key (`ak_…`) or an opaque M2M token (`mt_…`): Clerk's Backend API checks it.
  async apiKey(key, context) {
    if (key.startsWith('mt_')) {
      const token = await verified(context.env, '/m2m_tokens/verify', { token: key });
      if (!token || typeof token.subject !== 'string') {
        return null;
      }
      // An M2M token names a machine, never an organization: this service keeps its own
      // mapping from machine to organization (here, the machine is its own tenant).
      const machine = {
        actorId: token.subject,
        actorKind: 'service' as const,
        organizationId: token.subject,
        scopes: [`${NAMESPACE}:notes:read`],
        clientId: token.subject,
      };
      return machine;
    }
    const found = await verified(context.env, '/api_keys/verify', { secret: key });
    if (!found || typeof found.subject !== 'string' || typeof found.id !== 'string') {
      return null;
    }
    // The subject is the key's owner: `org_…` for an organization, `user_…` or `mch_…` otherwise.
    if (!found.subject.startsWith('org_')) {
      return null;
    }
    const scopes = Array.isArray(found.scopes)
      ? found.scopes.filter((scope) => typeof scope === 'string')
      : [];
    const holder = {
      actorId: found.id,
      actorKind: 'service' as const,
      organizationId: found.subject,
      scopes,
      clientId: found.id,
    };
    return holder;
  },
});
```

Keep `CLERK_SECRET_KEY` in a Worker secret. An API key's `scopes` are the strings set when it was
created, so create them as Nube scopes. An M2M token's `scopes` name the machines it may call,
not permissions, so the service decides what a machine may do.

Clerk Billing's plan features are in `fea` too. [`features.ts`](features.md) reads them from the
claims:

```ts
// features.ts
import { defineFeatures } from '@arbol-ai/nube';

/** The features of Clerk Billing plans this service checks, by their Clerk feature slugs. */
export const Feature = defineFeatures({
  features: { CALENDAR_SYNC: 'calendar-sync', ANALYTICS: 'analytics' },
  // `fea` lists the session's features, `o:` for the active organization's plan and `u:` for the user's.
  resolve({ claims }) {
    if (typeof claims.fea !== 'string') {
      return [];
    }
    const enabled = claims.fea
      .split(',')
      .filter((feature) => feature.startsWith('o:'))
      .map((feature) => feature.slice(2));
    return enabled;
  },
});
```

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
[span](observability.md#the-spans-of-a-call).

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
next request tries again. The error in the log says which issuer has no keys, which status WorkOS answered `workosAuth`, or
which of its settings is wrong. An answer of `principal`, `apiKey` or `accessToken` that is neither a caller nor
a refusal, and what they throw, is logged too, with the field that is wrong.
