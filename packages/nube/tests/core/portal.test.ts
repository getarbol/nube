/** A session with a website: its cookies, its redirects, what it may reach and how much of it it reads. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import { UpstreamError } from '../../src/fetch';
import { portalSession } from '../../src/portal';
import type { PortalOptions } from '../../src/portal';

const ACME = 'https://portal.acme.example';
type Site = Record<string, (init: RequestInit, url: URL) => Response | Promise<Response>>;

interface PageAnswer {
  status?: number;
  cookies?: string[];
  location?: string;
  type?: string;
}

/** The website, by the address of each page, and what it was asked. */
let site: Site;
let asked: { address: string; method: string | undefined; headers: Headers; body: string }[];

const answer = async (address: string, init: RequestInit): Promise<Response> => {
  const url = new URL(address);
  const headers = new Headers(init.headers);
  asked.push({ address, method: init.method, headers, body: await new Response(init.body).text() });
  expect(init.redirect).toBe('manual');
  return (
    (await site[`${url.origin}${url.pathname}`]?.(init, url)) ?? new Response('not here', { status: 404 })
  );
};
/** A page that may also set cookies or send the browser elsewhere. */
const page = (
  body: BodyInit | null,
  { status = 200, cookies = [], location, type = 'text/html' }: PageAnswer = {},
) => {
  const headers = new Headers({ 'content-type': type, ...(location ? { location } : {}) });
  for (const cookie of cookies) {
    headers.append('set-cookie', cookie);
  }
  return new Response(body, { status, headers });
};
const session = (options: Partial<PortalOptions> = {}) => portalSession({ origin: ACME, ...options });
/** What a visit was refused with. */
const refusal = async (visit: Promise<unknown>): Promise<UpstreamError> => {
  try {
    await visit;
  } catch (error) {
    if (error instanceof UpstreamError) {
      return error;
    }
    throw error;
  }
  throw new Error('It was answered.');
};
/** What each request sent as cookies. */
const sentCookies = () => asked.map(({ headers }) => headers.get('cookie'));

beforeEach(() => {
  asked = [];
  site = {
    [`${ACME}/login`]: ({ method }) =>
      method === 'POST'
        ? page('moved', {
            status: 302,
            location: '/home?tab=1',
            cookies: ['session=opened; Path=/; Secure; HttpOnly'],
          })
        : page('<form>', {
            cookies: ['form=1; Path=/login', 'session=new; Path=/', 'other=1; Domain=evil.example'],
          }),
    [`${ACME}/home`]: () => page('hello', { cookies: ['session=gone; Max-Age=0; Path=/'] }),
  };
  vi.stubGlobal('fetch', answer);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a visit', () => {
  it('signs in as a browser does, with the cookies each address is owed', async () => {
    const { visit } = session({ headers: { 'user-agent': 'Reader', accept: 'text/html' } });
    const form = await visit('/login');
    expect(form).toMatchObject({ status: 200, text: '<form>', redirect: undefined });
    const body = new URLSearchParams({ user: 'ana', password: 'one&two' });
    const opened = await visit('/login', { body, headers: { accept: '*/*', referer: `${ACME}/login` } });
    expect(opened).toMatchObject({ status: 302, text: '', bytes: new Uint8Array(0) });
    expect(opened.redirect?.href).toBe(`${ACME}/home?tab=1`);
    expect(await visit('/home')).toMatchObject({ text: 'hello' });
    await visit('/home');
    expect(asked.map(({ method, address }) => `${method} ${address}`)).toEqual([
      `GET ${ACME}/login`,
      `POST ${ACME}/login`,
      `GET ${ACME}/home`,
      `GET ${ACME}/home`,
    ]);
    // The more specific path goes first, another site's cookie is not kept, and one that expired is gone.
    expect(sentCookies()).toEqual([null, 'form=1; session=new', 'session=opened', null]);
    expect(asked[1]).toMatchObject({ body: 'user=ana&password=one%26two' });
    expect(Object.fromEntries(asked[1]?.headers ?? [])).toMatchObject({
      accept: '*/*',
      'user-agent': 'Reader',
    });
  });

  it('follows as many redirects as it says, each with a GET and the headers of the session alone', async () => {
    site[`${ACME}/home`] = () => page(null, { status: 303, location: 'https://portal.acme.example/start' });
    site[`${ACME}/start`] = () => page('started');
    const { visit } = session({ headers: { 'user-agent': 'Reader' } });
    const body = new URLSearchParams({ user: 'ana' });
    const landed = await visit('/login', { body, headers: { 'x-form': '1' }, follow: 5 });
    expect(landed).toMatchObject({ status: 200, text: 'started' });
    expect(landed.url.href).toBe(`${ACME}/start`);
    expect(asked.map(({ method }) => method)).toEqual(['POST', 'GET', 'GET']);
    expect(asked[1]).toMatchObject({ body: '' });
    expect(Object.fromEntries(asked[1]?.headers ?? [])).toEqual({
      'user-agent': 'Reader',
      cookie: 'session=opened',
    });
    const stopped = await visit('/login', { body, follow: 1 });
    expect(stopped.redirect?.href).toBe(`${ACME}/start`);
  });

  it('never sends a form twice, and says it may have been taken', async () => {
    site[`${ACME}/login`] = () => page(null, { status: 307, location: '/again' });
    const body = new URLSearchParams({ password: 'secret' });
    expect(await refusal(session().visit('/login', { body, follow: 3 }))).toMatchObject({ fault: 'refused' });
    expect(asked).toHaveLength(1);
    site[`${ACME}/login`] = () => Promise.reject(new Error('reset'));
    expect(await refusal(session().visit('/login', { body }))).toMatchObject({
      fault: 'unreachable',
      isOutcomeUnknown: true,
      code: 'OUTCOME_UNKNOWN',
    });
    expect(asked).toHaveLength(2);
    site[`${ACME}/moved`] = () => page(null, { status: 308, location: '/start' });
    site[`${ACME}/start`] = () => page('started');
    expect(await session().visit('/moved', { follow: 1 })).toMatchObject({ text: 'started' });
  });
});

describe('what it reaches', () => {
  it.each([
    'https://evil.example/',
    '//evil.example/login',
    'http://portal.acme.example/',
    'https://a:b@portal.acme.example/',
  ])('sends nothing to %s, however it is told to go there', async (address) => {
    expect(await refusal(session().visit(address))).toMatchObject({
      fault: 'refused',
      isOutcomeUnknown: false,
    });
    expect(asked).toEqual([]);
    site[`${ACME}/leaves`] = () => page(null, { status: 302, location: address });
    expect(await refusal(session().visit('/leaves', { follow: 2 }))).toMatchObject({ fault: 'refused' });
    expect(asked).toHaveLength(1);
  });

  it('answers a redirect to no address as the page it is', async () => {
    expect(await refusal(session().visit('https://'))).toMatchObject({ fault: 'refused' });
    site[`${ACME}/lost`] = () => page(null, { status: 302, location: 'https://' });
    expect(await session().visit('/lost', { follow: 2 })).toMatchObject({ status: 302, redirect: undefined });
  });

  it('goes where the project admits, which may say why it does not', async () => {
    site['https://files.acme.example/a.pdf'] = () => page(new Uint8Array([37, 80, 68, 70]));
    const { visit } = session({
      admits({ hostname, pathname }) {
        if (pathname === '/expired') {
          throw new Error('The session ended.');
        }
        return hostname.endsWith('.acme.example');
      },
    });
    const { bytes } = await visit('https://files.acme.example/a.pdf');
    expect([...bytes]).toEqual([37, 80, 68, 70]);
    await expect(visit('/expired')).rejects.toThrow('The session ended.');
    expect(asked).toHaveLength(1);
  });

  it('sends its requests through what the project gives it', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const { visit } = session({ fetch: answer });
    expect(await visit('/home')).toMatchObject({ text: 'hello' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('what it reads', () => {
  it('answers any status, and the text in the charset the page names', async () => {
    expect(await session().visit('/nowhere')).toMatchObject({ status: 404, text: 'not here' });
    const latin = new Uint8Array([0x4d, 0xe9, 0x64, 0x69, 0x63, 0x6f]);
    site[`${ACME}/latin`] = (_, url) =>
      page(latin, { type: `text/html; charset=${url.searchParams.get('as')}` });
    expect(await session().visit('/latin?as=ISO-8859-1')).toMatchObject({ text: 'Médico' });
    expect(await session().visit('/latin?as=nonsense')).toMatchObject({ text: 'M\uFFFDdico' });
  });

  it('stops at the size and the time each of them allows', async () => {
    const { visit } = session({ maxBytes: 4 });
    expect(await refusal(visit('/home'))).toMatchObject({
      fault: 'unreadable',
      reason: 'too_large',
      status: 200,
    });
    expect(await visit('/home', { maxBytes: 5 })).toMatchObject({ text: 'hello' });
    site[`${ACME}/slow`] = async ({ signal }) => {
      await vi.waitFor(() => expect(signal?.aborted).toBe(true));
      throw new Error('stopped');
    };
    expect(await refusal(visit('/slow', { timeoutMs: 5 }))).toMatchObject({ code: 'UPSTREAM_TIMEOUT' });
    const ended = session({ signal: AbortSignal.timeout(5) });
    expect(await refusal(ended.visit('/slow'))).toMatchObject({ fault: 'timeout' });
    expect(await refusal(ended.visit('/home'))).toMatchObject({ fault: 'timeout' });
  });

  it('keeps what the connection failed with, and says which address it may not reach', async () => {
    const lost = new TypeError('connection lost');
    site[`${ACME}/lost`] = () => {
      throw lost;
    };
    const failure = await refusal(session().visit('/lost'));
    expect(failure).toMatchObject({ fault: 'unreachable' });
    expect(failure.cause).toBe(lost);
    expect(await refusal(session().visit('https://other.example.test/'))).toMatchObject({
      fault: 'refused',
      reason: 'not_admitted',
    });
  });

  it('goes on in a later session with the cookies the first one left', async () => {
    const first = session();
    await first.visit('/login', { body: new URLSearchParams() });
    const text = JSON.stringify(first.cookies());
    const kept = JSON.parse(text);
    asked = [];
    await session({ cookies: kept }).visit('/home');
    expect(sentCookies()).toEqual(['session=opened']);
    // One that never visited has what it was given, and two first visits at once share one session.
    expect(session({ cookies: kept }).cookies()).toEqual(kept);
    expect(session().cookies()).toBeUndefined();
    const shared = session();
    await Promise.all([shared.visit('/login', { body: new URLSearchParams() }), shared.visit('/home')]);
    asked = [];
    await shared.visit('/home');
    expect(sentCookies()).toEqual(['session=opened']);
  });
});
