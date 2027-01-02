// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

/** Clerk as the provider of a web app: what the app asks of Clerk's SDK, and what it makes of each answer. */
import type { loadClerkJSScript } from '@clerk/shared/loadClerkJsScript';
import type { HeadlessBrowserClerk } from '@clerk/shared/types';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { clerkSession } from '../../src/clerk/react';
import { stubTabs } from '../react/tabs';

const PAGE = '/notes?status=open#last';
const settings = { publishableKey: 'pk_test_example' };

type ClerkSession = NonNullable<HeadlessBrowserClerk['session']>;
/** What the app reads of Clerk's session. */
type Session = Pick<ClerkSession, 'status' | 'currentTask' | 'lastActiveOrganizationId' | 'getToken'> & {
  user: Pick<ClerkSession['user'], 'id'>;
};

/** Loads Clerk's script, which leaves the SDK in the page. */
const loadScript = vi.hoisted(() => vi.fn<typeof loadClerkJSScript>());
vi.mock('@clerk/shared/loadClerkJsScript', () => ({ loadClerkJSScript: loadScript }));

const getToken = vi.fn<Session['getToken']>();
/** Clerk's session of a person, in the organization they chose. */
const createSession = (userId: string, lastActiveOrganizationId: string | null = 'org_Acme'): Session => ({
  status: 'active',
  user: { id: userId },
  lastActiveOrganizationId,
  getToken,
});
/** The session of somebody who has yet to choose an organization. */
const pending: Session = {
  ...createSession('user_ana', null),
  status: 'pending',
  currentTask: { key: 'choose-organization' },
};

/** Clerk's SDK as its script leaves it: nobody knows who is signed in before `load`. */
const createSdk = (session: Session | null) => {
  const sdk = {
    loaded: false,
    status: 'loading',
    session: undefined as Session | null | undefined,
    load: vi.fn<HeadlessBrowserClerk['load']>(() => {
      Object.assign(sdk, { loaded: true, status: 'ready', session });
      return Promise.resolve();
    }),
    redirectToSignIn: vi.fn<HeadlessBrowserClerk['redirectToSignIn']>(() => Promise.resolve()),
    redirectToTasks: vi.fn<HeadlessBrowserClerk['redirectToTasks']>(() => Promise.resolve()),
    signOut: vi.fn<() => Promise<void>>(() => Promise.resolve()),
  };
  return sdk;
};
/** The SDK that the next app loads, where `session` is who is signed in. */
const serve = (session: Session | null) => {
  const sdk = createSdk(session);
  loadScript.mockImplementation(() => {
    vi.stubGlobal('Clerk', sdk);
    return Promise.resolve(null);
  });
  return sdk;
};

const reload = vi.fn<() => void>();
const assign = vi.fn<(url: string | URL) => void>();
const logged = vi.spyOn(console, 'error');

beforeEach(() => {
  stubTabs();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(location, 'reload').mockImplementation(reload);
  vi.spyOn(location, 'assign').mockImplementation(assign);
  logged.mockImplementation(() => {});
  getToken.mockResolvedValue('token-of-ana');
  history.replaceState(null, '', PAGE);
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

/** Renders who is signed in, with the button that signs them out. */
const show = async () => {
  const { Authenticated, useSession } = clerkSession(settings);
  const Page = () => {
    const { userId, organizationId, signOut } = useSession();
    return (
      <button type="button" onClick={signOut}>
        {`${userId} of ${organizationId}`}
      </button>
    );
  };
  const place = document.createElement('div');
  document.body.replaceChildren(place);
  await act(() =>
    Promise.resolve(
      createRoot(place).render(
        <Authenticated>
          <Page />
        </Authenticated>,
      ),
    ),
  );
};
const click = () => act(() => Promise.resolve(document.querySelector('button')?.click()));
/** The address that comes back to a page of the app. */
const buildCallback = (page: string) => `${location.origin}/callback?${new URLSearchParams({ page })}`;

describe('clerkSession', () => {
  it("loads the instance's SDK once somebody must sign in, without its telemetry", async () => {
    const sdk = serve(createSession('user_ana'));
    const { getAccessToken } = clerkSession(settings);
    expect(loadScript).not.toHaveBeenCalled();
    expect(await getAccessToken()).toBe('token-of-ana');
    await getAccessToken();
    expect(loadScript).toHaveBeenCalledExactlyOnceWith({
      publishableKey: 'pk_test_example',
      scriptLoadTimeout: 10_000,
    });
    expect(sdk.load).toHaveBeenCalledExactlyOnceWith({ telemetry: false });
  });

  it('says who is signed in, and in which organization', async () => {
    serve(createSession('user_ana'));
    await show();
    expect(document.body.textContent).toBe('user_ana of org_Acme');
    expect(getToken).toHaveBeenLastCalledWith({ skipCache: false, organizationId: 'org_Acme' });

    serve(createSession('user_ana', null));
    await show();
    expect(document.body.textContent).toBe('user_ana of null');
    expect(getToken).toHaveBeenLastCalledWith({ skipCache: false });
  });

  it('signs in whoever has no session, and comes back to their page', async () => {
    const sdk = serve(null);
    await show();
    expect(sdk.redirectToSignIn).toHaveBeenCalledExactlyOnceWith({ redirectUrl: buildCallback(PAGE) });

    history.replaceState(null, '', buildCallback(PAGE));
    serve(createSession('user_ana'));
    await show();
    expect(location.href).toBe(`${location.origin}${PAGE}`);
    expect(document.body.textContent).toBe('user_ana of org_Acme');
  });

  it('sends back whoever has still something to do at Clerk, such as choosing an organization', async () => {
    const sdk = serve(pending);
    await show();
    expect(getToken).not.toHaveBeenCalled();
    expect(sdk.redirectToTasks).toHaveBeenCalledExactlyOnceWith({ redirectUrl: buildCallback(PAGE) });
    expect(sdk.redirectToSignIn).not.toHaveBeenCalled();
  });

  it('never goes round: whoever comes back without a session sees that the sign-in failed', async () => {
    history.replaceState(null, '', buildCallback(PAGE));
    const sdk = serve(null);
    await show();
    expect(document.body.textContent).toContain('We could not sign you in');
    expect(sdk.redirectToSignIn).not.toHaveBeenCalled();
    await click();
    expect(sdk.redirectToSignIn).toHaveBeenCalledOnce();
  });

  it.each(['/callback', '/callback?page=https%3A%2F%2Felsewhere.example%2F'])(
    'starts at the first page when it comes back to none of the app: %s',
    async (address) => {
      history.replaceState(null, '', address);
      serve(createSession('user_ana'));
      await show();
      expect(location.href).toBe(`${location.origin}/`);
      expect(document.body.textContent).toBe('user_ana of org_Acme');
    },
  );

  it('reads the address after Clerk has taken its own from it', async () => {
    history.replaceState(null, '', `${buildCallback('/notes')}&__clerk_db_jwt=dvb_TEST`);
    const sdk = serve(createSession('user_ana'));
    const start = sdk.load.getMockImplementation();
    sdk.load.mockImplementation(async () => {
      history.replaceState(null, '', buildCallback('/notes'));
      await start?.();
    });
    await show();
    expect(location.href).toBe(`${location.origin}/notes`);
  });

  it('asks for a new token when a call asks for one, and otherwise takes the one Clerk holds', async () => {
    serve(createSession('user_ana'));
    const { getAccessToken } = clerkSession(settings);
    await getAccessToken({ forceRefresh: true });
    expect(getToken).toHaveBeenLastCalledWith({ skipCache: true, organizationId: 'org_Acme' });
  });

  it('has no token once Clerk answers that the session ended', async () => {
    const sdk = serve(createSession('user_ana'));
    const { getAccessToken } = clerkSession(settings);
    await getAccessToken();
    getToken.mockImplementation(() => {
      sdk.session = null;
      return Promise.reject(new Error('Unauthenticated'));
    });
    expect(await getAccessToken({ forceRefresh: true })).toBeNull();
    expect(await getAccessToken()).toBeNull();
    expect(sdk.redirectToSignIn).not.toHaveBeenCalled();
  });

  it('fails the call when Clerk does not answer, and waits ten seconds for it', async () => {
    serve(createSession('user_ana'));
    const { getAccessToken } = clerkSession(settings);
    await getAccessToken();
    getToken.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(getAccessToken()).rejects.toThrow('Failed to fetch');

    const patience = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(patience.signal);
    getToken.mockReturnValue(Promise.race([]));
    const call = getAccessToken();
    await vi.waitFor(() => expect(timeout).toHaveBeenCalledWith(10_000));
    patience.abort(new DOMException('Too late', 'TimeoutError'));
    await expect(call).rejects.toThrow('Too late');
    timeout.mockRestore();
  });

  // What Clerk's SDK says when Clerk is down, and when the browser is offline.
  it.each([
    { loaded: true, status: 'degraded', session: null },
    { loaded: false, status: 'loading', session: undefined },
  ])('takes no answer for a failure, not for nobody, and starts again when asked: $status', async (state) => {
    const sdk = serve(null);
    sdk.load.mockImplementation(() => {
      Object.assign(sdk, state);
      return Promise.resolve();
    });
    await show();
    expect(document.body.textContent).toContain('We could not sign you in');
    await click();
    expect(sdk.redirectToSignIn).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("starts again when asked after Clerk's script did not arrive", async () => {
    const refusal = new Error('Failed to load Clerk JS');
    loadScript.mockRejectedValue(refusal);
    await show();
    expect(document.body.textContent).toContain('We could not sign you in');
    expect(logged).toHaveBeenCalledWith(refusal);
    await click();
    expect(reload).toHaveBeenCalledOnce();
    // The person stays at their page, so the app starts there.
    expect(location.href).toBe(`${location.origin}${PAGE}`);
  });

  it('starts the app again for another person or another organization', async () => {
    const sdk = serve(createSession('user_ana'));
    const { getAccessToken } = clerkSession(settings);
    await getAccessToken();
    sdk.session = createSession('user_luis');
    expect(await getAccessToken()).toBeNull();
    expect(reload).toHaveBeenCalledOnce();
    sdk.session = createSession('user_ana', 'org_Other');
    expect(await getAccessToken()).toBeNull();
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('signs out at Clerk too, and comes back to the app, whoever ended the session', async () => {
    const sdk = serve(createSession('user_ana'));
    await show();
    await click();
    expect(sdk.signOut).toHaveBeenCalledExactlyOnceWith({ redirectUrl: '/' });
    expect(assign).not.toHaveBeenCalled();
    sdk.session = null;
    await click();
    expect(sdk.signOut).toHaveBeenCalledOnce();
    expect(assign).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('takes what every session does, such as the local developer', async () => {
    const { getAccessToken } = clerkSession({ ...settings, developmentToken: 'development-token' });
    expect(await getAccessToken()).toBe('development-token');
    expect(loadScript).not.toHaveBeenCalled();
  });
});
