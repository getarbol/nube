/**
 * Origin pinning: `createHttpHandler`'s `origins` answers only the exact HTTPS origins it lists, refusing any
 * other host before routes, the fallback or token checks run, and refuses at construction a list it could not
 * match exactly. The application's own `origin` is held to the same exactness when it is built.
 */
import { describe, expect, it, vi } from 'bun:test';

import { t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import { createHttpHandler } from '../../src/core/http/dispatcher';
import type { HttpOptions } from '../../src/core/http/dispatcher';
import { cors } from '../../src/cors';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://notes.example.test';
const MIRROR = 'https://notes.example.com';
const NOTES_READ = 'notes:notes:read';

/** The claims the test verifier answers for the one token it knows. */
const reader = { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: NOTES_READ };

/** A notes service whose origin is `origin`, with one read route. */
const application = (origin = ORIGIN) =>
  registerOperation(
    nube<Record<string, string>>({
      name: 'notes',
      namespace: 'notes',
      title: 'Notes',
      version: '1',
      origin,
      tokens: { audience: `${origin}/mcp` },
      errors: defineErrors({}),
    }),
    'listNotes',
    {
      scope: NOTES_READ,
      title: 'List notes',
      description: 'List the notes of the organization.',
      effect: 'read',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ organization: t.String() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes' },
    },
    async ({ principal }) => ok({ organization: principal.organizationId }),
  ).build();

/** The handler pinned to `origins`, with a verifier that counts the tokens it is asked about. */
const pinned = (
  origins: readonly string[],
  hooks: Omit<HttpOptions<Record<string, string>>, 'origins'> = {},
) => {
  const verify = vi.fn(async (token: string) => (token === 'reader-token' ? reader : null));
  const dispatch = createTestHandler(application(), { ...hooks, origins, verify });
  return { handle: dispatch, verify };
};

/** A GET of `url`, with the reader's token unless `token` is null. */
const createRequest = (url: string, token: string | null = 'reader-token') =>
  new Request(url, token === null ? {} : { headers: { authorization: `Bearer ${token}` } });

describe('origins', () => {
  it('answers a listed origin as usual', async () => {
    const { handle } = pinned([ORIGIN]);
    const response = await handle(createRequest(`${ORIGIN}/v1/notes`), {});
    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ organization: 'org_1' });
    // The pin admits the host; it never admits a caller, who still needs a token.
    const anonymous = await handle(createRequest(`${ORIGIN}/v1/notes`, null), {});
    expect(anonymous.status).toBe(401);
  });

  it('answers every origin of the list', async () => {
    const { handle } = pinned([ORIGIN, MIRROR]);
    expect((await handle(createRequest(`${ORIGIN}/v1/notes`), {})).status).toBe(200);
    expect((await handle(createRequest(`${MIRROR}/v1/notes`), {})).status).toBe(200);
  });

  it('answers NOT_FOUND to another host before any token is read', async () => {
    const { handle, verify } = pinned([ORIGIN]);
    const response = await handle(createRequest('https://evil.example.test/v1/notes'), {});
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
    expect(((await response.json()) as { code: string }).code).toBe('NOT_FOUND');
    // A refusal for the host, not for the caller: no challenge sends a client to fetch a token for it.
    expect(response.headers.get('www-authenticate')).toBeNull();
    expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f\-]{36}$/v);
    expect(verify).not.toHaveBeenCalled();
  });

  it('refuses the same host over another scheme or port', async () => {
    const { handle, verify } = pinned([ORIGIN]);
    expect((await handle(createRequest('http://notes.example.test/v1/notes'), {})).status).toBe(404);
    expect((await handle(createRequest('https://notes.example.test:8443/v1/notes'), {})).status).toBe(404);
    expect((await handle(createRequest('https://api.notes.example.test/v1/notes'), {})).status).toBe(404);
    expect(verify).not.toHaveBeenCalled();
  });

  it('runs no plain route, fallback or native document for another host', async () => {
    const route = vi.fn(async () => new Response('hook'));
    const fallback = vi.fn(async () => new Response('page'));
    const { handle } = pinned([ORIGIN], { routes: { '/hooks/laboratory': route }, fallback });
    const other = 'https://other.example.test';
    for (const path of [
      '/hooks/laboratory',
      '/pricing',
      '/health',
      '/openapi.json',
      '/.well-known/oauth-protected-resource',
    ]) {
      expect((await handle(createRequest(`${other}${path}`, null), {})).status).toBe(404);
    }
    expect(route).not.toHaveBeenCalled();
    expect(fallback).not.toHaveBeenCalled();
    // The same requests to the pinned origin reach them.
    expect((await handle(createRequest(`${ORIGIN}/hooks/laboratory`, null), {})).status).toBe(200);
    expect((await handle(createRequest(`${ORIGIN}/health`, null), {})).status).toBe(200);
    expect((await handle(createRequest(`${ORIGIN}/pricing`, null), {})).status).toBe(200);
    expect(route).toHaveBeenCalledOnce();
    expect(fallback).toHaveBeenCalledOnce();
  });

  it('answers any host without a list', async () => {
    const dispatch = createTestHandler(application(), { verify: async () => reader });
    expect((await dispatch(createRequest('https://other.example.test/v1/notes'), {})).status).toBe(200);
  });

  it('refuses at construction an origin that is not HTTPS', () => {
    expect(() => createHttpHandler(application(), { origins: ['http://notes.example.test'] })).toThrow(
      TypeError,
    );
    expect(() => createHttpHandler(application(), { origins: [ORIGIN, 'http://notes.example.com'] })).toThrow(
      TypeError,
    );
  });

  it('refuses at construction an origin that is not exact, or an empty list', () => {
    for (const origin of [
      `${ORIGIN}/`,
      `${ORIGIN}/api`,
      `${ORIGIN}?tenant=1`,
      'https://Notes.example.test',
      'https://notes.example.test:443',
      'notes.example.test',
    ]) {
      expect(() => createHttpHandler(application(), { origins: [origin] }), origin).toThrow(TypeError);
    }
    expect(() => createHttpHandler(application(), { origins: [] })).toThrow(TypeError);
  });
});

describe('application origin', () => {
  it('builds with a bare HTTPS origin', () => {
    expect(application(ORIGIN).origin).toBe(ORIGIN);
  });

  it('refuses an origin with a path, a trailing slash or a query', () => {
    for (const origin of [
      `${ORIGIN}/`,
      `${ORIGIN}/api`,
      `${ORIGIN}/api/`,
      `${ORIGIN}?v=1`,
      `${ORIGIN}#top`,
    ]) {
      expect(() => application(origin), origin).toThrow(TypeError);
    }
  });

  it('refuses an origin that is not HTTPS', () => {
    expect(() => application('http://notes.example.test')).toThrow(TypeError);
  });
});

describe('HTTP operation CORS', () => {
  const browser = 'https://app.example.test';
  const path = '/v1/notes';
  const setup = () => {
    const verify = vi.fn(async () => reader);
    const dispatch = createTestHandler(application(), {
      origins: [ORIGIN],
      cors: { origin: [browser], credentials: true, maxAge: 60 },
      verify,
    });
    return { handle: dispatch, verify };
  };
  const preflight = (origin: string, header = 'Authorization', url = ORIGIN + path, method = 'GET') =>
    new Request(url, {
      method: 'OPTIONS',
      headers: { origin, 'access-control-request-method': method, 'access-control-request-headers': header },
    });

  it('checks preflight against the route and host without invoking admission', async () => {
    const { handle, verify } = setup();
    const answer = await handle(preflight(browser), {});
    expect(answer.status).toBe(204);
    expect(answer.headers.get('access-control-allow-origin')).toBe(browser);
    expect(answer.headers.get('access-control-allow-headers')).toBe('authorization');
    expect(answer.headers.get('access-control-max-age')).toBe('60');
    expect(answer.headers.get('access-control-allow-credentials')).toBe('true');
    for (const request of [
      preflight(MIRROR),
      preflight(browser, 'X-Other'),
      preflight(browser, 'Authorization', MIRROR + path),
      preflight(browser, 'Authorization', ORIGIN + path, 'DELETE'),
    ]) {
      const denied = await handle(request, {});
      expect(denied.status).toBeGreaterThanOrEqual(400);
      expect(denied.headers.has('access-control-allow-origin')).toBe(false);
    }
    expect(verify).not.toHaveBeenCalled();
  });

  it('decorates errors as well as successful responses and keeps browser origins out of admission', async () => {
    const { handle } = setup();
    for (const from of [browser, MIRROR]) {
      for (const token of [null, 'reader-token']) {
        const request = createRequest(ORIGIN + path, token);
        request.headers.set('origin', from);
        const response = await handle(request, {});
        expect(response.status).toBe(token ? 200 : 401);
        expect(response.headers.get('access-control-allow-origin')).toBe(from === browser ? browser : null);
        expect(response.headers.get('vary')).toContain('Origin');
      }
    }
  });

  it('refuses an implicit wildcard, credentials with a wildcard, and an origin with a path', () => {
    for (const invalid of [
      { origin: '*' },
      { origin: '*', allowAnyOrigin: 'false' },
      { origin: [browser], credentials: 'false' },
      { origin: '*', allowAnyOrigin: true, credentials: true },
      { origin: [`${browser}/`] },
    ]) {
      expect(() => createHttpHandler(application(), { cors: invalid as never })).toThrow(TypeError);
    }
  });
});

describe('standalone CORS', () => {
  it('allows public access only with an explicit opt-in and omits credentials', async () => {
    const dispatch = cors({ origin: '*', allowAnyOrigin: true })(() => new Response('ok'));
    const response = await dispatch(new Request(ORIGIN, { headers: { origin: MIRROR } }));
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.has('access-control-allow-credentials')).toBe(false);
  });

  it('overrides upstream policy even when access is refused and preserves other headers', async () => {
    const dispatch = cors({ origin: [ORIGIN] })(
      async () =>
        new Response('ok', {
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true',
            Vary: 'Accept',
          },
        }),
    );
    const response = await dispatch(new Request(ORIGIN, { headers: { Origin: MIRROR } }));
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    expect(response.headers.get('access-control-allow-credentials')).toBeNull();
    expect(response.headers.get('vary')).toBe('Accept, Origin');
    expect(await response.text()).toBe('ok');
  });

  it('short-circuits an allowed preflight and passes the environment through for a real call', async () => {
    const fetch = vi.fn((_request: Request, env: { message: string }) => new Response(env.message));
    const dispatch = cors({ origin: [ORIGIN], credentials: true, maxAge: 120 })(fetch);
    const env = { message: 'ok' };
    const response = await dispatch(
      new Request(MIRROR, {
        method: 'OPTIONS',
        headers: { origin: ORIGIN, 'access-control-request-method': 'GET' },
      }),
      env,
    );
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-max-age')).toBe('120');
    expect(fetch).not.toHaveBeenCalled();
    const answer = await dispatch(new Request(MIRROR, { headers: { origin: ORIGIN } }), env);
    expect(answer.headers.get('access-control-allow-credentials')).toBe('true');
    expect(await answer.text()).toBe('ok');
  });
});
