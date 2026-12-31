// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

/** Auth0 as the provider of a web app: what the app asks of Auth0's SDK, and what it makes of each answer. */
import { GenericError } from '@auth0/auth0-spa-js';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { auth0Session } from '../../src/auth0/react';
import { stubTabs } from '../react/tabs';

const ANA = { sub: 'auth0|ana', org_id: 'org_Acme' };
const PAGE = '/notes?status=open#last';

/** Auth0 and its SDK: who has a session there, whose tokens the app holds, and why Auth0 renews none. */
const auth0 = vi.hoisted(() => {
  const state: {
    signedIn?: { sub: string; org_id?: string } | undefined;
    held?: { sub: string; org_id?: string } | undefined;
    refusal?: Error | undefined;
    page?: string | undefined;
  } = {};
  /** The app receives the tokens of whoever has a session at Auth0. */
  const receive = () => {
    if (state.refusal) {
      return Promise.reject(state.refusal);
    }
    state.held = state.signedIn;
    return Promise.resolve();
  };
  const sdk = {
    handleRedirectCallback: vi.fn(async () => {
      await receive();
      return { appState: state.page };
    }),
    getIdTokenClaims: () => Promise.resolve(state.held),
    getTokenSilently: vi.fn(async () => {
      await receive();
      return state.held && `token of ${state.held.sub}`;
    }),
    loginWithRedirect: vi.fn(() => Promise.resolve()),
    logout: vi.fn(() => Promise.resolve()),
  };
  /** The client of the SDK, which a page makes with `new`. */
  class Client {
    handleRedirectCallback = sdk.handleRedirectCallback;
    getIdTokenClaims = sdk.getIdTokenClaims;
    getTokenSilently = sdk.getTokenSilently;
    loginWithRedirect = sdk.loginWithRedirect;
    logout = sdk.logout;
  }
  return {
    ...sdk,
    state,
    connect: vi.fn(Client),
  };
});
vi.mock('@auth0/auth0-spa-js', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Auth0Client: auth0.connect,
}));

/** What the SDK leaves in a browser where somebody signed in, until they sign out. */
const REMEMBERED = 'theme=dark; auth0.client_notebook.is.authenticated=true';
const cookies = vi.spyOn(document, 'cookie', 'get');
const reload = vi.fn<() => void>();
const logged = vi.spyOn(console, 'error');

beforeEach(() => {
  stubTabs();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(location, 'reload').mockImplementation(reload);
  logged.mockImplementation(() => {});
  history.replaceState(null, '', PAGE);
  cookies.mockReturnValue(REMEMBERED);
  auth0.state.signedIn = ANA;
  auth0.state.held = undefined;
  auth0.state.refusal = undefined;
  auth0.state.page = undefined;
});
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const settings = { domain: 'auth.example.test', clientId: 'client_notebook' };

/** Renders who is signed in, with the button that signs them out. */
const show = async () => {
  const { Authenticated, useSession } = auth0Session(settings);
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

describe('auth0Session', () => {
  it('asks for a token of the API at the origin of the app, once somebody must sign in', async () => {
    const { getAccessToken } = auth0Session(settings);
    expect(auth0.connect).not.toHaveBeenCalled();
    expect(await getAccessToken()).toBe('token of auth0|ana');
    expect(auth0.connect).toHaveBeenCalledExactlyOnceWith({
      domain: 'auth.example.test',
      clientId: 'client_notebook',
      authorizationParams: {
        audience: `${location.origin}/api`,
        redirect_uri: `${location.origin}/callback`,
      },
      authorizeTimeoutInSeconds: 10,
    });
  });

  it('says who is signed in, and in which organization', async () => {
    await show();
    expect(document.body.textContent).toBe('auth0|ana of org_Acme');
    auth0.state.signedIn = { sub: 'auth0|ana' };
    await show();
    expect(document.body.textContent).toBe('auth0|ana of null');
  });

  it('signs in whoever has no session, and comes back to their page', async () => {
    auth0.state.signedIn = undefined;
    await show();
    expect(auth0.loginWithRedirect).toHaveBeenCalledExactlyOnceWith({ appState: PAGE });

    history.replaceState(null, '', '/callback?code=good-once&state=known');
    auth0.state.signedIn = ANA;
    auth0.state.page = PAGE;
    await show();
    expect(auth0.handleRedirectCallback).toHaveBeenCalledOnce();
    expect(location.href).toBe(`${location.origin}${PAGE}`);
    expect(document.body.textContent).toBe('auth0|ana of org_Acme');
  });

  it('asks Auth0 for nobody where nobody signed in before, and leaves for its page at once', async () => {
    cookies.mockReturnValue('theme=dark; auth0.another_client.is.authenticated=true');
    await show();
    expect(auth0.getTokenSilently).not.toHaveBeenCalled();
    expect(auth0.loginWithRedirect).toHaveBeenCalledExactlyOnceWith({ appState: PAGE });
  });

  it.each([new GenericError('timeout', 'Timeout'), new TypeError('Failed to fetch')])(
    'stays on the page, with a button to try again, when Auth0 does not answer a reload: %s',
    async (refusal) => {
      auth0.state.refusal = refusal;
      await show();
      expect(auth0.loginWithRedirect).not.toHaveBeenCalled();
      expect(document.body.textContent).toContain('Try again');
      await act(() => Promise.resolve(document.querySelector('button')?.click()));
      expect(auth0.loginWithRedirect).toHaveBeenCalledExactlyOnceWith({ appState: PAGE });
    },
  );

  it('starts at the first page after a sign-in that began at none, such as an invitation', async () => {
    history.replaceState(null, '', '/callback?code=good-once&state=known');
    await show();
    expect(location.pathname + location.search).toBe('/');
    expect(document.body.textContent).toBe('auth0|ana of org_Acme');
  });

  it('ends a sign-in only at its callback, whatever another address holds', async () => {
    history.replaceState(null, '', '/notes?code=of-a-discount&state=open');
    await show();
    expect(auth0.handleRedirectCallback).not.toHaveBeenCalled();
    expect(document.body.textContent).toBe('auth0|ana of org_Acme');
  });

  it('renews a token when a call asks for a new one, and otherwise uses the one it holds', async () => {
    const { getAccessToken } = auth0Session(settings);
    await getAccessToken();
    expect(auth0.getTokenSilently).toHaveBeenLastCalledWith({ cacheMode: 'on' });
    await getAccessToken({ forceRefresh: true });
    expect(auth0.getTokenSilently).toHaveBeenLastCalledWith({ cacheMode: 'off' });
  });

  it.each(['login_required', 'consent_required', 'interaction_required'])(
    'has no token when Auth0 answers %s, which only the person can solve',
    async (code) => {
      const { getAccessToken } = auth0Session(settings);
      await getAccessToken();
      auth0.state.refusal = new GenericError(code, 'Only the person can go on.');
      expect(await getAccessToken()).toBeNull();
    },
  );

  it.each([new GenericError('timeout', 'Timeout'), new TypeError('Failed to fetch')])(
    'fails the call when Auth0 does not answer: %s',
    async (refusal) => {
      const { getAccessToken } = auth0Session(settings);
      await getAccessToken();
      auth0.state.refusal = refusal;
      await expect(getAccessToken()).rejects.toBe(refusal);
    },
  );

  it('reads whose a token is after it arrives, so one of another person starts the app again', async () => {
    const { getAccessToken } = auth0Session(settings);
    await getAccessToken();
    auth0.state.signedIn = { sub: 'auth0|luis', org_id: 'org_Acme' };
    expect(await getAccessToken({ forceRefresh: true })).toBeNull();
    expect(reload).toHaveBeenCalled();
  });

  it('signs out at Auth0 too, and comes back to the app', async () => {
    await show();
    await act(() => Promise.resolve(document.querySelector('button')?.click()));
    expect(auth0.logout).toHaveBeenCalledExactlyOnceWith({ logoutParams: { returnTo: location.origin } });
  });

  it('takes what every session does, such as the local developer', async () => {
    const { getAccessToken } = auth0Session({ ...settings, developmentToken: 'development-token' });
    expect(await getAccessToken()).toBe('development-token');
    expect(auth0.connect).not.toHaveBeenCalled();
  });
});
