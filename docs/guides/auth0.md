# Auth0

What to create at [Auth0](https://auth0.com/docs), and what to write, when it signs in the people who use your project. Here the
project is served at `https://notebook.example.com` and Auth0 at `https://auth.example.com`.
[Connect your identity provider](identity-providers.md) holds what every provider has in common, and
[whom the Worker admits](identity-providers.md#auth0) with a token of Auth0.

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

## Sign people in to the web app

Add `@auth0/auth0-spa-js` to the project, and put this in place of the starter's `app/auth.tsx`. The rest of the app stays as it is,
since `app/main.tsx` and the pages know only [its three names](web-apps.md#sign-people-in):

```tsx
// app/auth.tsx
import { defineSession } from '@arbol-ai/nube/react';
import type { SessionProvider } from '@arbol-ai/nube/react';
import { Auth0Client, GenericError } from '@auth0/auth0-spa-js';

/** Where Auth0 sends the browser back: one of the application's Allowed Callback URLs. */
const CALLBACK = '/callback';
/** What Auth0 answers when only the person can go on, on its own page. Any other error is a failure, never a sign-out. */
const NEEDS_THE_PERSON = new Set(['login_required', 'consent_required', 'interaction_required']);

const connect = (): SessionProvider => {
  const auth0 = new Auth0Client({
    domain: 'auth.example.com',
    clientId: 'YOUR_CLIENT_ID',
    authorizationParams: {
      // The API at the origin that serves the app, so a Preview asks for its own.
      audience: `${location.origin}/api`,
      redirect_uri: `${location.origin}${CALLBACK}`,
    },
    // A frame that never answers is an address missing at Auth0 or in `_headers`: the SDK would wait a minute for it.
    authorizeTimeoutInSeconds: 10,
  });
  /** Whose tokens the SDK holds, or null when it holds none. */
  const readPerson = async () => {
    const claims = await auth0.getIdTokenClaims();
    return claims ? { userId: claims.sub, organizationId: claims.org_id ?? null } : null;
  };
  return {
    start: async () => {
      if (location.pathname !== CALLBACK) {
        return undefined;
      }
      const { appState } = await auth0.handleRedirectCallback<string>();
      return appState ?? '/';
    },
    getToken: async ({ forceRefresh }) => {
      if (!(await readPerson())) {
        // Asks Auth0 in the hidden frame, and only where somebody signed in before.
        await auth0.checkSession();
      }
      if (!(await readPerson())) {
        return null;
      }
      try {
        const token = await auth0.getTokenSilently({ cacheMode: forceRefresh ? 'off' : 'on' });
        const person = await readPerson();
        return token && person ? { token, ...person } : null;
      } catch (error) {
        if (error instanceof GenericError && NEEDS_THE_PERSON.has(error.error)) {
          return null;
        }
        throw error;
      }
    },
    signIn: (page) => auth0.loginWithRedirect({ appState: page }),
    signOut: () => auth0.logout({ logoutParams: { returnTo: location.origin } }),
  };
};

export const { Authenticated, getAccessToken, useSession } = defineSession({
  provider: connect,
  // Under `vp dev` everybody is the local developer. No build carries the token.
  developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
});
```

Let the app reach Auth0, and hold its frame, in the policy of `public/_headers`:

```text
connect-src 'self' https://auth.example.com; frame-src https://auth.example.com;
```

- **The domain and the client id are no secret**: whoever opens the app reads both. The app has no client secret to keep.
- **Leave refresh tokens off**, as they are by default. The SDK keeps them in a worker of its own, which the starter's
  `script-src 'self'` refuses, and then the app stays blank.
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
