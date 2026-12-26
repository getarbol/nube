# WorkOS

What to create at [WorkOS](https://workos.com/docs), and what to write, when it signs in the people who use your project. Here the
project is served at `https://notebook.example.com` and people sign in at `https://auth.example.com`.
[Connect your identity provider](identity-providers.md) holds what every provider has in common.

## Set it up

In the [WorkOS Dashboard](https://dashboard.workos.com), in the staging environment and again in the production one:

1. **Two domains of your own**, in production alone and before the first real person signs in:

   | Domain                                                                      | Here                           | What it does                                                                                                                |
   | --------------------------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
   | [AuthKit's](https://workos.com/docs/custom-domains/authkit)                 | `https://auth.example.com`     | People sign in there and allow applications. It signs the tokens of applications and machines                               |
   | [The Authentication API's](https://workos.com/docs/custom-domains/auth-api) | `https://auth-api.example.com` | It signs the sessions of your web app, and renews them with [a cookie that no script reads](#sign-people-in-to-the-web-app) |

   Staging takes neither. There they are the `authkit.app` address that the Dashboard shows, and `https://api.workos.com`.

2. **A permission for each scope** of `auth.ts`, with the same text, such as `notebook:notes:read`, under
   [**Authorization**](https://workos.com/docs/authkit/roles-and-permissions), and the roles that hold them.
   [One command](#create-the-permissions-and-the-roles) creates both.
3. **An organization for each customer**, with its members. A caller always acts in one, which a handler reads as
   `auth.organizationId`. A person without one is refused.
4. **An API key**, with which the Worker asks WorkOS about each caller.
5. **Your web app**, when you have one: the application marked **Default** under **Applications**, or another you add there. Its client
   id goes in the app and in the Worker.
6. **A first-party application**, when the service admits applications that people allow, such as MCP clients. Under **Connect**,
   **Applications**, create an [OAuth one](https://workos.com/docs/authkit/connect/oauth#first-party-applications) with a client
   secret. Nobody signs in with it. With that secret Nube
   [asks whether what a person allowed still stands](https://workos.com/docs/reference/workos-connect/introspection).

In the project:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://notebook.example.com',
  compatibilityDate: '2026-12-21',
  env: {
    WORKOS_API_KEY: bindings.secret(),
    // Of your web app: who signs its sessions, and its client id.
    WORKOS_SESSION_ISSUER: bindings.text('https://auth-api.example.com/user_management/client_…'),
    WORKOS_CLIENT_ID: bindings.text('client_…'),
    // Of the first-party application.
    WORKOS_CONNECT_CLIENT_ID: bindings.text('client_…'),
    WORKOS_CONNECT_CLIENT_SECRET: bindings.secret(),
  },
  tokens: {
    // The AuthKit domain.
    issuer: 'https://auth.example.com',
    // What the OpenAPI document names. WorkOS's are not the usual ones.
    authorizationUrl: 'https://auth.example.com/oauth2/authorize',
    tokenUrl: 'https://auth.example.com/oauth2/token',
  },
});
```

- **Who signs a session** is not the AuthKit domain. It is the `issuer` that
  [WorkOS publishes for your client id](https://workos.com/docs/authkit/sessions):

  ```sh
  curl -s https://api.workos.com/user_management/client_…/.well-known/openid-configuration
  ```

  An environment that WorkOS moved to another way of signing is the exception: its support says who signs there. Never copy it from a
  token.

- **Each environment of the project has one of WorkOS's.** Under [`environments`](identity-providers.md#configure-each-environment)
  state all three `tokens` again, and the three texts of `env`, and give each secret
  [a value of its own](bindings.md#bindings-per-environment). A Preview uses WorkOS's staging.

## Create the permissions and the roles

Name [the scopes and the roles](scopes.md#give-people-roles) in `auth.ts`, and compare them with what a WorkOS environment has. The
environment is the one `WORKOS_API_KEY` belongs to, read from the shell or from `.dev.vars`:

```console
$ vp exec nube roles --workos
+ permission notebook:notes:write
+ role editor
    + notebook:notes:read
    + notebook:notes:write
Not in the WorkOS environment of the key sk_test_…. Create it with nube roles --workos --push.
```

That only reads, and fails while something is missing, so a pipeline can run it before a deployment. `--push` creates what it
lists. Run it once for each environment, with that one's key.

- **A role of `auth.ts` holds what `auth.ts` says.** `--push` also takes from it a scope of this service that the file does not give it. The lines
  that begin with `-` show those first.
- **What is not yours stays.** Permissions of other services in the same role, roles that `auth.ts` does not name and the roles of
  one organization do not change. Two services that name the same role each keep their own part of it.
- **Nothing is deleted.** A permission of this service that `auth.ts` no longer names is listed, for you to delete in the Dashboard.
- The key needs to read and write roles and permissions. The key of your Worker needs neither.
- `nube roles` does not read the `scopeGroups` of `workosAuth`: it says that a role with `integrations:*` alone may call nothing.

## Admit callers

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
| A person's [session](https://workos.com/docs/authkit/sessions)                                                 | `sessions.clients` lists its application. HTTP only: a session names no resource | What the session's `permissions` and the person's roles now both grant    |
| The token of an [application a person allowed](https://workos.com/docs/authkit/connect), such as an MCP client | Its `aud` is this service, and WorkOS says that it still stands                  | What the person allowed the application and their roles now both grant    |
| A [machine's token](https://workos.com/docs/authkit/connect/m2m)                                               | Its application still exists for the same organization                           | What its `scope` says and the application is granted now. It is a service |
| An [API key](https://workos.com/docs/authkit/api-keys)                                                         | WorkOS says that it still stands                                                 | Its `permissions`; for a person's key, only those their roles still grant |

Each is a [credential](authentication-and-scopes.md#choose-what-a-caller-may-present) of a contract: `session`, `consent`, `machine`
and `api_key`. A signature proves what was true when a token was issued. Nube verifies it first and then asks WorkOS about the
caller, so a member, a role, a consent or an application that you remove stops counting on the next request.

- **`sessions`** opens the HTTP API to people signed in to your own apps, which `clients` lists. Nube finds the signing keys where the
  issuer publishes them. `jwksUri` names them instead: `https://api.workos.com/sso/jwks/<client id>`.
- **`connect`** opens MCP and the HTTP API to applications that people allowed. `introspection` holds the client secret of the
  first-party application, by its client id. It answers for every application without a secret, as MCP clients are. One with a secret
  answers for its own tokens alone, so list each of those you admit after the first. `clients` holds the HTTP API to the applications
  it lists. MCP admits whichever the person allowed. Nube reads the keys of an AuthKit domain at `/oauth2/jwks`, where WorkOS publishes
  them; `tokens.jwksUri` names another address.
- **Leave out** either to refuse that kind of credential. Machines and API keys are always admitted: a route for people alone says
  `actorKinds: ['user']`. The API key of a member is a person's too, so a route for a person at your own screen, such as one that takes
  a password, says `credentials: ['session']`.
- **Wildcards.** A role may hold `notebook:*` or `notebook:notes:*`, which keeps the token of a person with many roles under
  [WorkOS's size limit](https://workos.com/docs/authkit/sessions#token-size-limits). `scopeGroups: ['integrations:notebook']` also
  lets `integrations:*` and `integrations:notebook:*` reach the scopes of `notebook`, so one permission of a role, a machine or an API
  key covers a group of services.
- **How often WorkOS is asked.** One to five things about a caller, and then nothing for thirty seconds: each isolate keeps the answer, and
  calls that arrive together share one question. So a person who loses a role, or a revoked key, may go on for that long. `cacheTtlMs`
  says how long, up to 300,000 milliseconds, and zero asks on every request. The signature, the audience and the expiry are checked
  every time, no answer outlives its token or key, and a refusal is never kept. The questions all go at once when the token names the
  membership, which this [JWT template](https://workos.com/docs/authkit/jwt-templates) adds:
  `{ "organization_membership_id": {{ organization_membership.id }} }`. Without it, as with a person's API key, they do from that person's
  second time on: Nube remembers which membership was theirs, and still asks whether it is. What [`access`](access.md) asks about one resource is asked every
  time.
- **When WorkOS does not answer**, it is asked once more within the five seconds each question has. Then the caller gets `UPSTREAM_UNAVAILABLE`,
  never `UNAUTHORIZED`, as with an answer that says neither yes nor no.
- **Always refused**: a session that somebody else uses in the person's place, a widget's token, an agent's, a token that one
  application exchanged for another and the Worker's own API key.
- **Secrets** are Worker secrets or those of `secretsStore`: pass the binding itself, and Nube reads it.
- **A mistake in the settings.** The compiler refuses a setting that does not exist, where you write it. What only the environment
  shows, such as a variable it does not have, answers `UPSTREAM_UNAVAILABLE`, and the log says what to correct:
  `ProjectError: workosAuth: sessions takes the issuer of a session and the client ids of the applications it admits.`

In a handler `principal.actorId` is the person, the application of a machine or, for the key of an organization, that organization, and
`authority.clientId` is the application or the key. About a person `claims` says the same whatever they presented: their membership in
`organization_membership_id`, and in `role` and `roles` the roles they have now. Decide by scopes, which any role may grant, and never by
a role's name.

From the same entry, [`workosConnections` and `workosLogins`](provider-integrations.md#the-accounts-an-organization-connected) read the
accounts an organization connected at another service. [Features](features.md#from-the-tokens-claims) are checked separately. To read
anything else of WorkOS, use its own SDK in `context.ts`.

## Sign people in to the web app

Add [WorkOS's SDK for browsers](https://github.com/workos/authkit-js) to the project, and call `workosSession`, which works over it,
in `app/auth.tsx`:

```sh
bun add @workos-inc/authkit-js@0.20.5
```

```tsx
// app/auth.tsx
import { workosSession } from '@arbol-ai/nube/workos/react';

export const { Authenticated, getAccessToken, useSession } = workosSession({
  // The domain of the Authentication API, not the AuthKit one.
  domain: 'auth-api.example.com',
  clientId: 'YOUR_CLIENT_ID',
  // Under `vp dev` everybody is the local developer. No build carries the token.
  developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
});
```

The rest of the app stays as it is, since `app/main.tsx` and the pages know only [these three names](web-apps.md#sign-people-in).
What the app does when a sign-in fails, when another tab signs somebody else in and on Back is the same for every provider.

In the Dashboard, [let the app use WorkOS](https://workos.com/docs/authkit/react#configure-a-redirect-uri):

| Where                                         | Setting            | Value                                   |
| --------------------------------------------- | ------------------ | --------------------------------------- |
| **Applications**, your web app, **Redirects** | Redirect URI       | `https://notebook.example.com/callback` |
|                                               | Sign-out URI       | `https://notebook.example.com`          |
|                                               | Initiate login URI | `https://notebook.example.com`          |
| **Authentication**, **Configure CORS**        | Allowed web origin | `https://notebook.example.com`          |

And let it reach WorkOS in the policy of `public/_headers`:

```text
connect-src 'self' https://auth-api.example.com;
```

- **Set the domain before the first real person signs in.** On the site of your app, what renews a session is a cookie that no script
  reads. Without a domain, WorkOS has the SDK
  [keep it in local storage](https://workos.com/docs/authkit/react#wrap-your-app-with-the-authkit-provider), where any script of the page
  reads it and can go on as that person.
- **`domain: false` is for invented people.** WorkOS's staging takes no domain, so an app that uses it says so, and its policy names
  `https://api.workos.com`. When one app is built for both, let the build say which:

  ```tsx
  const isProduction = import.meta.env.MODE === 'production';
  const domain = isProduction && 'auth-api.example.com';
  const clientId = isProduction ? 'YOUR_CLIENT_ID' : 'YOUR_STAGING_CLIENT_ID';
  ```

- **The domain and the client id are no secret**: whoever opens the app reads both. Never give a browser an API key or a client secret.
- **Offer a reload on a page that failed with `UNAUTHORIZED`.** The person signs in and comes back to the same address.
- **A Preview's address is new each time**, and WorkOS takes a
  [wildcard](https://workos.com/docs/sso/redirect-uris/wildcard-characters) only below a domain of your own. Sign in at an environment with
  an `origin` of its own, or give Previews such a domain. An API key and a machine [need no address](staging.md#call-it).
- **Under `vp dev`** nobody signs in: the development token answers. To try the real thing, remove `VITE_DEVELOPMENT_TOKEN` from
  `.env.development.local`, use `domain: false` and the client id of WorkOS's staging, and write `http://localhost:5173` in the table's
  addresses there.

| What a person sees                                    | What is missing                                                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| WorkOS's page says that the redirect URI is not valid | The address with `/callback` in **Redirects**                                                                 |
| "We could not sign you in", right after signing in    | The origin in **Configure CORS**, or `connect-src`. The browser's console says which, or what WorkOS answered |
| A trip through WorkOS's page at each reload           | A `domain` on the site of the app: the browser keeps no cookie of another site                                |

## Let MCP clients connect

In the Dashboard, under **Connect**, **Configuration**:

1. **Turn on** [**Client ID Metadata Document**](https://workos.com/docs/authkit/mcp#enabling-client-id-metadata-document-cimd), with
   which a client says who it is. Dynamic Client Registration is for the ones that do not support it yet.
2. **Add the resource indicator** `https://notebook.example.com/mcp`, exactly as a client calls it, and
   [set it as the default](https://workos.com/docs/authkit/mcp#set-a-default-resource-indicator) for the clients that name none. For
   applications that call the HTTP API, add `https://notebook.example.com/api` too.
3. **Choose the default scopes**, under **MCP**: the permission of each scope that a tool needs. A client asks for those the service
   names, and WorkOS [answers `invalid_scope`](https://workos.com/docs/authkit/connect/token-claims#default-scopes-for-dynamically-registered-clients)
   to one that asks for any other.

With a [server of your own](mcp.md#sign-in-through-a-server-of-your-own) that registers the clients, leave step 1 off. Step 2 is one
line for every service below a domain of yours: WorkOS takes a
[wildcard](https://workos.com/docs/authkit/mcp#use-wildcard-resource-indicators), `https://*.example.com/mcp`. For step 3, give each
scope to the applications you approved.

Then read what a client finds, first at the service and then at WorkOS:

```sh
curl -s https://notebook.example.com/.well-known/oauth-protected-resource/mcp
curl -s https://auth.example.com/.well-known/oauth-authorization-server
```

- **What a client may do.** WorkOS gives each one every default scope, whatever the person's roles are. Nube admits it with those that the
  roles grant now, and no other.
- **A tool the person does not see** needs a scope that their roles do not grant, or one you added to the default scopes after they allowed
  the client. For that one, they allow it again.
- **The organization.** A person in several [chooses one](https://workos.com/docs/authkit/connect/oauth#organization-access) when they
  allow the client. To act in another, they connect again.
- **An application a person allowed has no end of its own**: it renews its token while they are a member. To end it,
  [delete the authorization](https://workos.com/docs/authkit/mcp#revoking-access), and its next request is refused.
- **A client that registered with a secret** is refused as [`revoked`](#when-a-caller-is-refused): WorkOS
  [answers about its tokens](https://workos.com/docs/authkit/mcp#revoking-access) to that client alone.

## Let machines call

A machine calls with a token of its own application or with an API key.
[WorkOS compares them](https://workos.com/blog/api-keys-vs-m2m-applications).

**An application**: under **Connect**, **Applications**, create one of the type
[M2M](https://workos.com/docs/authkit/connect/m2m) for the customer's organization, with the permissions it needs. It asks for a token
with its client secret, and for another when that one expires:

```sh
curl https://auth.example.com/oauth2/token -d grant_type=client_credentials \
  -d "client_id=$CLIENT_ID" -d "client_secret=$CLIENT_SECRET"
```

**An API key**: under **Authorization**, **Configuration**, choose
[which permissions a key may have](https://workos.com/docs/authkit/api-keys#configuring-available-permissions). Your customers create
their own in [WorkOS's widget](https://workos.com/docs/widgets/api-keys), or you do from your own backend. The answer holds the key as
`value`, only this once:

```sh
curl https://api.workos.com/organizations/org_…/api_keys \
  -H "authorization: Bearer $WORKOS_API_KEY" -H 'content-type: application/json' \
  -d '{ "name": "Importer", "permissions": ["notebook:notes:read"] }'
```

The machine sends either as `authorization: Bearer …`, to the HTTP API or to MCP.

- **The key of an organization is a service**, and that of a member is the person: it does what the key and their roles both grant now, and
  ends with their membership.
- **A machine's token [names no service](https://workos.com/docs/authkit/connect/token-claims#claims)**, so its permissions say where it
  may call. Begin each with the service, as `notebook:notes:read` does.

## Decide access to one resource

A role in the organization does not say who may open one project. [`workosPolicy`](access.md#decide-with-workos), of the same entry,
asks WorkOS that. It knows each person by the membership that `workosAuth` names, so no setting joins the two. A machine and the key of
an organization have no membership, and no role on a project either: give them scopes.

## Test it

`createTestWorkos` stands in for your environment, so a test proves whom your own `verifier.ts` admits, without a network or an account:

```ts
// tests/callers.test.ts
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler, createTestWorkos } from '@arbol-ai/nube/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import { app } from '../.nube/app';
import { application, worker } from '../.nube/config';
import { Scope } from '../auth';

const { origin, tokens } = application;
const workos = createTestWorkos({ issuer: tokens.issuer, origin, permissions: [Scope.NOTES_READ] });
const handler = createTestHandler(app, {
  ...worker.http,
  // When the project serves MCP.
  transports: [mcp({ scope: false })],
});

beforeEach(() => {
  vi.stubGlobal('fetch', workos.fetch());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  ['session', 200],
  ['consent', 200],
  ['machine', 200],
  ['organizationKey', 200],
  ['userKey', 200],
] as const)('answers the notes to a caller with a %s', async (kind, status) => {
  const headers = { authorization: `Bearer ${workos.tokens[kind]}` };
  const response = await handler(new Request(`${origin}/api/v1/notes`, { headers }), workos.env);
  expect(response.status).toBe(status);
});
```

- **`permissions`** are the scopes that all five have. With `[]`, each is a caller who may do nothing.
- **`workos.env`** holds the five names of `nube.config.ts` above. When your `verifier.ts` reads others, the test says which is which:
  `{ ...workos.env, AUTH_API_KEY: workos.env.WORKOS_API_KEY }`.
- **Somebody else** is `workos.sessionOf('user_EVA', { organizationId: 'org_OTHER' })`, a session of another customer, who must not read the
  first one's notes. `role` gives them a role of `roles` in the whole organization.
- **Who may open one project** is in [Check it](access.md#check-it), with the same stand-in, and the accounts an organization connected are
  in [Test it](provider-integrations.md#test).
- **`workos.asked`** lists what WorkOS was asked, who calls included, and `workos.outage.isDown = true` makes it stop answering.
- **Give `fetch` a function** when your own code asks WorkOS or anyone else: `workos.fetch((request) => …)` answers the rest.

A test says nothing of your Dashboard. Before you ship, sign in at an environment that uses WorkOS's staging, and connect an MCP client to it.

## When a caller is refused

The caller gets the same 401 for every reason. The log says [which one it was](identity-providers.md#troubleshooting), and these are
WorkOS's own:

| Reason                                           | What it means                                                                                                                                                                                                                         | What to do                                                                                                                              |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `iss`                                            | The token is of another environment, or a session of an issuer that `sessions` does not name                                                                                                                                          | Compare `tokens.issuer` and `sessions.issuer` with [what WorkOS publishes](#set-it-up)                                                  |
| `aud`                                            | The token is for another service or for the other surface, or names none. A session at `/mcp` too, or one whose JWT template names neither this API nor its application                                                               | Add the address as a [resource indicator](https://workos.com/docs/authkit/mcp#configure-mcp-server-url), and have the client ask for it |
| `client_id`                                      | `sessions.clients` or `connect.clients` does not list the application                                                                                                                                                                 | Add it, if the HTTP API should admit it                                                                                                 |
| `org_id`                                         | The person signed in, or allowed the application, without an organization                                                                                                                                                             | Make them a member of one, and have them sign in again                                                                                  |
| `membership`                                     | The person is no longer an active member of the organization                                                                                                                                                                          | Add them again, if they should be                                                                                                       |
| `revoked`                                        | The consent was withdrawn, or WorkOS does not know the key or the machine's application. Also a client with a secret                                                                                                                  | Connect again, or create another key. For such a client, turn on Client ID Metadata Document                                            |
| `connect`                                        | `verifier.ts` leaves out `connect`                                                                                                                                                                                                    | State it, if applications that people allow should be admitted                                                                          |
| `owner`                                          | The API key is an agent's, or of a person in no organization                                                                                                                                                                          | Create it for the organization, or for a member                                                                                         |
| `own_key`                                        | Somebody sent the Worker's own API key as theirs                                                                                                                                                                                      | Replace that key: it opens all of your environment                                                                                      |
| `opaque`                                         | It is neither a JWT nor written as a key is. It was never sent to WorkOS                                                                                                                                                              | Send one of those                                                                                                                       |
| `sub`, `sid`, `auth_time`, `iat`, `scope`        | It is neither a session nor an application's access token: an ID token, one whose claims a JWT template changed, or one of [Standalone Connect](https://workos.com/docs/authkit/connect/standalone), whose `sub` is an id of your own | Send the access token, take those claims out of the template, and let people sign in with AuthKit                                       |
| `permissions`, `organization_membership_id`      | The claim is not as WorkOS writes it, which a JWT template can do                                                                                                                                                                     | Write it as [Admit callers](#admit-callers) does                                                                                        |
| `sub_type`, `sub_profile`, `act`, `impersonator` | A widget, an agent, another application or somebody of your team acts in the person's place                                                                                                                                           | Nothing: only the person may                                                                                                            |

A 403 with the reason `scope` is a role without the permission, or a session signed before the role had it, which has it once the SDK
renews the token. Of an application, it is also a scope that the person did not allow, and of a machine one that its token does not say.
When every session gets it, read a token: WorkOS's support can
[take `permissions` out of the sessions](https://workos.com/docs/authkit/sessions#token-size-limits) of an environment, and Nube then finds
none to grant. Ask them to put it back.
