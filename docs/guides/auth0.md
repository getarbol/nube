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
import { Auth0Client, GenericError } from '@auth0/auth0-spa-js';
import { Suspense, use } from 'react';
import type { ReactNode } from 'react';

/** Where Auth0 sends the browser back: one of the application's Allowed Callback URLs. */
const CALLBACK = '/callback';
/** What Auth0 answers when only the person can go on, on its own page. Any other error is a failure, never a sign-out. */
const NEEDS_THE_PERSON = new Set(['login_required', 'consent_required', 'interaction_required']);

const auth0 = new Auth0Client({
  domain: 'auth.example.com',
  clientId: 'YOUR_CLIENT_ID',
  authorizationParams: {
    // The API at the origin that serves the app, so a Preview asks for its own.
    audience: `${location.origin}/api`,
    redirect_uri: `${location.origin}${CALLBACK}`,
  },
  // A hidden frame that never answers is an address missing at Auth0 or in `_headers`: the SDK would wait a minute for it.
  authorizeTimeoutInSeconds: 10,
});

/** The token `nube init` wrote to `.env.development.local`: a developer signs in nowhere. No build carries it. */
const developer: unknown = import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN;

/** Who is signed in, and the organization they chose, if Auth0 asked for one. */
interface Person {
  userId: string;
  organizationId: string | null;
}

/** Whose tokens the SDK holds, or null when it holds none. */
const readPerson = async (): Promise<Person | null> => {
  const claims = await auth0.getIdTokenClaims();
  return claims ? { userId: claims.sub, organizationId: claims.org_id ?? null } : null;
};

/** Leaves for Auth0's sign-in page, which comes back to the page the person is on. */
const signIn = async () => {
  const page = location.pathname === CALLBACK ? '/' : location.pathname + location.search + location.hash;
  await auth0.loginWithRedirect({ appState: page });
};

/** Ends the session here and at Auth0, and comes back to the app: one of the application's Allowed Logout URLs. */
const signOut = async () => {
  if (typeof developer !== 'string') {
    await auth0.logout({ logoutParams: { returnTo: location.origin } });
  }
};

/** Whom the app starts for. It ends the sign-in the browser comes back from, and begins one when nobody is signed in. */
const start = async (): Promise<Person | 'failed' | null> => {
  if (typeof developer === 'string') {
    return { userId: 'local-developer', organizationId: 'local-development' };
  }
  try {
    if (location.pathname === CALLBACK) {
      const { appState } = await auth0.handleRedirectCallback<string>();
      history.replaceState(null, '', appState ?? '/');
    } else {
      // Asks Auth0 in the hidden frame, and only where somebody signed in before.
      await auth0.checkSession();
    }
    const person = await readPerson();
    if (!person) {
      await signIn();
    }
    return person;
  } catch (error) {
    console.error(error);
    return 'failed';
  }
};

/** Asked once, by the module: the code Auth0 comes back with is good once, and React may render a component twice. */
const started = start();

/** The access token of one call, or null when nobody is signed in. It never leaves for Auth0: a preload calls it too. */
export const getAccessToken = async ({ forceRefresh }: { forceRefresh: boolean }): Promise<string | null> => {
  if (typeof developer === 'string') {
    return developer;
  }
  const shown = await started;
  if (!shown || shown === 'failed') {
    return null;
  }
  try {
    const token = await auth0.getTokenSilently({ cacheMode: forceRefresh ? 'off' : 'on' });
    const person = await readPerson();
    if (person?.userId === shown.userId && person.organizationId === shown.organizationId) {
      return token ?? null;
    }
    // Another tab signed somebody else in, or changed the organization: this one starts again for them.
    location.reload();
    return null;
  } catch (error) {
    if (error instanceof GenericError && NEEDS_THE_PERSON.has(error.error)) {
      return null;
    }
    throw error;
  }
};

/** Who is signed in and how they leave, for what is inside `Authenticated`. */
export const useSession = (): Person & { signOut: () => Promise<void> } => {
  const person = use(started);
  if (!person || person === 'failed') {
    throw new TypeError('useSession is for what is inside Authenticated.');
  }
  return { ...person, signOut };
};

const Session = ({ children }: { children: ReactNode }) => {
  const person = use(started);
  if (person === 'failed') {
    // A person decides to try again: by itself, the page would do it forever.
    return (
      <main>
        <h1>We could not sign you in</h1>
        <button type="button" onClick={signIn}>
          Try again
        </button>
      </main>
    );
  }
  // Without a person the browser is on its way to Auth0's page.
  return person && children;
};

/** Shows the app to a person who can call the API, and signs anyone else in. */
export const Authenticated = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={null}>
    <Session>{children}</Session>
  </Suspense>
);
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
