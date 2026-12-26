/**
 * `@arbol-ai/nube/auth0/react`: Auth0 as who signs people in to a web app, for its `app/auth.tsx`. Auth0's own SDK keeps the
 * tokens in memory and renews them in a hidden frame, so none is written where another script could read it.
 */
import { Auth0Client, GenericError } from '@auth0/auth0-spa-js';

import { defineSession } from '../react';
import type { DefinedSession, SessionOptions, SessionProvider } from '../react';

/** Where Auth0 sends the browser back: one of the application's Allowed Callback URLs. */
const CALLBACK = '/callback';
/** What Auth0 answers when only the person can go on, on its own page. Any other error is a failure, never a sign-out. */
const NEEDS_THE_PERSON: ReadonlySet<string> = new Set([
  'login_required',
  'consent_required',
  'interaction_required',
]);

/** The application at Auth0 that signs people in, neither of whose names is a secret, and what `defineSession` takes. */
export interface Auth0SessionOptions extends Omit<SessionOptions, 'provider'> {
  /** The tenant's domain, `auth.example.com`: a custom one on the app's own site, or browsers block the renewal. */
  domain: string;
  /** The client id of the application, which Auth0 calls a Single Page Application. */
  clientId: string;
}

/**
 * Signs people in at Auth0, for `app/auth.tsx`. The token is for the API at the origin that serves the app, `<origin>/api`.
 *
 * @see [docs/guides/auth0.md](https://github.com/getarbol/nube/blob/main/docs/guides/auth0.md)
 * @example
 * export const { Authenticated, getAccessToken, useSession } = auth0Session({
 *   domain: 'auth.example.com',
 *   clientId: 'YOUR_CLIENT_ID',
 *   // Under `vp dev` everybody is the local developer. No build carries the token.
 *   developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
 * });
 */
export const auth0Session = ({ domain, clientId, ...options }: Auth0SessionOptions): DefinedSession => {
  const provider = (): SessionProvider => {
    const auth0 = new Auth0Client({
      domain,
      clientId,
      authorizationParams: {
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
    /**
     * Whether somebody signed in here before, by the cookie of the SDK that its `checkSession` reads. That function says
     * nothing of a failure, which would then read as nobody.
     */
    const isRemembered = () => document.cookie.includes(`auth0.${clientId}.is.authenticated=`);
    return {
      start: async () => {
        if (location.pathname !== CALLBACK) {
          return undefined;
        }
        const { appState } = await auth0.handleRedirectCallback<string>();
        return appState ?? '/';
      },
      getToken: async ({ forceRefresh }) => {
        // Auth0 is asked, in the hidden frame, only where somebody signed in before.
        if (!(await readPerson()) && !isRemembered()) {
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
  return defineSession({ ...options, provider });
};
