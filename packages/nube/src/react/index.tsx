/**
 * `@arbol-ai/nube/react`: who uses a web app, for its `app/auth.tsx`. An identity provider says how it signs a person in and
 * answers a token. What is the same for every provider is here: the app is shown to one person in one organization, and
 * starts again for anybody else.
 */
import { createContext, Suspense, use, useContext } from 'react';
import type { ComponentType, ReactNode } from 'react';

import { untilAborted } from '../core/internal/wait';

/** An access token, and whose it is. */
export interface SessionToken {
  /** What each call sends as its bearer: an access token for the API at this origin, never an ID token. */
  token: string;
  /** The person, by the id a handler reads as `auth.userId`. For another one, the app starts again. */
  userId: string;
  /** The organization they signed in to, or null when the provider names none. For another one, the app starts again. */
  organizationId: string | null;
}

/** An identity provider, written over its own browser SDK, which keeps the session and its tokens. */
export interface SessionProvider {
  /**
   * Called once, before the others. It ends the sign-in the browser comes back from, and answers the `page` that `signIn`
   * received; undefined when the browser comes back from none. It throws when that sign-in failed.
   */
  start: () => Promise<string | undefined>;
  /**
   * An access token, a new one with `forceRefresh`. Null when only the person can go on, at the provider's page. It throws
   * when the provider does not answer, and never leaves the page.
   */
  getToken: (request: {
    /** Asks for a new token though the SDK holds one: the API refused that one, or the person came back to the page. */
    forceRefresh: boolean;
  }) => Promise<SessionToken | null>;
  /** Leaves for the provider's page, to come back to `page`, an address of this app. */
  signIn: (page: string) => Promise<void>;
  /** Ends the session here and at the provider, and comes back to the app. */
  signOut: () => Promise<void>;
}

/** Who is signed in, and how they leave. */
export interface Session {
  /** The person, by the id a handler reads as `auth.userId`. */
  userId: string;
  /** The organization they signed in to, or null when the provider names none. */
  organizationId: string | null;
  /** Ends the session here and at the provider, and comes back to the app. */
  signOut: () => Promise<void>;
}

/** What `app/auth.tsx` says of its project. */
export interface SessionOptions {
  /** Makes the provider, once, when the app first needs somebody signed in. Without one, nobody can sign in. */
  provider?: () => SessionProvider;
  /**
   * The token of the local developer, who then uses the app without signing in. Take it from the environment, under
   * `vp dev` alone: without it, people sign in at the provider.
   */
  developmentToken?: string | false | undefined;
  /** What a person sees when their sign-in failed: a page that says so and a button, unless this says otherwise. */
  failed?: ComponentType<{
    /** Tries again. Call it when the person asks: a page that did it by itself would never stop. */
    signIn: () => Promise<void>;
  }>;
  /** What a person sees until the app can be shown: nothing, unless this says otherwise. */
  loading?: ComponentType;
}

/** What `app/auth.tsx` exports: the same three names for every provider. */
export interface DefinedSession {
  /** Shows the app to a person who can call the API, and signs anyone else in. */
  Authenticated: ComponentType<{
    /** The app, which is rendered once somebody is signed in. */
    children: ReactNode;
  }>;
  /** The access token of one call, or null when nobody is signed in. It never leaves the page: a preload calls it too. */
  getAccessToken: (request?: {
    /**
     * Asks the provider for a new token, as the client does when the API refuses one.
     *
     * @default false
     */
    forceRefresh?: boolean;
  }) => Promise<string | null>;
  /** Who is signed in and how they leave, for what is inside `Authenticated`. */
  useSession: () => Session;
}

/**
 * Who uses the app, for `app/auth.tsx`. The entry of a provider calls it with its own, such as `auth0Session` of
 * `/auth0/react`; for any other one, write its `provider`. Nothing begins before the app asks for somebody.
 *
 * @see [docs/guides/web-apps.md](https://github.com/getarbol/nube/blob/main/docs/guides/web-apps.md)
 * @example
 * export const { Authenticated, getAccessToken, useSession } = defineSession({
 *   provider: () => ({
 *     start: () => identity.finishSignIn(),
 *     getToken: async ({ forceRefresh }) => {
 *       const session = await identity.getSession({ renew: forceRefresh });
 *       return session && { token: session.token, userId: session.userId, organizationId: session.organizationId };
 *     },
 *     signIn: (page) => identity.signIn({ returnTo: page }),
 *     signOut: () => identity.signOut(),
 *   }),
 *   // Under `vp dev` everybody is the local developer. No build carries the token.
 *   developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
 * });
 */
export const defineSession = ({
  provider,
  developmentToken,
  failed: Failed = SignInFailed,
  loading: Loading = Nothing,
}: SessionOptions): DefinedSession => {
  const connect = developmentToken ? () => localDeveloper(developmentToken) : provider;
  if (!connect) {
    return NOBODY;
  }
  // Here, before the app adds its own, as its router does: Chrome runs these listeners in the order they were added, whatever
  // their `capture`. A test of one page may import this where there is no window.
  globalThis.window?.addEventListener('beforeunload', silenceWhileHidden, { capture: true });
  let opened: ReturnType<typeof openSession> | undefined;
  /** Opened once: the code a provider comes back with is good once, and React may render a component twice. */
  const open = () => {
    opened ??= openSession(connect());
    return opened;
  };
  const Gate = ({ children }: { children: ReactNode }) => {
    const { started, signIn } = open();
    const session = use(started);
    if (session === 'failed') {
      // A person decides to try again: by itself, the page would do it forever.
      return <Failed signIn={signIn} />;
    }
    // Without a session the browser is on its way to the provider's page.
    return session ? <SessionContext value={session}>{children}</SessionContext> : <Loading />;
  };
  return {
    Authenticated: ({ children }) => (
      <Suspense fallback={<Loading />}>
        <Gate>{children}</Gate>
      </Suspense>
    ),
    getAccessToken: (request) => open().getAccessToken(request),
    useSession,
  };
};

/**
 * The page of this app that a provider came back to, and the first one when it names another site: a provider may carry the
 * page in an address, where anybody can write.
 */
const localPath = (page: string): string => {
  const { origin, pathname, search, hash } = new URL(page, location.origin);
  // A path that begins with two slashes is the address of another site.
  return origin === location.origin && !pathname.startsWith('//') ? pathname + search + hash : '/';
};

/** How long a page that came back stays hidden while its provider answers. Past that, a reload says more than a blank page. */
const BACK_TIMEOUT_MS = 5000;

/** The one session of the app: whom it started for, and the token of each call. */
const openSession = (provider: SessionProvider) => {
  /** Leaves to sign somebody in, and comes back to the page they are on. */
  const signIn = () => provider.signIn(location.pathname + location.search + location.hash);

  const getAccessToken = async ({ forceRefresh = false }: { forceRefresh?: boolean } = {}) => {
    const session = await started;
    if (!session || session === 'failed') {
      return null;
    }
    const held = await provider.getToken({ forceRefresh });
    if (held && (held.userId !== session.userId || held.organizationId !== session.organizationId)) {
      // Another tab signed somebody else in, or the organization changed: the app starts again for them.
      location.reload();
      return null;
    }
    return held?.token ?? null;
  };

  /** Whether the app is still for whoever is signed in. A provider that does not answer says nothing of it. */
  const isTheirs = async () => {
    try {
      const token = getAccessToken({ forceRefresh: true });
      return (await untilAborted(token, AbortSignal.timeout(BACK_TIMEOUT_MS))) !== null;
    } catch {
      return false;
    }
  };

  /** Ends the sign-in the browser comes back from, and answers the page it began at, where the app now is. */
  const comeBack = async () => {
    try {
      const page = await provider.start();
      if (page !== undefined) {
        history.replaceState(null, '', localPath(page));
      }
      return page;
    } catch (error) {
      // The address holds the provider's answer, which is good once. Without it, a reload starts afresh.
      history.replaceState(null, '', '/');
      throw error;
    }
  };

  /** Whom the app is for, or null when the browser leaves to sign somebody in. */
  const start = async (): Promise<Session | 'failed' | null> => {
    const leaveHidden = hideForBack(isTheirs);
    try {
      const page = await comeBack();
      const held = await provider.getToken({ forceRefresh: false });
      if (held) {
        const { userId, organizationId } = held;
        return { userId, organizationId, signOut: () => leaveHidden(() => provider.signOut()) };
      }
      if (page !== undefined) {
        throw new Error('The provider signed somebody in, and answers no token for them.');
      }
      await signIn();
      return null;
    } catch (error) {
      console.error(error);
      return 'failed';
    }
  };
  const started = start();
  return { started, signIn, getAccessToken };
};

/**
 * A browser keeps the page it leaves, for Back. This one comes back hidden until `isTheirs` says that it is still the same
 * person's, and then as they left it. For anybody else the app starts again. Answers how to leave by a sign-out.
 */
const hideForBack = (isTheirs: () => Promise<boolean>) => {
  /** Shows the page again, while it is hidden. */
  let show: (() => void) | undefined;
  const hide = () => {
    show ??= hidePage();
  };
  window.addEventListener('pagehide', ({ persisted }) => {
    if (persisted) {
      hide();
    }
  });
  window.addEventListener('pageshow', async ({ persisted }) => {
    if (!persisted) {
      return;
    }
    // Without a network no provider answers, so nobody waits for one.
    if (navigator.onLine && (await isTheirs())) {
      show?.();
      show = undefined;
    } else {
      location.reload();
    }
  });

  const hideUnlessAsked = (event: BeforeUnloadEvent) => {
    if (!event.defaultPrevented && !event.returnValue) {
      hide();
    }
  };
  return async (signOut: () => Promise<void>) => {
    // Back paints the last frame the page had, before it can hide itself: after a sign-out, that one is blank already.
    window.addEventListener('beforeunload', hideUnlessAsked, { once: true });
    try {
      await signOut();
    } catch (error) {
      window.removeEventListener('beforeunload', hideUnlessAsked);
      throw error;
    }
  };
};

/** Hides the page, and answers how to show it as it was: a hidden one loses its scroll and its focus. */
const hidePage = () => {
  const { scrollX: left, scrollY: top } = window;
  const focused = document.activeElement;
  document.documentElement.style.display = 'none';
  return () => {
    document.documentElement.style.display = '';
    scrollTo({ left, top, behavior: 'instant' });
    if (focused instanceof HTMLElement) {
      focused.focus({ preventScroll: true });
    }
  };
};

/** An app may ask before it is left, and nobody can answer about a page they do not see. */
const silenceWhileHidden = (event: Event) => {
  if (document.documentElement.style.display === 'none') {
    event.stopImmediatePropagation();
  }
};

/** The local developer, whom the Worker admits with this token. */
const localDeveloper = (token: string): SessionProvider => ({
  start: () => Promise.resolve(undefined),
  getToken: () => Promise.resolve({ token, userId: 'local-developer', organizationId: 'local-development' }),
  signIn: () => Promise.resolve(),
  signOut: () => Promise.resolve(location.reload()),
});

const SessionContext = createContext<Session | null>(null);

const useSession = (): Session => {
  const session = useContext(SessionContext);
  if (!session) {
    throw new TypeError('useSession is for what is inside Authenticated.');
  }
  return session;
};

/** What a project has until it chooses a provider. */
const NOBODY: DefinedSession = {
  Authenticated: () => <p>Nobody can sign in yet: app/auth.tsx has no identity provider.</p>,
  getAccessToken: () => Promise.resolve(null),
  useSession,
};

const SignInFailed = ({ signIn }: { signIn: () => Promise<void> }) => (
  <main>
    <h1>We could not sign you in</h1>
    <button type="button" onClick={signIn}>
      Try again
    </button>
  </main>
);

const Nothing = () => null;
