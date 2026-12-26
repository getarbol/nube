/**
 * `@arbol-ai/nube/clerk/react`: Clerk as who signs people in to a web app, for its `app/auth.tsx`. Clerk's own browser SDK
 * keeps the session and renews its token each minute. The page loads that SDK from the instance, as Clerk's own React SDK
 * does, so the app's bundle does not carry it.
 */
import { loadClerkJSScript } from '@clerk/shared/loadClerkJsScript';
import type { HeadlessBrowserClerk } from '@clerk/shared/types';

import { untilAborted } from '../core/internal/wait';
import { defineSession } from '../react';
import type { DefinedSession, SessionOptions, SessionProvider } from '../react';

/** Where Clerk sends the browser back, with the page the person was on. */
const CALLBACK = '/callback';
/** How long Clerk has to answer its SDK or a token. By itself, the SDK would ask for a token again for three minutes. */
const TIMEOUT_MS = 10_000;

/** The Clerk instance that signs people in, and what `defineSession` takes. */
export interface ClerkSessionOptions extends Omit<SessionOptions, 'provider'> {
  /**
   * The publishable key of the instance, `pk_…`, which is no secret. It is the instance that `tokens.issuer` of
   * `nube.config.ts` names.
   */
  publishableKey: string;
}

/** Loads Clerk's SDK into the page and signs in with it whoever has a session, or throws when Clerk does not answer. */
const loadClerk = async (publishableKey: string): Promise<HeadlessBrowserClerk> => {
  await loadClerkJSScript({ publishableKey, scriptLoadTimeout: TIMEOUT_MS });
  // Where Clerk's script leaves the SDK, made for this key.
  const { Clerk: clerk } = window as Window & { Clerk?: HeadlessBrowserClerk };
  if (!clerk) {
    throw new TypeError('Clerk answered no SDK.');
  }
  // Only a development instance sends telemetry, to an address that the policy of `_headers` need not name.
  await clerk.load({ telemetry: false });
  if (!clerk.loaded) {
    throw new TypeError('Clerk did not start: the browser is offline.');
  }
  return clerk;
};

/**
 * Signs people in at Clerk, for `app/auth.tsx`, on the pages that Clerk hosts for the instance. Whoever still has something to
 * do there, such as choosing an organization, goes back to do it.
 *
 * @see [docs/guides/clerk.md](https://github.com/getarbol/nube/blob/main/docs/guides/clerk.md)
 * @example
 * export const { Authenticated, getAccessToken, useSession } = clerkSession({
 *   publishableKey: import.meta.env.MODE === 'production' ? 'pk_live_YOUR_KEY' : 'pk_test_YOUR_KEY',
 *   // Under `vp dev` everybody is the local developer. No build carries the token.
 *   developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
 * });
 */
export const clerkSession = ({ publishableKey, ...options }: ClerkSessionOptions): DefinedSession => {
  const provider = (): SessionProvider => {
    const loading = loadClerk(publishableKey);
    /** Clerk's SDK once it says who is signed in, or undefined when Clerk did not answer it. */
    const answered = async () => {
      const clerk = await loading.catch(() => {});
      return clerk?.status === 'ready' ? clerk : undefined;
    };
    return {
      start: async () => {
        // Clerk first takes from the address what a development instance puts there. If it failed, `getToken` says so.
        await answered();
        const { pathname, searchParams } = new URL(location.href);
        return pathname === CALLBACK ? (searchParams.get('page') ?? '/') : undefined;
      },
      getToken: async ({ forceRefresh }) => {
        const clerk = await loading;
        const { session } = clerk;
        // One with a task left is no session yet: the API refuses its token.
        if (!session || session.status === 'pending') {
          if (clerk.status !== 'ready') {
            throw new TypeError('Clerk does not say who is signed in.');
          }
          return null;
        }
        const organizationId = session.lastActiveOrganizationId;
        const request = { skipCache: forceRefresh, ...(organizationId ? { organizationId } : {}) };
        try {
          const token = await untilAborted(session.getToken(request), AbortSignal.timeout(TIMEOUT_MS));
          return token ? { token, userId: session.user.id, organizationId } : null;
        } catch (error) {
          if (clerk.session) {
            throw error;
          }
          // Clerk answered that the session ended.
          return null;
        }
      },
      signIn: async (page) => {
        const clerk = await answered();
        if (!clerk) {
          // Only Clerk knows where its pages are: the app starts again, and asks.
          location.reload();
          return;
        }
        const redirectUrl = `${location.origin}${CALLBACK}?${new URLSearchParams({ page })}`;
        await (clerk.session?.currentTask
          ? clerk.redirectToTasks({ redirectUrl })
          : clerk.redirectToSignIn({ redirectUrl }));
      },
      signOut: async () => {
        const clerk = await loading;
        if (clerk.session) {
          await clerk.signOut({ redirectUrl: '/' });
        } else {
          // Another tab ended it already, and Clerk's SDK would do nothing.
          location.assign('/');
        }
      },
    };
  };
  return defineSession({ ...options, provider });
};
