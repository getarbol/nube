/**
 * `@arbol-ai/nube/workos/react`: WorkOS as who signs people in to a web app, for its `app/auth.tsx`. WorkOS's own SDK keeps
 * the access token in memory. What renews it is a cookie that no script reads, once the project has a domain for it.
 */
import { createClient, LoginRequiredError, NoSessionError } from '@workos-inc/authkit-js';

import { defineSession } from '../react';
import type { DefinedSession, SessionOptions, SessionProvider, SessionToken } from '../react';

/** Where WorkOS sends the browser back: one of the application's redirect URIs. */
const CALLBACK = '/callback';

/** The application at WorkOS that signs people in, whose domain and client id are no secret, with what `defineSession` takes. */
export interface WorkosSessionOptions extends Omit<SessionOptions, 'provider'> {
  /**
   * The domain of WorkOS's Authentication API, `auth-api.example.com`: your own, on the app's site, so that what renews a
   * session is a cookie no script reads. It is not the AuthKit domain. `false` where WorkOS takes none, as in its staging:
   * the browser's storage then keeps it, where any script of the page reads it, so sign only invented people in.
   */
  domain: string | false;
  /** The client id of the application, one of those that `sessions.clients` of `workosAuth` admits. */
  clientId: string;
}

/**
 * Signs people in at WorkOS, for `app/auth.tsx`. Its sessions open the HTTP API that `verifier.ts` gives to `sessions`.
 *
 * @see [docs/guides/workos.md](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md)
 * @example
 * export const { Authenticated, getAccessToken, useSession } = workosSession({
 *   domain: 'auth-api.example.com',
 *   clientId: 'YOUR_CLIENT_ID',
 *   // Under `vp dev` everybody is the local developer. No build carries the token.
 *   developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
 * });
 */
export const workosSession = ({ domain, clientId, ...options }: WorkosSessionOptions): DefinedSession => {
  const provider = (): SessionProvider => {
    /** The last token WorkOS answered with whose it is, so the two are never of different people. */
    let held: SessionToken | undefined;
    /** The page a sign-in began at, once that sign-in has ended. */
    let returnedTo: string | undefined;
    const connecting = createClient(clientId, {
      // Without a cookie the SDK keeps what renews the session in local storage. At localhost it decides so by itself.
      ...(domain === false ? { devMode: true } : { apiHostname: domain }),
      redirectUri: `${location.origin}${CALLBACK}`,
      onRefresh: ({ accessToken, user, organizationId = null }) => {
        held = { token: accessToken, userId: user.id, organizationId };
      },
      onRedirectCallback: ({ state }) => {
        returnedTo = typeof state?.page === 'string' ? state.page : '/';
      },
    });
    return {
      start: async () => {
        const answer = new URLSearchParams(location.search);
        const isBack = location.pathname === CALLBACK;
        await connecting;
        if (isBack && returnedTo === undefined) {
          // The SDK logs why a code was not good and goes on. An answer without a code it does not read.
          throw new Error(
            `WorkOS signed nobody in: ${answer.get('error_description') ?? answer.get('error') ?? 'the code it gave is not good.'}`
          );
        }
        return returnedTo;
      },
      getToken: async ({ forceRefresh }) => {
        const authkit = await connecting;
        try {
          await authkit.getAccessToken({ forceRefresh });
          return held ?? null;
        } catch (error) {
          if (error instanceof LoginRequiredError) {
            return null;
          }
          throw error;
        }
      },
      signIn: async (page) => {
        const authkit = await connecting;
        await authkit.signIn({ state: { page } });
      },
      signOut: async () => {
        const authkit = await connecting;
        try {
          authkit.signOut({ returnTo: location.origin });
        } catch (error) {
          if (!(error instanceof NoSessionError)) {
            throw error;
          }
          // It ended before they asked, so WorkOS has nothing to end.
          location.assign(location.origin);
        }
      },
    };
  };
  return defineSession({ ...options, provider });
};
