# WorkOS

What to write when [WorkOS](https://workos.com/docs) signs in the people who use your project.
[Connect your identity provider](identity-providers.md) holds what every provider has in common.

## Set it up

`workosAuth` from `@arbol-ai/nube/workos` admits every credential WorkOS issues. Name the AuthKit domain as the
issuer, and say in `verifier.ts` whom the service admits:

```ts
// nube.config.ts
tokens: { issuer: 'https://auth.example.com' },
```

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

A handler reads the membership as `claims.organization_membership_id` and the roles the person has now as `claims.role` and
`claims.roles`, whatever credential the person used. Decide by scopes, which any role may grant, and never by a role's name.
[`workosAccess`](access.md#decide-with-workos), from the same entry, decides access to one resource with that membership.
[`workosConnections` and `workosLogins`](provider-integrations.md#the-accounts-an-organization-connected) read the accounts
an organization connected at another service. To read anything else of WorkOS, use its own SDK in `context.ts`. Check
[features](features.md#from-the-tokens-claims) separately.

Each row of the table is a [credential](authentication-and-scopes.md#choose-what-a-caller-may-present): `session`, `consent`,
`machine` and `api_key`. Roles grant the same scopes whichever it is, so an operation for a person at your own screen, such as
one that takes a password, says `credentials: ['session']` in its contract.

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
  an `origin` of its own, or give Previews such a domain.
- **Under `vp dev`** nobody signs in: the development token answers. To try the real thing, remove `VITE_DEVELOPMENT_TOKEN` from
  `.env.development.local`, use `domain: false` and the client id of WorkOS's staging, and write `http://localhost:5173` in the table's
  addresses there.

| What a person sees                                    | What is missing                                                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| WorkOS's page says that the redirect URI is not valid | The address with `/callback` in **Redirects**                                                                 |
| "We could not sign you in", right after signing in    | The origin in **Configure CORS**, or `connect-src`. The browser's console says which, or what WorkOS answered |
| A trip through WorkOS's page at each reload           | A `domain` on the site of the app: the browser keeps no cookie of another site                                |

## When a caller is refused

The caller gets the same 401 for every reason. The log says [which one it was](identity-providers.md#troubleshooting), and these are
WorkOS's own:

| Reason                                           | What it means                                                                                                                                                                                                                         | What to do                                                                                                                              |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `iss`                                            | The token is of another environment, or a session of an issuer that `sessions` does not name                                                                                                                                          | Compare `tokens.issuer` and `sessions.issuer` with what WorkOS publishes                                                                |
| `aud`                                            | The token is for another service or for the other surface, or names none. A session at `/mcp` too                                                                                                                                     | Add the address as a [resource indicator](https://workos.com/docs/authkit/mcp#configure-mcp-server-url), and have the client ask for it |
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
renews the token. Of an application, it is also a scope that the person did not allow.
