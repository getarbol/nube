// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

/**
 * WorkOS as the provider of a web app: what the app asks of WorkOS, and what it makes of each answer.
 * WorkOS's own SDK runs here as it is, over an invented WorkOS, so what the app relies on in it is tested
 * too.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { workosSession } from '../../src/workos/react';
import { stubTabs } from '../react/tabs';

const ANA = { id: 'user_ANA', organization: 'org_ACME' };
const PAGE = '/notes?status=open#last';
const AUTHENTICATE = '/user_management/authenticate';

/** An access token as the SDK reads it: when it ends and which session it is of. The API alone verifies one. */
const tokenOf = (id: string) => {
  const part = (json: object) => btoa(JSON.stringify(json));
  return `${part({ alg: 'RS256' })}.${part({ sub: id, sid: `session_of_${id}`, iat: 0, exp: 300 })}.signature`;
};

/** WorkOS: who has a session there, and how it fails when it does. */
const workos: { signedIn?: { id: string; organization?: string } | undefined; failure?: number | undefined } =
  {};
const asked =
  vi.fn<(url: string, request: { credentials?: string; body: Record<string, unknown> }) => void>();
/** Answers a code or a session as WorkOS documents: https://workos.com/docs/reference/authkit/authentication */
const answerSession = async (input: URL, { credentials, body }: RequestInit) => {
  asked(String(input), { ...(credentials ? { credentials } : {}), body: JSON.parse(String(body)) });
  const { signedIn, failure } = workos;
  await Promise.resolve();
  if (failure) {
    return Response.json({ error: 'server_error' }, { status: failure });
  }
  if (!signedIn) {
    return Response.json({ error: 'invalid_grant', error_description: 'It ended.' }, { status: 400 });
  }
  return Response.json({
    user: { object: 'user', id: signedIn.id, email: 'person@example.test' },
    organization_id: signedIn.organization,
    access_token: tokenOf(signedIn.id),
    refresh_token: `renews-${signedIn.id}`,
    authentication_method: 'Password',
  });
};

const reload = vi.fn<() => void>();
const leave = vi.fn<(address: string | URL) => void>();
const logged = vi.spyOn(console, 'error');

beforeEach(() => {
  stubTabs();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('fetch', answerSession);
  // The SDK renews in one tab at a time, by a lock that this browser does not have.
  vi.stubGlobal('navigator', {
    onLine: true,
    locks: { request: (_name: string, _options: object, renew: () => unknown) => renew() },
  });
  vi.spyOn(location, 'reload').mockImplementation(reload);
  vi.spyOn(location, 'assign').mockImplementation(leave);
  vi.spyOn(console, 'debug').mockImplementation(() => {});
  logged.mockImplementation(() => {});
  history.replaceState(null, '', PAGE);
  workos.signedIn = ANA;
  workos.failure = undefined;
});
afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const settings = { domain: 'auth-api.example.test', clientId: 'client_NOTEBOOK' } as const;

/** Renders who is signed in, with the button that signs them out. */
const show = async (stated: Parameters<typeof workosSession>[0] = settings) => {
  const { Authenticated, getAccessToken, useSession } = workosSession(stated);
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
  await act(async () => {
    createRoot(place).render(
      <Authenticated>
        <Page />
      </Authenticated>,
    );
    await getAccessToken().catch(() => {});
  });
  return getAccessToken;
};
/** The address the app last left for. */
const leftFor = () => new URL(String(leave.mock.lastCall?.[0]));

/**
 * Leaves to sign in from a page and comes back, with what WorkOS adds to the address: a code, unless `answer`
 * says other.
 */
const comeBack = async (answer = 'code=good-once') => {
  workos.signedIn = undefined;
  await show();
  const { searchParams } = leftFor();
  asked.mockClear();
  workos.signedIn = ANA;
  const state = encodeURIComponent(searchParams.get('state') ?? '');
  history.replaceState(null, '', `/callback?${answer}&state=${state}`);
};

describe('workosSession', () => {
  it('asks the domain of the project, which keeps in a cookie what renews a session', async () => {
    // At localhost the SDK decides by itself. Here the app is served as people use it.
    vi.spyOn(location, 'hostname', 'get').mockReturnValue('notebook.example.test');
    const { getAccessToken } = workosSession(settings);
    expect(asked).not.toHaveBeenCalled();
    expect(await getAccessToken()).toBe(tokenOf(ANA.id));
    expect(asked).toHaveBeenLastCalledWith(`https://auth-api.example.test${AUTHENTICATE}`, {
      credentials: 'include',
      body: { client_id: 'client_NOTEBOOK', grant_type: 'refresh_token' },
    });
    expect(localStorage).toHaveLength(0);
  });

  it('keeps it in the storage of the browser only where the project says that it has no domain', async () => {
    vi.spyOn(location, 'hostname', 'get').mockReturnValue('preview.example.test');
    const { getAccessToken } = workosSession({ ...settings, domain: false });
    await getAccessToken();
    expect(asked).toHaveBeenLastCalledWith(`https://api.workos.com${AUTHENTICATE}`, {
      body: { client_id: 'client_NOTEBOOK', grant_type: 'refresh_token' },
    });
    expect(Object.values({ ...localStorage })).toEqual(['renews-user_ANA']);
  });

  it('says who is signed in, and in which organization', async () => {
    await show();
    expect(document.body.textContent).toBe('user_ANA of org_ACME');
    workos.signedIn = { id: 'user_ANA' };
    await show();
    expect(document.body.textContent).toBe('user_ANA of null');
  });

  it('signs in whoever has no session, and comes back to their page', async () => {
    await comeBack();
    const { origin, pathname, searchParams } = leftFor();
    expect(origin + pathname).toBe('https://auth-api.example.test/user_management/authorize');
    expect(Object.fromEntries(searchParams)).toMatchObject({
      client_id: 'client_NOTEBOOK',
      redirect_uri: `${location.origin}/callback`,
      code_challenge_method: 'S256',
    });

    await show();
    expect(asked).toHaveBeenCalledExactlyOnceWith(
      `https://auth-api.example.test${AUTHENTICATE}`,
      expect.objectContaining({
        body: expect.objectContaining({ grant_type: 'authorization_code', code: 'good-once' }),
      }),
    );
    expect(location.href).toBe(`${location.origin}${PAGE}`);
    expect(document.body.textContent).toBe('user_ANA of org_ACME');
  });

  it.each([
    ['nothing', ''],
    ['no page', '{"page":7}'],
    ['no JSON', 'notes'],
    ['another site', '{"page":"https://elsewhere.example.test/notes"}'],
  ])('starts at the first page when the state that comes back holds %s', async (_what, state) => {
    await comeBack();
    history.replaceState(null, '', `/callback?code=good-once&state=${encodeURIComponent(state)}`);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await show();
    expect(location.pathname + location.search).toBe('/');
    expect(document.body.textContent).toBe('user_ANA of org_ACME');
  });

  it('ends a sign-in only at its callback, whatever another address holds', async () => {
    history.replaceState(null, '', '/notes?code=of-a-discount&state=open');
    await show();
    expect(asked.mock.calls.map(([, { body }]) => body.grant_type)).not.toContain('authorization_code');
    expect(location.search).toBe('?code=of-a-discount&state=open');
    expect(document.body.textContent).toBe('user_ANA of org_ACME');
  });

  it.each([
    ['WorkOS answers an error', 'error=access_denied&error_description=Not+a+member', 'Not a member'],
    ['WorkOS answers nothing', 'other=1', 'the code it gave is not good.'],
  ])('waits for the person when %s, and never signs in by itself', async (_what, answer, said) => {
    await comeBack(answer);
    leave.mockClear();
    await show();
    expect(document.body.textContent).toContain('We could not sign you in');
    expect(logged).toHaveBeenCalledWith(new Error(`WorkOS signed nobody in: ${said}`));
    expect(leave).not.toHaveBeenCalled();
    expect(location.pathname + location.search).toBe('/');
  });

  it('waits for the person when the code is not good, or is of a sign-in that did not begin here', async () => {
    await comeBack();
    workos.signedIn = undefined;
    leave.mockClear();
    await show();
    expect(document.body.textContent).toContain('We could not sign you in');

    history.replaceState(null, '', '/callback?code=of-another-browser');
    workos.signedIn = ANA;
    await show();
    expect(document.body.textContent).toContain('We could not sign you in');
    expect(leave).not.toHaveBeenCalled();
  });

  it('renews a token when a call asks for a new one, and otherwise uses the one it holds', async () => {
    const { getAccessToken } = workosSession(settings);
    await getAccessToken();
    await getAccessToken();
    expect(asked).toHaveBeenCalledOnce();
    await getAccessToken({ forceRefresh: true });
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it('has no token once the session ended, which only the person can solve', async () => {
    const { getAccessToken } = workosSession(settings);
    await getAccessToken();
    workos.signedIn = undefined;
    expect(await getAccessToken({ forceRefresh: true })).toBeNull();
    expect(await getAccessToken()).toBeNull();
  });

  it('fails the call when WorkOS does not answer, and goes on once it does', async () => {
    const { getAccessToken } = workosSession(settings);
    await getAccessToken();
    workos.failure = 503;
    await expect(getAccessToken({ forceRefresh: true })).rejects.toMatchObject({ status: 503 });
    workos.failure = undefined;
    expect(await getAccessToken({ forceRefresh: true })).toBe(tokenOf(ANA.id));
  });

  it('starts the app again when another tab signed somebody else in, or changed the organization', async () => {
    for (const other of [
      { ...ANA, id: 'user_LUIS' },
      { ...ANA, organization: 'org_OTHER' },
    ]) {
      workos.signedIn = ANA;
      reload.mockClear();
      const { getAccessToken } = workosSession(settings);
      // oxlint-disable-next-line no-await-in-loop -- one app after the other, as one person has one.
      await getAccessToken();
      workos.signedIn = other;
      // oxlint-disable-next-line no-await-in-loop -- as above.
      expect(await getAccessToken({ forceRefresh: true })).toBeNull();
      expect(reload).toHaveBeenCalled();
    }
  });

  it('signs out at WorkOS too, and comes back to the app', async () => {
    await show();
    await act(() => Promise.resolve(document.querySelector('button')?.click()));
    const { origin, pathname, searchParams } = leftFor();
    expect(origin + pathname).toBe('https://auth-api.example.test/user_management/sessions/logout');
    expect(Object.fromEntries(searchParams)).toEqual({
      session_id: 'session_of_user_ANA',
      return_to: location.origin,
    });
  });

  it('comes back to the app from a session that ended before its person left', async () => {
    const getAccessToken = await show();
    workos.signedIn = undefined;
    await getAccessToken({ forceRefresh: true });
    await act(() => Promise.resolve(document.querySelector('button')?.click()));
    expect(leave).toHaveBeenCalledExactlyOnceWith(location.origin);
  });

  it('takes what every session does, such as the local developer', async () => {
    const { getAccessToken } = workosSession({ ...settings, developmentToken: 'development-token' });
    expect(await getAccessToken()).toBe('development-token');
    expect(asked).not.toHaveBeenCalled();
  });
});
