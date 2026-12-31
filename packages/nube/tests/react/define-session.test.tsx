// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

/** Whom a web app is shown to, whose token its calls carry, and what a page kept for Back shows again. */
import { act, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { unheard } from '../../src/core/internal/wait';
import { defineSession } from '../../src/react';
import type { DefinedSession, SessionProvider, SessionToken } from '../../src/react';
import { stubTabs } from './tabs';

const ANA: SessionToken = { token: 'token-of-ana', userId: 'user_ana', organizationId: 'org_acme' };
const LUIS: SessionToken = { token: 'token-of-luis', userId: 'user_luis', organizationId: 'org_acme' };
const PAGE = '/notes?status=open#last';

/** A provider where `held` is signed in, or nobody. The browser comes back from it to `page`, or from nowhere. */
const fakeProvider = (held: SessionToken | null, page?: string) => ({
  start: vi.fn<() => Promise<string | undefined>>().mockResolvedValue(page),
  getToken: vi.fn<() => Promise<SessionToken | null>>().mockResolvedValue(held),
  signIn: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  signOut: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
});

/** Runs `step` and what it leaves pending: React reads the session from a promise. */
const settle = (step: () => unknown) => act(() => Promise.resolve(step()));

const root = { unmount: () => {} };
/** Renders `page` inside `Authenticated`, as the starter's `main.tsx` does. */
const show = async ({ Authenticated }: DefinedSession, page: ReactNode = 'The notes') => {
  const place = document.createElement('div');
  document.body.replaceChildren(place);
  const rendered = createRoot(place);
  root.unmount = () => rendered.unmount();
  await settle(() =>
    rendered.render(
      <StrictMode>
        <Authenticated>{page}</Authenticated>
      </StrictMode>,
    ),
  );
};
/** What a person reads: nothing while the page is hidden. */
const readPage = () => (document.documentElement.style.display === 'none' ? null : document.body.textContent);
/** Where the browser is. */
const address = () => location.pathname + location.search + location.hash;

const reload = vi.fn<() => void>();
const logged = vi.spyOn(console, 'error');
const listen = vi.spyOn(globalThis, 'addEventListener');
/** The other tabs of the app. */
let tabs: ReturnType<typeof stubTabs>;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  tabs = stubTabs();
  vi.spyOn(location, 'reload').mockImplementation(reload);
  logged.mockImplementation(() => {});
  history.replaceState(null, '', PAGE);
});
afterEach(async () => {
  await settle(root.unmount);
  // A session listens for as long as its page lives, which here is one test.
  for (const [type, listener, options] of listen.mock.calls) {
    globalThis.removeEventListener(type, listener, options);
  }
  document.documentElement.style.display = '';
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('whom the app is shown to', () => {
  it('shows it to the person who is signed in, and asks the provider once', async () => {
    const provider = fakeProvider(ANA);
    const connect = vi.fn(() => provider);
    const session = defineSession({ provider: connect });
    expect(connect).not.toHaveBeenCalled();
    const Page = () => {
      const { userId, organizationId } = session.useSession();
      return `${userId} of ${organizationId}`;
    };
    await show(session, <Page />);
    expect(readPage()).toBe('user_ana of org_acme');
    expect(connect).toHaveBeenCalledOnce();
    expect(provider.start).toHaveBeenCalledOnce();
    expect(provider.signIn).not.toHaveBeenCalled();
  });

  it('can be defined where there is no window, as a test of one page may import it', () => {
    vi.stubGlobal('window', undefined);
    const connect = vi.fn(() => fakeProvider(ANA));
    expect(() => defineSession({ provider: connect })).not.toThrow();
    expect(connect).not.toHaveBeenCalled();
  });

  it('leaves to sign in whoever is not, and says the page to come back to', async () => {
    const provider = fakeProvider(null);
    await show(defineSession({ provider: () => provider }));
    expect(readPage()).toBe('');
    expect(provider.signIn).toHaveBeenCalledExactlyOnceWith(PAGE);
  });

  it('is at the page the sign-in began at before the app reads the address', async () => {
    history.replaceState(null, '', '/callback?code=good-once');
    const Page = () => address();
    await show(defineSession({ provider: () => fakeProvider(ANA, PAGE) }), <Page />);
    expect(readPage()).toBe(PAGE);
  });

  it.each([
    'https://elsewhere.example/notes',
    '//elsewhere.example/notes',
    String.raw`/\elsewhere.example/notes`,
    '/..//elsewhere.example/notes',
    'notes',
  ])('comes back to its own first page when the provider names no page of it: %s', async (page) => {
    history.replaceState(null, '', '/callback?code=good-once');
    await show(defineSession({ provider: () => fakeProvider(ANA, page) }));
    expect(location.href).toBe(`${location.origin}/`);
    expect(readPage()).toBe('The notes');
  });

  it('shows that a sign-in failed, and tries again when the person asks', async () => {
    history.replaceState(null, '', '/callback?error=access_denied');
    const provider = fakeProvider(null);
    provider.start.mockRejectedValue(new Error('access_denied'));
    await show(defineSession({ provider: () => provider }));
    expect(readPage()).toMatch(/^We could not sign you in.*Try again$/v);
    // The provider's answer is good once, so neither a reload nor the button sends it again.
    expect(address()).toBe('/');
    expect(provider.signIn).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledWith(new Error('access_denied'));

    await settle(() => document.querySelector('button')?.click());
    expect(provider.signIn).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('shows that a provider could not be made, and makes it again when the person asks', async () => {
    const connect = () => {
      throw new Error('This page has no secure origin.');
    };
    await show(defineSession({ provider: connect }));
    expect(readPage()).toContain('We could not sign you in');
    expect(logged).toHaveBeenCalledWith(new Error('This page has no secure origin.'));

    await settle(() => document.querySelector('button')?.click());
    expect(reload).toHaveBeenCalledOnce();
  });

  it('never goes round: a sign-in that ends without a token is a failure', async () => {
    const provider = fakeProvider(null, PAGE);
    await show(defineSession({ provider: () => provider }));
    expect(readPage()).toContain('We could not sign you in');
    expect(provider.signIn).not.toHaveBeenCalled();
  });

  it('takes a provider that does not answer for a failure, not for nobody', async () => {
    const provider = fakeProvider(null);
    provider.getToken.mockRejectedValue(new Error('The provider is down.'));
    const session = defineSession({ provider: () => provider });
    await show(session);
    expect(readPage()).toContain('We could not sign you in');
    expect(provider.signIn).not.toHaveBeenCalled();
    expect(await session.getAccessToken()).toBeNull();
  });

  it("shows the project's own pages while it waits and when a sign-in failed", async () => {
    const provider = fakeProvider(null);
    const loading = () => 'One moment';
    const failed = ({ signIn }: { signIn: () => Promise<void> }) => (
      <button type="button" onClick={signIn}>
        Sign in
      </button>
    );
    await show(defineSession({ provider: () => provider, loading, failed }));
    expect(readPage()).toBe('One moment');

    await settle(root.unmount);
    provider.getToken.mockRejectedValue(new Error('The provider is down.'));
    await show(defineSession({ provider: () => provider, loading, failed }));
    expect(readPage()).toBe('Sign in');
  });

  it('says that a project without a provider has nobody to show it to', async () => {
    const session = defineSession({ developmentToken: false });
    await show(session);
    expect(readPage()).toBe('Nobody can sign in yet: app/auth.tsx has no identity provider.');
    expect(await session.getAccessToken()).toBeNull();
  });

  it('is the local developer with the development token, and no provider is made', async () => {
    const provider = vi.fn(() => fakeProvider(null));
    const session = defineSession({ provider, developmentToken: 'development-token' });
    const Page = () => {
      const { userId, organizationId } = session.useSession();
      return `${userId} of ${organizationId}`;
    };
    await show(session, <Page />);
    expect(readPage()).toBe('local-developer of local-development');
    expect(await session.getAccessToken()).toBe('development-token');
    expect(provider).not.toHaveBeenCalled();
  });

  it('answers who is signed in only inside Authenticated', () => {
    const { useSession } = defineSession({ provider: () => fakeProvider(ANA) });
    const Page = () => useSession().userId;
    const outside = createRoot(document.createElement('div'), { onUncaughtError: () => {} });
    expect(() => act(() => outside.render(<Page />))).toThrow(
      'useSession is for what is inside Authenticated.',
    );
  });
});

describe('the token of a call', () => {
  it('is the one of the person the app started for, new when the API refused the last', async () => {
    const provider = fakeProvider(ANA);
    const { getAccessToken } = defineSession({ provider: () => provider });
    // A preload may call before anything is rendered.
    expect(await getAccessToken()).toBe('token-of-ana');
    expect(await getAccessToken({ forceRefresh: true })).toBe('token-of-ana');
    expect(provider.getToken.mock.calls).toEqual<unknown>([
      [{ forceRefresh: false }],
      [{ forceRefresh: false }],
      [{ forceRefresh: true }],
    ]);
    expect(provider.start).toHaveBeenCalledOnce();
  });

  it('is null for nobody, and the call neither signs in nor reloads', async () => {
    const provider = fakeProvider(ANA);
    const session = defineSession({ provider: () => provider });
    await show(session);
    provider.getToken.mockResolvedValue(null);
    expect(await session.getAccessToken()).toBeNull();
    expect(provider.signIn).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
    expect(readPage()).toBe('The notes');
  });

  it('is not null when the provider does not answer: the call fails', async () => {
    const provider = fakeProvider(ANA);
    const { getAccessToken } = defineSession({ provider: () => provider });
    await getAccessToken();
    provider.getToken.mockRejectedValue(new Error('The provider is down.'));
    await expect(getAccessToken()).rejects.toThrow('The provider is down.');
  });

  it.each([
    ['another person', LUIS],
    ['another organization', { ...ANA, organizationId: 'org_other' }],
    ['no organization', { ...ANA, organizationId: null }],
  ])('is never the one of %s: the app starts again for them', async (_who, held) => {
    const provider = fakeProvider(ANA);
    const { getAccessToken } = defineSession({ provider: () => provider });
    await getAccessToken();
    provider.getToken.mockResolvedValue(held);
    expect(await getAccessToken()).toBeNull();
    expect(reload).toHaveBeenCalled();
  });
});

describe('a page the browser keeps for Back', () => {
  /** The browser leaves the page, and says whether it may keep it. */
  const leave = (persisted: boolean) =>
    settle(() => globalThis.dispatchEvent(Object.assign(new Event('pagehide'), { persisted })));
  const comeBack = () =>
    settle(() => globalThis.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })));
  const unload = () => globalThis.dispatchEvent(new Event('beforeunload', { cancelable: true }));
  const ask = vi.fn<(event: Event) => void>();
  /**
   * The session of an app that asks before it is left as a router does: for the capture phase, since its
   * module made it.
   */
  const defineAsking = (provider: SessionProvider) => {
    const session = defineSession({ provider: () => provider });
    globalThis.addEventListener('beforeunload', ask, { capture: true });
    return session;
  };

  it('is as they left it for the same person', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }), <input defaultValue="Half a letter" />);
    const letter = document.querySelector('input');
    letter?.focus();
    globalThis.scrollTo(0, 400);

    await leave(true);
    expect(readPage()).toBeNull();
    // What a browser does to a hidden page.
    letter?.blur();
    globalThis.scrollTo(0, 0);

    await comeBack();
    expect(provider.getToken).toHaveBeenLastCalledWith({ forceRefresh: true });
    expect(readPage()).toBe('');
    expect(document.activeElement).toBe(letter);
    expect(globalThis.scrollY).toBe(400);
    expect(reload).not.toHaveBeenCalled();
  });

  it.each([
    ['nobody is signed in any more', () => Promise.resolve(null)],
    ['another person is', () => Promise.resolve(LUIS)],
    ['the provider does not answer', () => Promise.reject(new Error('The provider is down.'))],
  ])('starts again, hidden until then, when %s', async (_when, answer) => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    provider.getToken.mockImplementation(answer);
    await leave(true);
    await comeBack();
    expect(readPage()).toBeNull();
    expect(reload).toHaveBeenCalled();
  });

  it('waits five seconds for the provider, and starts again', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    const patience = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(patience.signal);
    provider.getToken.mockReturnValue(Promise.race([]));
    await leave(true);
    await comeBack();
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(reload).not.toHaveBeenCalled();
    await settle(() => patience.abort());
    expect(reload).toHaveBeenCalledOnce();
    timeout.mockRestore();
  });

  it('starts again at once without a network', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    provider.getToken.mockClear();
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await leave(true);
    await comeBack();
    expect(provider.getToken).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledOnce();
    online.mockRestore();
  });

  it('is not hidden when the browser does not keep it', async () => {
    await show(defineSession({ provider: () => fakeProvider(ANA) }));
    await leave(false);
    expect(readPage()).toBe('The notes');
  });

  it('asks nobody about their work while it is hidden, and asks again once it is shown', async () => {
    const provider = fakeProvider(ANA);
    await show(defineAsking(provider));
    await leave(true);
    unload();
    expect(ask).not.toHaveBeenCalled();
    await comeBack();
    unload();
    expect(ask).toHaveBeenCalledOnce();
  });

  describe('after a sign-out', () => {
    const signedOut = async (signOut: () => Promise<void>) => {
      const provider = fakeProvider(ANA);
      provider.signOut.mockImplementation(signOut);
      const session = defineAsking(provider);
      const Page = () => {
        const { signOut: leaveForGood } = session.useSession();
        return (
          <button type="button" onClick={() => unheard(leaveForGood())}>
            Sign out
          </button>
        );
      };
      await show(session, <Page />);
      await settle(() => document.querySelector('button')?.click());
      expect(provider.signOut).toHaveBeenCalledOnce();
    };

    it('is blank before the browser leaves, so Back paints nothing of it', async () => {
      await signedOut(() => Promise.resolve());
      expect(readPage()).toBe('Sign out');
      unload();
      expect(readPage()).toBeNull();
    });

    it('stays as it is while the app asks whether to leave', async () => {
      ask.mockImplementationOnce((event) => event.preventDefault());
      await signedOut(() => Promise.resolve());
      unload();
      expect(readPage()).toBe('Sign out');
    });

    it('stays as it is when the sign-out failed', async () => {
      await signedOut(() => Promise.reject(new Error('The provider is down.')));
      unload();
      expect(readPage()).toBe('Sign out');
    });

    it('tells the other tabs, and only once the browser does leave', async () => {
      await signedOut(() => Promise.resolve());
      expect(tabs.said).toEqual([THEIRS]);
      unload();
      expect(tabs.said).toEqual([THEIRS, SIGNED_OUT]);
    });
  });
});

/** What a tab says when it starts for each, and when its person leaves. */
const THEIRS = JSON.stringify([ANA.userId, ANA.organizationId]);
const OF_LUIS = JSON.stringify([LUIS.userId, LUIS.organizationId]);
const SIGNED_OUT = 'signed out';
const NOBODY_HERE = 'nobody';

describe('another tab of the app', () => {
  const look = () => settle(() => document.dispatchEvent(new Event('visibilitychange')));
  const say = (news: string) => settle(() => tabs.say(news));

  it('hides this one when it signs out, and this one starts again once the session has ended', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    await say(SIGNED_OUT);
    expect(readPage()).toBeNull();
    expect(reload).not.toHaveBeenCalled();

    provider.getToken.mockResolvedValue(null);
    await say(NOBODY_HERE);
    expect(reload).toHaveBeenCalledOnce();
    expect(readPage()).toBeNull();
  });

  it('may not have signed out in the end: this one shows itself when somebody looks at it', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    await say(SIGNED_OUT);
    await look();
    expect(readPage()).toBe('The notes');
    expect(provider.getToken).toHaveBeenLastCalledWith({ forceRefresh: true });
    expect(reload).not.toHaveBeenCalled();
  });

  it('starts this one again when it signs somebody else in', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    provider.getToken.mockResolvedValue(LUIS);
    await say(OF_LUIS);
    expect(reload).toHaveBeenCalled();
    expect(readPage()).toBeNull();
  });

  it('never makes two tabs take turns, with a provider that keeps a session in each', async () => {
    await show(defineSession({ provider: () => fakeProvider(ANA) }));
    await say(OF_LUIS);
    expect(readPage()).toBe('The notes');
    expect(reload).not.toHaveBeenCalled();
  });

  it('leaves this one alone when it starts for the same person, or for nobody', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    await say(THEIRS);
    await say(NOBODY_HERE);
    await look();
    expect(readPage()).toBe('The notes');
    expect(provider.getToken).toHaveBeenCalledOnce();
  });

  it('is not heard while the browser keeps this one for Back, and is again after', async () => {
    const provider = fakeProvider(ANA);
    await show(defineSession({ provider: () => provider }));
    const goes = (type: string) =>
      settle(() => globalThis.dispatchEvent(Object.assign(new Event(type), { persisted: true })));
    await goes('pagehide');
    await say(OF_LUIS);
    expect(provider.getToken).toHaveBeenCalledOnce();

    await goes('pageshow');
    expect(readPage()).toBe('The notes');
    await say(SIGNED_OUT);
    expect(readPage()).toBeNull();
  });

  it('hears that this one started for nobody', async () => {
    await show(defineSession({ provider: () => fakeProvider(null) }));
    expect(tabs.said).toEqual([NOBODY_HERE]);
  });
});
