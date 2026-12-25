# Auth0

What to create at [Auth0](https://auth0.com/docs), and what to write, when it signs in the people who use your project. Here the
project is served at `https://notebook.example.com` and Auth0 at `https://auth.example.com`.
[Connect your identity provider](identity-providers.md) holds what every provider has in common.

## Set it up

At Auth0:

1. **A custom domain on the site of your app**, such as `auth.example.com`. The app renews its token in a hidden frame, where
   Auth0 reads its own cookie. On `<tenant>.auth0.com`, another site,
   [browsers block that cookie](https://auth0.com/docs/authenticate/login/configure-silent-authentication): the app renews nothing,
   and a person goes through Auth0's page at each reload and each time their token expires.
2. **An API for each audience.** Its identifier is the token's `aud`, and
   [cannot be changed later](https://auth0.com/docs/get-started/apis/api-settings): `https://notebook.example.com/api`, and
   `https://notebook.example.com/mcp` when the project serves MCP. In the settings of each:

   | Setting                                              | Value              | Why                                                                                                                                                         |
   | ---------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | JSON Web Token Signing Algorithm                     | RS256              | Nube verifies a token with the keys its issuer publishes, never with a shared secret                                                                        |
   | Enable RBAC, and Add Permissions in the Access Token | On                 | The token says [what the person's roles allow](https://auth0.com/docs/get-started/apis/enable-role-based-access-control-for-apis)                           |
   | Allow Skipping User Consent                          | On                 | Nobody is asked to allow [your own app](https://auth0.com/docs/get-started/applications/third-party-applications/user-consent-and-third-party-applications) |
   | Maximum Access Token Lifetime                        | 300 to 900 seconds | It starts at 24 hours, and a role somebody lost counts until their token expires. Never less than 120: the app renews a token a minute before the end       |

3. **The scopes.** Each one of `auth.ts`, such as `notebook:notes:read`, is a permission of the API. Group them in roles, and give
   people the roles.
4. **The web app**, an application of the type Single Page Application that you create yourself. Registered from the document Nube
   publishes at `/oauth/client.json`, Auth0 would take it for
   [somebody else's](https://auth0.com/docs/get-started/auth0-overview/create-applications/cimd-overview) and ask each person to
   allow it.

   | Setting               | Value                                   |
   | --------------------- | --------------------------------------- |
   | Allowed Callback URLs | `https://notebook.example.com/callback` |
   | Allowed Logout URLs   | `https://notebook.example.com`          |
   | Allowed Web Origins   | `https://notebook.example.com`          |

5. **An organization for each customer**, when your customers are companies. In the web app's settings, choose
   [**Business Users** and **Prompt for Organization**](https://auth0.com/docs/manage-users/organizations/configure-organizations/define-organization-behavior).
   Each token then carries `org_id`, which a handler reads as `auth.organizationId`.

In the project:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://notebook.example.com',
  compatibilityDate: '2026-12-21',
  // The client id of the web app, which is no secret.
  env: { AUTH0_CLIENT_ID: bindings.text('YOUR_CLIENT_ID') },
  tokens: {
    // As Auth0 writes it, with the final slash.
    issuer: 'https://auth.example.com/',
    // What the OpenAPI document names. Auth0's is not the usual `/token`.
    tokenUrl: 'https://auth.example.com/oauth/token',
  },
});
```

Auth0 [signs with the domain it was asked at](https://auth0.com/docs/customize/custom-domains), so the issuer and the domain of
`app/auth.tsx` are the same one. Each address that serves the project, such as staging, needs APIs of its own and a place in the web
app's settings. A Preview's address is new each time: sign in at an environment with an `origin` of its own.

## Admit callers

```ts
// verifier.ts
import { defineAuth } from '@arbol-ai/nube';
import { auth0Auth } from '@arbol-ai/nube/auth0';

export default defineAuth(
  auth0Auth((env) => ({ sessions: { clients: [env.AUTH0_CLIENT_ID] }, connect: {} }))
);
```

| Credential                                                                                                                                                   | Admitted when                                       | May do                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------- |
| The token of a person at your own application, a `session`                                                                                                   | `sessions.clients` lists the application. HTTP only | What their roles grant, the token's `permissions`                                 |
| The token of an [application a person allowed](https://auth0.com/docs/get-started/applications/third-party-applications), such as an MCP client, a `consent` | Its `aud` is the API or the MCP server it calls     | What the person allowed it and their roles grant, both: `scope` and `permissions` |
| A [machine's token](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-credentials-flow), a `machine`                           | Its `sub` is its own client                         | What its application was granted, the token's `scope`. The caller is a service    |

Each names its organization in `org_id`. In a handler `authority.clientId` is the application, and `principal.actorId` the person,
`auth0|…`, or the client id of the machine.

- **`sessions`** opens the HTTP API to people at the applications it lists, which are your own. It refuses the id of a third party,
  which starts with `tpc_` or is a URL.
- **`connect`** opens MCP and the HTTP API to applications that people allowed. `connect: { clients: ['…'] }` holds the HTTP API to the
  ones it lists. MCP admits whichever the person allowed, your own web app among them. A list the environment does not have is a
  mistake, and never means any.
- **Leave out** either to refuse that kind of credential. Machines are always admitted: a route for people alone says
  `actorKinds: ['user']`.
- **`organizationId`** is for a service whose tenant has no Auth0 Organizations: `organizationId: 'acme'` makes everybody of that one,
  and refuses a token that names another. Everyone who can sign in then belongs to it, so turn on **Disable Sign Ups** in each
  database connection, unless anybody may join.
- **A lost access counts until the token expires.** Auth0 has no endpoint that says whether a token still stands, and
  [cannot revoke one](https://auth0.com/docs/secure/tokens/access-tokens/management-api-access-tokens). The lifetime of the API's tokens is
  how long somebody keeps what you took from them.
- **Always refused**: a visitor, an [AI agent](https://auth0.com/docs/ai-agents-mcp/agent-as-principal/agent-identity-in-tokens), whether
  it acts for itself or for a person, and a token
  [bound to a key](https://auth0.com/docs/secure/sender-constraining/demonstrating-proof-of-possession-dpop), whose proof Nube does
  not check. When your tenant has agents and the API uses the
  [RFC 9068 profile](https://auth0.com/docs/secure/tokens/access-tokens/access-token-profiles), set `agent_subject_claims: 'auth0-v1'`
  on the API. Its tokens then say that a caller is an agent, which those of Auth0's own profile always say, and Nube needs it to
  refuse one.
- **A mistake in the settings.** The compiler refuses a setting that does not exist, where you write it. What only the environment
  shows, such as a client id it does not have, answers `UNAUTHORIZED` to everybody, and the log says what to correct.

A project that copied the `principal` this page showed before replaces it with `auth0Auth`. A machine's `principal.actorId` is then its
client id, without the `@clients` that Auth0 adds, so change the rows that kept it.

## Sign people in to the web app

Add [Auth0's SDK for browsers](https://github.com/auth0/auth0-spa-js) to the project, and call `auth0Session`, which works over it,
in `app/auth.tsx`:

```sh
bun add @auth0/auth0-spa-js@2.32.0
```

```tsx
// app/auth.tsx
import { auth0Session } from '@arbol-ai/nube/auth0/react';

export const { Authenticated, getAccessToken, useSession } = auth0Session({
  domain: 'auth.example.com',
  clientId: 'YOUR_CLIENT_ID',
  // Under `vp dev` everybody is the local developer. No build carries the token.
  developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
});
```

The rest of the app stays as it is, since `app/main.tsx` and the pages know only [these three names](web-apps.md#sign-people-in).
What the app does when a sign-in fails, when another tab signs somebody else in and on Back is the same for every provider.

Let the app reach Auth0, and hold its frame, in the policy of `public/_headers`:

```text
connect-src 'self' https://auth.example.com; frame-src https://auth.example.com;
```

- **The domain and the client id are no secret**: whoever opens the app reads both. The app has no client secret to keep.
- **The tokens stay in the page's memory**, never in the browser's storage. A reload asks Auth0 for others in the hidden frame,
  and so does the app when one expires. When Auth0 does not answer a reload, the person stays on the page, which offers to try
  again.
- **Offer a reload on a page that failed with `UNAUTHORIZED`.** The person signs in and comes back to the same address.
- **Under `vp dev`** nobody signs in: the development token answers. To try the real thing, remove `VITE_DEVELOPMENT_TOKEN` from
  `.env.development.local`, create the API `http://localhost:5173/api`, and add `http://localhost:5173/callback` and
  `http://localhost:5173` to the web app's settings. At each sign-in there, Auth0
  [asks the person to confirm the app](https://auth0.com/docs/secure/security-guidance/measures-against-app-impersonation), even
  your own.

| What a person sees                                                | What is missing                                                                                                |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| "Callback URL mismatch", on Auth0's page                          | The address in **Allowed Callback URLs**                                                                       |
| Ten blank seconds at each reload, then "We could not sign you in" | `frame-src`, which the browser's console names, or the address in **Allowed Web Origins**, which nothing names |
| "We could not sign you in", right after signing in                | `connect-src`. For any other reason, the console holds what Auth0 answered                                     |

## Let MCP clients connect

At Auth0, [for the MCP server](https://auth0.com/ai/docs/mcp/get-started/authorization-for-your-mcp-server):

1. **The address the client asks for.** Under **Settings**, **Advanced**, turn on
   [**Resource Parameter Compatibility Profile**](https://auth0.com/ai/docs/mcp/guides/resource-param-compatibility-profile) and
   **Include Issuer in Authorization Responses**. The identifier of the API is `https://notebook.example.com/mcp`, letter for letter.
2. **What a client may ask for.** In the settings of that API, choose the scopes in
   [**Default Permissions for Third Party Apps**](https://auth0.com/docs/get-started/applications/third-party-applications/configure-third-party-applications#default-permissions-for-all-third-party-applications).
   Without them an application of somebody else is refused.
3. **How a client registers.** It needs a
   [Client ID Metadata Document](https://auth0.com/docs/get-started/auth0-overview/create-applications/cimd-overview), which you import by
   its URL, or [Dynamic Client Registration](https://auth0.com/docs/get-started/applications/dynamic-client-registration), which starts
   off.
4. **How people sign in there.** Such an application takes only connections
   [at the domain level](https://auth0.com/docs/authenticate/identity-providers/promote-connections-to-domain-level).
5. **The organization.** In each organization, turn on
   [**Allow Third-Party Application Access**](https://auth0.com/docs/manage-users/organizations/configure-organizations/enable-third-party-application-access),
   and in the application choose **Prompt for Organization** or **Prompt for Credentials**. Without one of the two, its tokens name no
   organization and are refused.

A tool the person does not see needs a scope that they did not allow or that their roles do not grant.

An application that calls the HTTP API asks for `https://notebook.example.com/api`. A token has
[one API at most](https://auth0.com/docs/secure/tokens/access-tokens), so none opens both.

## Let machines call

Create an application of the type **Machine to Machine**, and
[grant it the API](https://auth0.com/docs/get-started/applications/application-access-to-apis-client-grants) with the scopes it needs. It
gets its token with the client id and the secret:

```sh
curl https://auth.example.com/oauth/token -H 'content-type: application/json' -d '{
  "grant_type": "client_credentials",
  "client_id": "…",
  "client_secret": "…",
  "audience": "https://notebook.example.com/api",
  "organization": "org_…"
}'
```

Only [some plans](https://auth0.com/docs/manage-users/organizations/organizations-for-m2m-applications) give a machine an
organization. On any other, write the organization in the metadata of the application, which only your tenant changes, and have an
[Action](https://auth0.com/docs/customize/actions/explore-triggers/machine-to-machine-trigger) of the **Machine to Machine** trigger
sign it:

```js
exports.onExecuteCredentialsExchange = async (event, api) => {
  api.accessToken.setCustomClaim(
    'https://notebook.example.com/organization',
    event.client.metadata.organization
  );
};
```

Then read it where the token names none:

```ts
// verifier.ts
import { defineAuth } from '@arbol-ai/nube';
import { auth0Auth } from '@arbol-ai/nube/auth0';

const auth0 = auth0Auth((env) => ({ sessions: { clients: [env.AUTH0_CLIENT_ID] }, connect: {} }));

export default defineAuth({
  principal(claims, context) {
    const signed = claims['https://notebook.example.com/organization'];
    return auth0.principal({ ...claims, org_id: claims.org_id ?? signed }, context);
  },
});
```

## Decide access to one resource

[Auth0 FGA](https://docs.fga.dev) says who may open one project, and `auth0Access` of the same entry asks it for `access.ts`. It is a
product and an account of its own. [Decide with Auth0 FGA](access.md#decide-with-auth0-fga) has the model to give it.

It does not speak AuthZEN, which is a standard for asking who may do what, and not Auth0, the company.

## Test it

`createTestAuth0` stands in for your tenant, so a test proves whom your own `verifier.ts` admits, without a network or an account:

```ts
// tests/callers.test.ts
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestAuth0, createTestHandler } from '@arbol-ai/nube/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import { app } from '../.nube/app';
import { application, worker } from '../.nube/config';
import { Scope } from '../auth';

const { origin, tokens } = application;
const auth0 = createTestAuth0({ issuer: tokens.issuer, origin, permissions: [Scope.NOTES_READ] });
const handler = createTestHandler(app, {
  ...worker.http,
  // When the project serves MCP.
  transports: [mcp({ scope: false })],
});

beforeEach(() => {
  vi.stubGlobal('fetch', auth0.fetch());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  ['session', 200],
  ['consent', 200],
  ['machine', 200],
] as const)('answers the notes to a caller with a %s', async (kind, status) => {
  const headers = { authorization: `Bearer ${auth0.tokens[kind]}` };
  const response = await handler(new Request(`${origin}/api/v1/notes`, { headers }), auth0.env);
  expect(response.status).toBe(status);
});
```

- **`permissions`** are the scopes that all three have. With `[]`, each is a caller who may do nothing.
- **`auth0.sessionOf('auth0|ANA')`** is the session of anybody else. Its second argument gives them other `permissions`, or another
  `organizationId`, such as `org_OTHER`, who must not read the first one's notes.
- **`namesOrganization: false`** is for a `verifier.ts` that states `organizationId`: no token names one. State the same
  `organizationId` in the test.
- **`clientId`** names the application, for a `verifier.ts` that lists some in `connect.clients`. **`audience`** names what it may
  call, such as `${origin}/mcp`: a token opens one of the two.
- **`roles`**, `auth0.register` and `auth0.grant` say what each person may open, when `access.ts` asks Auth0 FGA. See
  [Check it](access.md#check-it).
- **When another service signs people in** and Auth0 FGA decides, its stand-in answers first: `workos.fetch(auth0.fetch())`, with
  `{ ...auth0.env, ...workos.env }`. `auth0.grant` and `auth0.group` take the ids of that service.
- **Give `fetch` a function** when your own code asks Auth0 or anyone else: `auth0.fetch((request) => …)` answers the rest.

A test says nothing of your tenant. Before you ship, sign in at [an isolated environment](staging.md).

## When a caller is refused

The caller gets the same 401 for every reason. The log says [which one it was](identity-providers.md#troubleshooting), and these are
Auth0's own:

| Reason                      | What it means                                                                                             | What to do                                                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `org_id`                    | The token names no organization, or names one where the settings state `organizationId`                   | Have the application prompt for an organization, or sign a [machine's](#let-machines-call) own                                 |
| `connect`                   | The person came by an application, and the settings leave out `connect`. `sessions` may not list your own | List your own application in `sessions.clients`, or state `connect`, if it should be admitted                                  |
| `client_id`                 | `connect.clients` does not list the application, or the token names none                                  | Add it, if the HTTP API should admit it                                                                                        |
| `opaque`                    | It is no JWT: whoever asked for it named no API                                                           | Ask with `audience`, or turn on the [compatibility profile](#let-mcp-clients-connect) for one that sends `resource`            |
| `aud`                       | The token is for the other API, such as one for the MCP server at `/api`                                  | Ask for the address that is called                                                                                             |
| `iss`                       | It was asked for at another domain of the tenant, or `tokens.issuer` lacks the final slash                | Use one domain everywhere, and write it as Auth0 does                                                                          |
| `sub`, `gty`, `sub_profile` | A visitor, an AI agent or a guest of one                                                                  | Nothing: they are not callers of this service                                                                                  |
| `act`                       | Somebody else, such as an AI agent, acts in the person's place                                            | Nothing: only the person may                                                                                                   |
| `cnf`                       | The token is bound to a key                                                                               | Leave the API's [sender constraining](https://auth0.com/docs/secure/sender-constraining/configure-sender-constraining) at none |
| `caller`                    | A setting is wrong, and the log says which                                                                | Correct it in `verifier.ts`, or give the environment its variable                                                              |

A 403 with the reason `scope` is a role without the permission, a consent without the scope, or an API without **Add Permissions in the
Access Token**, whose tokens grant a person nothing.
