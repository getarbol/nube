# Clerk

What to create at [Clerk](https://clerk.com/docs), and what to write, when it signs in the people who use your project. Here the
project is served at `https://notebook.example.com` and the Frontend API of your Clerk instance is at `https://clerk.example.com`.
[Connect your identity provider](identity-providers.md) holds what every provider has in common.

## Set it up

At Clerk, in the development instance and again in the production one:

1. **Organizations**, with
   [**Membership required**](https://clerk.com/docs/guides/organizations/configure#enable-organizations). A caller always acts in
   one, which a handler reads as `auth.organizationId`. A person without one is refused.
2. **A permission for each scope** of `auth.ts`, under
   [**Roles & Permissions**](https://clerk.com/docs/guides/organizations/control-access/roles-and-permissions), and the
   permissions in the roles that should have them. A permission is `org:<feature>:<permission>`, in lowercase letters, digits and
   underscores:

   | Scope                      | Permission            |
   | -------------------------- | --------------------- |
   | `notebook:notes:read`      | `org:notes:read`      |
   | `notebook:care-plans:read` | `org:care_plans:read` |
   | `notebook:tasks:read:own`  | `org:tasks:read_own`  |

3. **The secret key**, on the [**API keys**](https://dashboard.clerk.com/~/api-keys) page, which shows the Frontend API URL too.
   Leave it without an IP allowlist: every Worker reaches Clerk from
   [one shared address](https://clerk.com/docs/guides/secure/secret-key-ip-allowlist).

In the project:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://notebook.example.com',
  compatibilityDate: '2026-12-21',
  env: { CLERK_SECRET_KEY: bindings.secret() },
  tokens: {
    // The Frontend API URL of the instance.
    issuer: 'https://clerk.example.com',
    // What the OpenAPI document names. Clerk's are not the usual ones.
    authorizationUrl: 'https://clerk.example.com/oauth/authorize',
    tokenUrl: 'https://clerk.example.com/oauth/token',
  },
  environments: {
    preview: { tokens: { issuer: 'https://your-app.clerk.accounts.dev' } },
  },
});
```

- **A permission names no service.** Two services on one instance that both have a `notes` feature share its permissions. Name the
  features apart when that is not what you want. For the same reason one service cannot require both `notebook:notes:read` and
  `directory:notes:read`, a scope of another in [`externalScopes`](scopes.md#scopes-of-other-services): they are one permission, and `nube check` refuses them.
- **With Clerk Billing on**, a permission counts only
  [while the organization's plan includes its feature](https://clerk.com/docs/react/guides/billing/for-b2b). Add the features of
  your scopes to the plans that should have them, and see [features from a plan](features.md#from-a-clerk-billing-plan).
- **Each environment has one instance**: its issuer in `tokens`, and the secret key of the same instance as
  [the environment's own value](bindings.md#bindings-per-environment) of the secret. Production keys work
  [only on your own domain](https://clerk.com/docs/guides/development/managing-environments), so a Preview on `workers.dev` uses the
  development instance.

## Admit callers

```ts
// verifier.ts
import { defineAuth } from '@arbol-ai/nube';
import { clerkAuth } from '@arbol-ai/nube/clerk';

export default defineAuth(
  clerkAuth((env) => ({ secretKey: env.CLERK_SECRET_KEY, sessions: {}, connect: {} }))
);
```

| Credential                                                                                                                                    | Admitted when                                                                                              | May do                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| A person's [session](https://clerk.com/docs/guides/sessions/session-tokens)                                                                   | A page of this service's origin asked for it, for an active organization. HTTP only: it names no resource  | What the person's role granted when Clerk signed it, less than a minute ago |
| The token of an [application a person allowed](https://clerk.com/docs/guides/configure/auth-strategies/oauth/overview), such as an MCP client | Its `aud` is this service, Clerk says that it still stands, and the person is a member of the organization | What the person allowed the application and their role grants now, both     |
| An organization's [API key](https://clerk.com/docs/guides/development/machine-auth/api-keys)                                                  | Clerk says that it still stands                                                                            | The scopes it was created with. The caller is a service                     |

Each is a [credential](authentication-and-scopes.md#choose-what-a-caller-may-present) of a contract: `session`, `consent` and
`api_key`. In a handler `authority.clientId` is the page's origin, the application or the key, and `principal.actorId` the person or,
for a key, the organization.

- **`sessions`** opens the HTTP API to people signed in to your own web app. For an app served elsewhere, list its origin:
  `sessions: { origins: ['https://app.example.com'] }`.
- **`connect`** opens MCP and the HTTP API to applications that people allowed. `connect: { clients: ['…'] }` holds the HTTP API to
  the ones it lists. MCP admits whichever the person allowed.
- **Leave out** either to refuse that kind of credential. Organizations' API keys are always admitted: a route for people alone
  says `actorKinds: ['user']`.
- **How often Clerk is asked.** Never about a session, which lives a minute, so somebody who loses a role keeps it for that minute at
  most. On every request about the others: two questions at once about an application, and one about a key. `cacheTtlMs`, zero by
  default, keeps an answer for up to 300,000 milliseconds, and a revocation can then wait that long.
- **When Clerk does not answer**, or its answer decides nothing, the caller gets `UPSTREAM_UNAVAILABLE`, never `UNAUTHORIZED`.
- **Always refused**: a session that somebody else, or an AI agent, uses in the person's place, an ID token, the token of a
  [JWT template](https://clerk.com/docs/guides/sessions/jwt-templates), a machine's token and the API key of a person, which names no
  organization.
- **A mistake in the settings.** The compiler refuses a setting that does not exist, where you write it. What only the environment
  shows, such as a development key beside a production issuer, answers `UPSTREAM_UNAVAILABLE`, and the log says what to correct.

To read anything else of Clerk, such as a person's name, use its own SDK in `context.ts`.

## Sign people in to the web app

Add the part of [Clerk's SDK](https://clerk.com/docs/guides/development/sdk-development/frontend-only) that loads it in a browser to
the project, and call `clerkSession`, which works over it, in `app/auth.tsx`:

```sh
bun add @clerk/shared@4.55.0
```

```tsx
// app/auth.tsx
import { clerkSession } from '@arbol-ai/nube/clerk/react';

export const { Authenticated, getAccessToken, useSession } = clerkSession({
  publishableKey: import.meta.env.MODE === 'production' ? 'pk_live_YOUR_KEY' : 'pk_test_YOUR_KEY',
  // Under `vp dev` everybody is the local developer. No build carries the token.
  developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
});
```

The rest of the app stays as it is, since `app/main.tsx` and the pages know only [these three names](web-apps.md#sign-people-in).
What the app does when a sign-in fails, when somebody else signs in and on Back is the same for every provider.

Let the page load Clerk's SDK and reach the instance, with the
[addresses Clerk asks for](https://clerk.com/docs/guides/secure/best-practices/csp-headers), in the policy of `public/_headers`, which
is one line:

```text
connect-src 'self' https://clerk.example.com https://*.protect.clerk.com:*;
frame-src https://challenges.cloudflare.com https://*.protect.clerk.com;
script-src 'self' https://clerk.example.com https://challenges.cloudflare.com https://*.protect.clerk.com;
worker-src 'self' blob:;
```

One file serves every build, so name the development instance beside the production one in `connect-src` and `script-src`. To show
people's pictures, add `https://img.clerk.com` to `img-src`.

- **The publishable key is no secret**, and names the instance: the one of `tokens.issuer` in the same environment.
- **People sign in on the pages that Clerk hosts**, and come back to `/callback`, which opens the page they were on.
- **Whoever still has something to do at Clerk**, such as choosing an organization, is sent to that page. They use the app once it is
  done.
- **The page loads the SDK from your instance**, so the app does not carry it, and Clerk corrects it within its major version. Clerk
  keeps the session in its cookies and renews the token each minute.
- **Offer a reload on a page that failed with `UNAUTHORIZED`.** The person signs in and comes back to the same address.
- **A native app has no origin**, so its sessions are refused. It signs in as an application, which `connect` admits.
- **Under `vp dev`** nobody signs in: the development token answers. To try the real thing, use the development instance and remove
  `VITE_DEVELOPMENT_TOKEN` from `.env.development.local`.

| What a person sees                                 | What is missing                                                                                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ten blank seconds, then "We could not sign you in" | `script-src`, or the host of the instance, which the publishable key names                                                                                  |
| "We could not sign you in", right away             | `connect-src`, or a production key outside [your own domain](https://clerk.com/docs/guides/development/managing-environments). The console says what failed |
| The app, where every call answers `UNAUTHORIZED`   | An active organization: turn on **Membership required**. The log says [`o`](#when-a-caller-is-refused)                                                      |

## Let MCP clients connect

At Clerk:

1. **The server.** Under **Agents**, [**MCP servers**](https://dashboard.clerk.com/~/agents/mcp-servers), add
   `https://notebook.example.com/mcp`, exactly as the client calls it, and select **Allow public clients to connect**. The first server
   of an instance [turns on audience claims](https://clerk.com/docs/guides/ai/mcp/cloudflare-workers). An instance that had one turns
   on **Include Audience**, under **OAuth applications**, **Settings**.
2. **The scopes.** Under **OAuth applications**, **Scopes**, create each scope of `auth.ts` with the same text.
3. **What a client may ask for.** Under **Settings**, **Client onboarding**, put those scopes and `user:org:read` in **Allowed scopes
   for dynamic clients**, and `user:org:read` in **Default scopes for dynamic clients** too. Clerk answers `invalid_scope` to a client
   that [asks for any other](https://clerk.com/docs/nextjs/guides/ai/mcp/step-up-scopes).

Then check it with [Clerk's CLI](https://clerk.com/docs/guides/ai/mcp/register-with-cli), which can do the first step too, with
`configure`:

```sh
clerk agents mcp check https://notebook.example.com/mcp --instance prod
```

- **The organization.** `user:org:read` makes Clerk ask the person
  [which organization the application may act in](https://clerk.com/docs/guides/configure/auth-strategies/oauth/how-clerk-implements-oauth#organizations-and-oauth).
  Nube tells every client to ask for it. When the person allows several, the caller acts in the first. To change it, they connect
  again.
- **A tool the person does not see** needs a scope that they did not allow or that their role does not grant. A role needs the
  permission as well: `org:notes:read` for `notebook:notes:read`.
- **An application that calls the HTTP API** asks for `https://notebook.example.com/api` as its `resource`. The token of one that asks
  for none [names no audience](https://clerk.com/docs/guides/configure/auth-strategies/oauth/verify-oauth-tokens), and is refused.
- **Tokens may be JWTs or opaque**, as the instance says in
  [**Access token format**](https://clerk.com/docs/guides/configure/auth-strategies/oauth/how-clerk-implements-oauth#access-token-format).
  Both are admitted alike.

## Let machines call

A machine calls with an API key of the organization it acts for. Under
[**API keys**](https://clerk.com/docs/guides/development/machine-auth/api-keys#prerequisites), enable them, and create each one from
your own backend with the scopes it needs. The answer holds the key as `secret`, only this once:

```sh
curl https://api.clerk.com/v1/api_keys \
  -H "authorization: Bearer $CLERK_SECRET_KEY" -H 'content-type: application/json' \
  -d '{ "name": "Importer", "subject": "org_…", "scopes": ["notebook:notes:read"] }'
```

The machine sends it as `authorization: Bearer ak_…`, to the HTTP API or to MCP.

- **A key that somebody creates in Clerk's components** has no scopes, so it opens nothing that asks for one.
- **Clerk's machine tokens** (M2M) are refused, since they name a machine and
  [no organization](https://clerk.com/docs/guides/development/machine-auth/m2m-tokens). Give the machine a key of the organization.

## Decide access to one resource

Clerk says what a role may do in the whole organization, not who may open one project. For that question, `access.ts` asks your own
table of grants, or a service that speaks OpenID AuthZEN, as [Decide access to one resource](access.md) shows. AuthZEN is a standard for
asking who may do what. It is not Auth0, the company, whose entry is `/auth0`.

## Test it

`createTestClerk` stands in for your instance, so a test proves whom your own `verifier.ts` admits, without a network or an account:

```ts
// tests/callers.test.ts
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestClerk, createTestHandler } from '@arbol-ai/nube/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import { app } from '../.nube/app';
import { application, worker } from '../.nube/config';
import { Scope } from '../auth';

const { origin, tokens } = application;
const clerk = createTestClerk({ issuer: tokens.issuer, origin, permissions: [Scope.NOTES_READ] });
const handler = createTestHandler(app, {
  ...worker.http,
  // When the project serves MCP.
  transports: [mcp({ scope: false })],
});

beforeEach(() => {
  vi.stubGlobal('fetch', clerk.fetch());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  ['session', 200],
  ['consent', 200],
  ['organizationKey', 200],
] as const)('answers the notes to a caller with a %s', async (kind, status) => {
  const headers = { authorization: `Bearer ${clerk.tokens[kind]}` };
  const response = await handler(new Request(`${origin}/api/v1/notes`, { headers }), clerk.env);
  expect(response.status).toBe(status);
});
```

- **`permissions`** are the scopes that all three have. With `[]`, each is a caller who may do nothing.
- **A second stand-in** is somebody else, over the same `fetch`: with `organizationId: 'org_OTHER'` a session of another customer, who
  must not read the first one's notes, and with another `origin` a session of another site. Only its own `fetch` knows its application
  and its key, so stub that one to send them.
- **`clientId`** names the application, for a `verifier.ts` that lists some in `connect.clients`. **`audience`** names what it may call,
  for an API that does not answer below `/api`.
- **`clerk.asked`** lists what Clerk was asked, and `clerk.outage.isDown = true` makes its API stop answering.
- **Give `fetch` a function** when your own code asks Clerk or anyone else: `clerk.fetch((request) => …)` answers the rest.

A test says nothing of your instance. Before you ship, sign in to a Preview, and check the MCP server
[with Clerk's CLI](#let-mcp-clients-connect).

## When a caller is refused

The caller gets the same 401 for every reason. The log says [which one it was](identity-providers.md#troubleshooting), and these are
Clerk's own:

| Reason                | What it means                                                                                             | What to do                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `azp`                 | The session was asked for by a page of another origin, or by a native app                                 | List the origin in `sessions.origins`                                                            |
| `o`                   | The person has no active organization                                                                     | Turn on **Membership required**, or have them choose one                                         |
| `sts`                 | The person still has something to do at Clerk, such as setting up a second factor                         | Send them to Clerk's sign-in, which asks for it                                                  |
| `aud`                 | The token is for another service or for the other surface, or names none. A session at `/mcp` too         | Turn on **Include Audience**, and have the client ask for the address it calls as `resource`     |
| `org_id`              | The person allowed the application no organization                                                        | Allow and ask for `user:org:read`, then connect again                                            |
| `membership`          | The person is no longer a member of the organization, or is banned                                        | Add them again, if they should be                                                                |
| `revoked`             | Clerk does not know the token or the key, or it was revoked or expired                                    | Connect again, or create another key                                                             |
| `client_id`           | `connect.clients` does not list the application                                                           | Add it, if the HTTP API should admit it                                                          |
| `subject`             | The API key is a person's or a machine's                                                                  | Create it for the organization                                                                   |
| `opaque`              | It is no JWT, no `ak_…` and no `oat_…`. It was never sent to Clerk                                        | Send one of those                                                                                |
| `sub`, `sid`, `v`     | It is no session: an ID token, a template's or a machine's token, or a session in the format of version 1 | Send what `getToken()` answers, and [update the instance](https://dashboard.clerk.com/~/updates) |
| `lifetime`            | The session's token lives for more than five minutes                                                      | Lower its [token lifetime](https://clerk.com/docs/guides/sessions/session-tokens#default-claims) |
| `act`, `agt`          | Somebody else, or an AI agent, uses the session in the person's place                                     | Nothing: only the person may                                                                     |
| `sessions`, `connect` | The settings leave out that kind of credential                                                            | State it in `verifier.ts`, if it should be admitted                                              |

A 403 with the reason `scope` is a role without the permission, a consent without the scope or, with Clerk Billing, a plan without
the feature.
