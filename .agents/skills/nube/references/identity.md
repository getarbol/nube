# Identity and permissions

## Determine who is calling

Nube bundles no identity provider. A caller presents an OAuth 2.0 access token and the
Worker verifies it against the keys its issuer publishes. Name the issuer in `nube.config.ts`.
Any OAuth 2.0 or OpenID Connect issuer that signs JWT access tokens works.

```ts
// nube.config.ts
origin: 'https://notebook.example.com',
tokens: { issuer: 'https://auth.example.com' },
environments: {
  preview: { tokens: { issuer: 'https://auth.preview.example.com' } },
},
```

`issuer` is the `iss` claim exactly, trailing slash included. Each JWT bearer is verified as an
access token ([RFC 9068](https://www.rfc-editor.org/rfc/rfc9068.html)): signature by an asymmetric
algorithm against the issuer's published keys, then `iss`, `aud`, expiry and a subject. Any other
bearer goes to `apiKey`, below. An MCP token's `aud` is `<origin>/mcp`; an API token's is
`<origin><basePath>` or one of `http.audiences`. On a Preview the origin is the host the request
reached, so a token for one host is refused on another.

If a separate machine issuer uses an environment-wide audience, configure `tokens.machine`
with its own `issuer`, `audience`, optional `jwksUri` and a list of `clients` with `clientId`
and `organizationId`. Require scopes and explicitly include `'service'` in the HTTP route's
`actorKinds`. Keep user-only routes and MCP on the user issuer. Each named staging or Preview
environment needs its own machine configuration.

A refused token is 401 `UNAUTHORIZED`, a missing scope 403 `FORBIDDEN`, and unreadable issuer
metadata or keys 503 `UPSTREAM_UNAVAILABLE`: never a refusal, never an admission. The
[authentication guide](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md) is the reference for the audiences, the claims
`readPrincipal` reads (`sub`, `client_id`, `org_id`, `scope`), `jwksUri`, the development token and
OAuth discovery.

### Extend verification in code

Code lives in `auth.ts` at the project root, beside `Scope`. Its default export is
`defineAuth({ principal?, accessToken?, apiKey?, issuerScopes?, checkScopes?, challenge?, resourceMetadataUrl?, resources? })`.
The issuer, its keys and the audience stay in `nube.config.ts`: naming one here throws.

| Need | Use | What still runs |
| --- | --- | --- |
| The issuer names its organization, scopes or client in claims of its own | `principal(claims, context)` returns a `TokenPrincipal`, or refuses | Signature, issuer, audience and expiry, before your mapping |
| A credential that is not a JWT: an API key, an opaque token another service introspects | `apiKey(key, context)` returns a `TokenPrincipal` with optional `claims`, or refuses | Scope admission. A JWT never reaches it, and the issuer still verifies every JWT |
| Tokens of several issuers, or a provider that must be asked about each one | `accessToken(token, context)` answers as `apiKey` does | Scope admission. It replaces the whole check, `principal` and `tokens.machine` |

Each refuses with `null`, or with `{ refused: 'tenant' }` to say why in the log alone: a lowercase name you write, never
the value of a claim. When the issuer has a scope of its own that a token needs, such as one that puts the organization in
it, name it in `issuerScopes`: an MCP client asks for the scopes your metadata and challenges name and for no other.

Write a rule about one operation by its name, `context.operation === 'createNote'`, never by `request.url`, which has
several spellings. The type check refuses a name no operation has, here and in `context.ts`, a middleware, `meter.ts` and
`capture.ts`.

For opaque keys, `apiKey({ prefix, verify })` from `@arbol-ai/nube/api-key` adapts
`verify(key, env)` to this callback. An admitted key is kept thirty seconds, so a revoked one may work that long: `cacheTtlMs: 0` asks every time.
For JWTs, `authJwt({ requireOrganization: true, clients })` from `@arbol-ai/nube/auth-jwt`
can narrow the verified claims in `principal`. Keep both callbacks inside one `defineAuth`.

A `TokenPrincipal` is strict: `actorId`, `actorKind: 'user' | 'service'`, `organizationId`,
`scopes`, and an optional `clientId` and `credential`. `actorKind` alone says whether the caller is a person
or a service, and `credential` what it presented: `session`, `consent`, `machine` or `api_key`. An
organization ID is a letter or digit followed by up to 127 letters, digits, `_` and `-`. Anything else
answers 401. Return `clientId`: without one the handler receives no `authority`, `auth.permissions` is
empty and an operation with `conditionalScopes` or `credentials` answers `FORBIDDEN`.

`apiKey` answers the caller, or refuses a key it does not know (401); a throw answers 503
`UPSTREAM_UNAVAILABLE`, since the service that knows the key did not answer. It owns the key's
whole policy: check it with the service that issued it or against a digest you keep, and check
expiry and tenant yourself. For an opaque access token, also refuse an audience that is not in
`context.expected.audience`. The key is never forwarded as `authority.token`. Every credential
arrives as `Authorization: Bearer`. The [authentication guide](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#admit-an-api-key)
has both `defineAuth` examples.

With WorkOS, Auth0 or Clerk, never write that check by hand. Read the provider's page and give `defineAuth` its entry:

| Provider | In `auth.ts` | Its page |
| --- | --- | --- |
| WorkOS | `defineAuth(workosAuth((env) => …))`, of `@arbol-ai/nube/workos` | [WorkOS](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md) |
| Auth0 | `defineAuth(auth0Auth((env) => …))`, of `@arbol-ai/nube/auth0` | [Auth0](https://github.com/getarbol/nube/blob/main/docs/guides/auth0.md) |
| Clerk | `defineAuth(clerkAuth((env) => …))`, of `@arbol-ai/nube/clerk` | [Clerk](https://github.com/getarbol/nube/blob/main/docs/guides/clerk.md) |

State `sessions` only when people use your own web app, and `connect` only when the service admits applications that people allow,
such as MCP clients. Machines and API keys are admitted without a setting, so a route for people alone says `actorKinds: ['user']`.
Keep routes and `lib/` free of the provider's names, claims and id formats: then
[changing it](https://github.com/getarbol/nube/blob/main/docs/guides/identity-providers.md#change-provider) touches no route. In a package that several services share,
`defineAuth<IdentityEnv>(…)` names the environment it reads.

Keep client secrets at the calling service and send only the resulting token over HTTPS.
Never replace verification with a JWT decoder that skips the signature, a header carrying
an organization or an `apiKey` that admits every key. Decide `actorKind` from the verified credential,
never from request headers. Before retiring a verifier, inventory its issuer, audience,
tenant and client restrictions. Disable development tokens with
`tokens: { development: false }` where real admission is required.

## Declare the permission once

1. Record the product namespace and the business action, e.g. `notebook:notes:read`. A scope
   is `<namespace>:<resource>:<action>` in lowercase kebab-case segments. The namespace is
   `namespace` in `nube.config.ts`, by default the service's name.
2. The issuer grants scopes and the framework keeps no list of them. Create the scope at your
   identity provider and grant it to the people and clients that need it. When the issuer
   spells scopes differently, map them to these names in `principal`.
3. Name the scopes once with `defineScopes` in `auth.ts`, which routes import as `#auth`. Each
   resource lists its actions (`notes: ['read', 'write']` names `Scope.NOTES_READ` and
   `Scope.NOTES_WRITE`); an UPPER_SNAKE_CASE name maps one scope of its own, for a constraint
   such as `NOTES_READ_OWN: 'notes:read:own'`. The namespace is added in front and each entry is
   typed as its literal. `nube prepare` registers this `Scope`, so `permissions` and
   `conditionalScopes` accept only its scopes and the `externalScopes`.
   [Design scopes](https://github.com/getarbol/nube/blob/main/docs/guides/scopes.md) has the action vocabulary, roles and a set of 113.
4. Run `vp exec nube check --json` and inspect `.nube/permissions.md`. Review who holds
   each scope at the issuer separately. A declaration grants nothing.

```ts
// auth.ts
import { defineScopes } from '@arbol-ai/nube';

export const Scope = defineScopes('notebook', {
  notes: ['read', 'write', 'delete'], // Scope.NOTES_READ is 'notebook:notes:read'
  'care-plans': ['read', 'write', 'approve'], // Scope.CARE_PLANS_APPROVE
});
```

Declare `permissions: [Scope.NOTES_READ]` on the operation. For a scope another service
issues, add its exact name to `externalScopes`. Declare `conditionalScopes` for privileged
fields and enforce them in the handler against `authority.scopes`.

Name the roles the product starts with beside the scopes, and let the identity provider hold and assign them:

```ts
export const roles = defineRoles({
  viewer: [Scope.NOTES_READ],
  editor: ['viewer', Scope.NOTES_WRITE], // a role declared before it, and one more scope
  admin: ['notebook:*'],
});
```

- `vp exec nube roles` says what each may call, which operations no role may and which scopes nothing asks for. Run it after you add a
  route or a scope, and give the new scope to the roles that need it.
- `vp exec nube roles --workos` compares them with the WorkOS environment of `WORKOS_API_KEY` and only reads. `--push` writes
  there: show the person the plan first and push only when they ask. With Auth0 and Clerk, create them by hand. Clerk's permissions
  name no service: `notebook:notes:read` is `org:notes:read` there.
- Never compare a role name in code. A handler asks `auth.hasPermission(Scope.X)`, a page `can(me.permissions, api.notes.update)`
  of `@arbol-ai/nube/client`, and a test hands `roles.editor` as the caller's `permissions`.
- A role for one service holds that service's scopes and carries its name (`notebook-editor`). A
  route that needs another service's scope lists it in `externalScopes`, never that service's role.
- A route never lists a wildcard, and a caller may be granted one: `laboratory:*` or `laboratory:results:*` admits them to every scope
  under it, those added later too. Keep it for a role such as `admin`.
- Check the actual grant. WorkOS AuthKit sessions and Connect tokens carry different claims.
  Limit roles to the scopes their holders use. The rendered JWT template has a 3,072-byte limit.
- A role on one record (a project's editor) is not a scope. The route's `access` asks about it, as
  [below](#enforce-the-second-decision); whether the caller wrote the record is the handler's question to its store.
  [Design scopes](https://github.com/getarbol/nube/blob/main/docs/guides/scopes.md#roles-live-in-the-identity-provider)
  covers shared issuers.

## Choose the permission expression

Use the same list in file routes and standalone tools.

| Intent | Declaration |
| --- | --- |
| One scope | `permissions: [Scope.NOTES_READ]` |
| Every scope | `permissions: [Scope.NOTES_READ, Scope.NOTES_WRITE]` |
| At least one scope | `permissions: [Scope.NOTES_READ, Scope.NOTES_WRITE], scopeMatch: 'any'` |
| No scope | `permissions: false` |

Several scopes are all required unless `scopeMatch` is `'any'`. Set `scopeMatch` only with
several scopes. Never use an empty list or a duplicate. Omission asks Nube for the default
scope: `<namespace>:<resource>:read` or `:write` from a route's path, and
`<namespace>:<file>:read` or `:write` for a standalone tool. `permissions: false` is an
explicit server decision for authenticated calls requiring no scope. A public webhook needs
separate verification. Directly composed Workers use the same declarations and permission rules.

## Require a feature the organization enabled

A scope says the caller is allowed; a feature says the organization has the thing: a plan
entitlement, a flag or a connected integration. Never mint a scope per plan.

- Name the features once with `defineFeatures` in `features.ts`, exported as `const Feature` and
  imported by routes as `#features` (add `"#features": "./features.ts"` to `package.json` imports).
  `resolve` answers the enabled slugs from `{ principal, claims, env, features }`: `fromClaims`
  for the `entitlements` and `feature_flags` claims, a Flagship binding, a cached `fetch` to the
  identity provider's organization resources, or your own table scoped by `organizationId`.
- Declare `requires: Feature.CALENDAR_SYNC` (or a list, all required) on the route or tool. An
  organization without it answers 403 `FEATURE_NOT_ENABLED` with `features` listing the missing
  slugs, before the input is read; MCP hides the tool from it.
- Ask inside a handler with `await features.has(Feature.ANALYTICS)`. `resolve` runs at most once
  per request and only when something asks. A throw or a wrong answer is 503
  `UPSTREAM_UNAVAILABLE`, over three seconds 504 `UPSTREAM_TIMEOUT`: it fails closed.
- Claims share the token's size budget; use Flagship or a
  lookup for many features. A record's access is still the handler's decision, answered with the
  record's own not-found. See [features](https://github.com/getarbol/nube/blob/main/docs/guides/features.md).

## Enforce the second decision

The receiving Worker verifies the forwarded token, checks its own scopes and resolves resource
access for that original user and organization. Never accept a membership id from the calling
Worker's headers or body. See the [resource example](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#check-one-resource).

- Use `auth.organizationId`, `auth.permissions` and `auth.hasPermission(...)`. Narrow
  `auth.userId` before authored actions: it is `null` for a service. Declare
  `actorKinds: ['user']` for an operation only people may call. Check verified `authority`
  for surface, scopes and client id and fail closed if a required fact is absent. It is
  absent when no HTTP or MCP admission verified the call, and for a token that names no client.
- Declare `credentials: ['session']` for an operation only a person at your own screen may call,
  such as one that takes a password: the same scopes may come by the consent an application was given, a
  machine's token or an API key. `workosAuth`, `auth0Auth` and `clerkAuth` say which it was; with a `principal` of your own,
  state `credential` in its answer first, since a caller of whom nobody says it is refused. Never
  infer it from claims in a handler. The
  [guide](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#choose-what-a-caller-may-present)
  has the four and who says each.
- `claims` holds the verified token's claims, or the `claims` an `apiKey` returned. Narrow a claim
  to its type before use. `authority.token` is the caller's verified access token, for calling
  another service as the same caller. It is present only for a token the issuer signed, so
  not for an API key or the development token. Never log, store or return it.
- A resource grant is a separate decision. Name the resource and who decides in `policy.ts` with
  `definePolicy`, and state `access: { action: 'edit', resource: 'project', id: 'projectId' }` in
  the contract, where `id` is an input field. Ask `access.check` in a handler only for a resource
  the input does not name, and `access.list` once for a list, never per row. Await every verb of `access`: a promise is
  always true, and a call that answers without awaiting one fails with `INTERNAL_ERROR`. `workosPolicy` asks
  WorkOS FGA, and `auth0Policy` Auth0 FGA. With Auth0 FGA, every type of the authorization model declares
  `organization`, and the store is told who joins and leaves each. Never call such a service from a handler, and
  keep the tenant filter in every query. See the
  [access guide](https://github.com/getarbol/nube/blob/main/docs/guides/access.md).
- A handler also writes that access, for a type that `policy.ts` states as `{ parent, actions, roles }`:
  `access.register(type, id, { parent })`, `access.grant(type, id, { user, role })`, or `{ group, role }`, and
  `access.revoke` and `access.unregister`. Each says how things are to end, so a retry finishes. Never wrap them in a
  client, a queue or a compensation of your own, and make none inside a database transaction.
  - Creating writes the access first and the row last. Moving and deleting write the row first, and go on to the access
    when the row is already gone. Remove the rows below with it: `unregister` forgets them too.
  - Make the id in the handler. `register` also moves what exists, so an id from the caller could be another's.
  - Ask `access.check` about each second resource the input names, such as the workspace a project moves to. List in the
    input's `role` only what its caller may give. `grant` and `revoke` take an owner's role as any other: refuse that
    first, with `access.listPeople`, or a project may be left with no owner.
- For a page, `access.listActions(type, id)` answers what the caller may do, so it shows only what will work, and
  `access.listPeople(type, id, action)` who else may, with names and emails: state an access such as `share` on its route.
- The secret an `apiKey` uses to check keys with their issuer is a Worker secret, `bindings.secret()` in `env`. One the
  account's Secrets Store keeps is named in `secretsStore: { id, secrets }`.

Document the following row for each sensitive action. Record actual eligibility per environment
and keep assignments, IDs and secret values out of the guide.

| Action | Permission and scope | Eligible callers | Additional check | Denial and recovery |
| --- | --- | --- | --- | --- |
| Read a private note | `notebook:notes:read`, organization | People and services whose token carries the scope | Same organization and visible note | 403 for missing permission, 404 for an inaccessible note |

