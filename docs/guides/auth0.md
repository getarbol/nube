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

export default defineConfig({
  origin: 'https://notebook.example.com',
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
  and so does the app when one expires.
- **Offer a reload on a page that failed with `UNAUTHORIZED`.** The person signs in and comes back to the same address.
- **Under `vp dev`** nobody signs in: the development token answers. To try the real thing, remove `VITE_DEVELOPMENT_TOKEN` from
  `.env.development.local`, create the API `http://localhost:5173/api`, and add `http://localhost:5173/callback` and
  `http://localhost:5173` to the web app's settings. At each sign-in there, Auth0
  [asks the person to confirm the app](https://auth0.com/docs/secure/security-guidance/measures-against-app-impersonation), even
  your own.

| What a person sees                                                 | What is missing                                                                                                |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| "Callback URL mismatch", on Auth0's page                           | The address in **Allowed Callback URLs**                                                                       |
| Ten blank seconds at each reload, then a trip through Auth0's page | `frame-src`, which the browser's console names, or the address in **Allowed Web Origins**, which nothing names |
| "We could not sign you in", right after signing in                 | `connect-src`. For any other reason, the console holds what Auth0 answered                                     |
