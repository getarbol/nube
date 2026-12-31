import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'bun:test';

/**
 * The public origin a Worker names at runtime is the one each request reached, never the configured `origin`:
 * every Worker Preview has a URL of its own that no build knows. Protected-resource metadata, the challenge,
 * OpenAPI `servers`, MCP resources, the Server Card, the OAuth client document and the audience a token must
 * carry all follow the request, so a token issued for one host is refused on another.
 */
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

import { createHttpHandler, defineErrors, nube, ok, t } from '../../src';
import type { TokenPolicy } from '../../src';
import { registerOperation } from '../../src/core/application/builder';
import { publicOrigin, requestOrigin } from '../../src/core/http/origin';
import { mcp } from '../../src/mcp';

/** Production's configured origin, which no request in these tests reaches. */
const ORIGIN = 'https://notes.example.test';
/** Two Worker Previews of the same Worker, one per branch. */
const PREVIEW_A = 'https://feature-a-notes.acme.workers.dev';
const PREVIEW_B = 'https://feature-b-notes.acme.workers.dev';
const ISSUER = 'https://auth.example.test';
const NOTES_READ = 'notes:notes:read';

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
let issuer: Keys;
let jwks: { keys: object[] };

beforeAll(async () => {
  issuer = await generateKeyPair('ES256');
  jwks = { keys: [{ ...(await exportJWK(issuer.publicKey)), kid: 'key-1', alg: 'ES256', use: 'sig' }] };
});

beforeEach(() => {
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url === `${ISSUER}/.well-known/oauth-authorization-server`) {
      return Response.json({ issuer: ISSUER, jwks_uri: `${ISSUER}/oauth2/jwks` });
    }
    if (url === `${ISSUER}/oauth2/jwks`) {
      return Response.json(jwks);
    }
    return new Response(null, { status: 404 });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** A notes service as the Vite plugin builds it: no MCP audience of its own, one route on HTTP and MCP. */
const application = (tokens: Partial<TokenPolicy<Record<string, string>>> = {}, namesRequest = true) =>
  registerOperation(
    nube<Record<string, string>>({
      name: 'notes',
      namespace: 'notes',
      title: 'Notes',
      version: '1',
      origin: ORIGIN,
      ...(namesRequest ? { requestOrigin: true } : {}),
      icon: '/favicon.svg',
      tokens: { issuer: ISSUER, ...tokens },
      errors: defineErrors({}),
    }),
    'countNotes',
    {
      scope: NOTES_READ,
      title: 'Count notes',
      description: 'Count the notes of the organization.',
      effect: 'read',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ count: t.Integer() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes/count' },
      mcp: { name: 'count_notes', idempotent: true },
      openapi: true,
    },
    async () => ok({ count: 3 }),
  ).build();

const handler = (tokens: Partial<TokenPolicy<Record<string, string>>> = {}, namesRequest = true) =>
  createHttpHandler(application(tokens, namesRequest), {
    basePath: '/api',
    transports: [mcp({ scope: false })],
    oauthClient: { redirectPaths: ['/callback'] },
  });

/** An access token the issuer signs for an audience. */
const accessToken = async (aud: string | string[], scope = NOTES_READ): Promise<string> => {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    iss: ISSUER,
    sub: 'user_1',
    org_id: 'org_1',
    aud,
    client_id: 'client_app',
    scope,
  })
    .setIssuedAt(now)
    .setExpirationTime(now + 600)
    .setProtectedHeader({ alg: 'ES256', kid: 'key-1', typ: 'at+jwt' })
    .sign(issuer.privateKey);
};

/** A GET at an origin, with a bearer token when given. */
const requestTo = (origin: string, path: string, token?: string) =>
  new Request(`${origin}${path}`, token ? { headers: { authorization: `Bearer ${token}` } } : {});

/** A JSON-RPC request at an origin's MCP endpoint, `tools/list` unless named, with a bearer token when given. */
const listTools = (origin: string, token?: string, method = 'tools/list') =>
  new Request(`${origin}/mcp`, {
    method: 'POST',
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: {} }),
  });

describe('the origin a request reached', () => {
  it('is the origin it reached, and HTTPS for any host but a loopback one', () => {
    expect(requestOrigin(new URL(`${PREVIEW_A}/api/v1/notes`))).toBe(PREVIEW_A);
    expect(requestOrigin(new URL('https://pr-12.app.example.test:8443/mcp'))).toBe(
      'https://pr-12.app.example.test:8443',
    );
    expect(requestOrigin(new URL('http://localhost:5173/api'))).toBe('http://localhost:5173');
    expect(requestOrigin(new URL('http://127.0.0.1:8787/mcp'))).toBe('http://127.0.0.1:8787');
    expect(requestOrigin(new URL('http://[::1]:8787/mcp'))).toBe('http://[::1]:8787');
    expect(requestOrigin(new URL('http://notes.example.test/api'))).toBe('https://notes.example.test');
  });

  it('gives way to the configured origin when the Worker pins it', () => {
    expect(publicOrigin(new URL(`${PREVIEW_A}/api`), ORIGIN)).toBe(ORIGIN);
    expect(publicOrigin(new URL(`${PREVIEW_A}/api`), undefined)).toBe(PREVIEW_A);
  });
});

describe('two Previews of one Worker', () => {
  it('name their own resource in protected-resource metadata', async () => {
    const dispatch = handler();
    for (const origin of [PREVIEW_A, PREVIEW_B]) {
      // oxlint-disable-next-line no-await-in-loop -- one origin after the other.
      const rest = await (
        await dispatch(requestTo(origin, '/.well-known/oauth-protected-resource/api'), {})
      ).json();
      expect(rest).toMatchObject({
        resource: `${origin}/api`,
        resource_documentation: `${origin}/api/openapi.json`,
      });
      // oxlint-disable-next-line no-await-in-loop -- one origin after the other.
      const root = await (
        await dispatch(requestTo(origin, '/.well-known/oauth-protected-resource'), {})
      ).json();
      expect(root).toMatchObject({ resource: `${origin}/mcp`, authorization_servers: [ISSUER] });
    }
  });

  it('point their challenges at their own metadata', async () => {
    const dispatch = handler();
    for (const origin of [PREVIEW_A, PREVIEW_B]) {
      // oxlint-disable-next-line no-await-in-loop -- one origin after the other.
      const rest = await dispatch(requestTo(origin, '/api/v1/notes/count'), {});
      expect(rest.status).toBe(401);
      expect(rest.headers.get('www-authenticate')).toBe(
        `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/api", scope="${NOTES_READ}"`,
      );
      // oxlint-disable-next-line no-await-in-loop -- one origin after the other.
      const tools = await dispatch(listTools(origin), {});
      expect(tools.status).toBe(401);
      expect(tools.headers.get('www-authenticate')).toContain(
        `resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
      );
    }
  });

  it('serve OpenAPI with their own server', async () => {
    const dispatch = handler();
    const servers = async (origin: string, path: string) => {
      const text = await (await dispatch(requestTo(origin, path), {})).text();
      return (JSON.parse(text) as { servers: unknown }).servers;
    };
    expect(await servers(PREVIEW_A, '/api/openapi.json')).toStrictEqual([{ url: `${PREVIEW_A}/api` }]);
    expect(await servers(PREVIEW_B, '/api/openapi.json')).toStrictEqual([{ url: `${PREVIEW_B}/api` }]);
    expect(await servers(PREVIEW_B, '/api/openapi.yaml')).toStrictEqual([{ url: `${PREVIEW_B}/api` }]);
    // Once more at the first, after the second was served.
    expect(await servers(PREVIEW_A, '/api/openapi.yaml')).toStrictEqual([{ url: `${PREVIEW_A}/api` }]);
  });

  it('describe their own MCP endpoint and OAuth client, with the redirect URIs the build wrote', async () => {
    const dispatch = handler();
    const card = await (await dispatch(requestTo(PREVIEW_B, '/mcp/server-card'), {})).json();
    expect(card).toMatchObject({
      name: 'dev.workers.acme.feature-b-notes/notes',
      websiteUrl: PREVIEW_B,
      icons: [{ src: `${PREVIEW_B}/favicon.svg` }],
      remotes: [{ type: 'streamable-http', url: `${PREVIEW_B}/mcp` }],
    });
    const client = await (await dispatch(requestTo(PREVIEW_A, '/oauth/client.json'), {})).json();
    expect(client).toMatchObject({
      client_id: `${PREVIEW_A}/oauth/client.json`,
      client_uri: PREVIEW_A,
      logo_uri: `${PREVIEW_A}/favicon.svg`,
      redirect_uris: [`${PREVIEW_A}/callback`],
    });
    const other = await (await dispatch(requestTo(PREVIEW_B, '/oauth/client.json'), {})).json();
    expect(other).toMatchObject({ redirect_uris: [`${PREVIEW_B}/callback`] });
  });

  it("admit on the API a token for their own API's audience, and refuse the other Preview's", async () => {
    const dispatch = handler();
    const forA = await accessToken(`${PREVIEW_A}/api`);
    expect((await dispatch(requestTo(PREVIEW_A, '/api/v1/notes/count', forA), {})).status).toBe(200);
    expect((await dispatch(requestTo(PREVIEW_B, '/api/v1/notes/count', forA), {})).status).toBe(401);
    // Production's audience is no Preview's.
    const forProduction = await accessToken(`${ORIGIN}/api`);
    expect((await dispatch(requestTo(PREVIEW_A, '/api/v1/notes/count', forProduction), {})).status).toBe(401);
    // An audience that only starts with the Preview's origin is another resource.
    const prefixed = await accessToken(`${PREVIEW_A}/api/v1`);
    expect((await dispatch(requestTo(PREVIEW_A, '/api/v1/notes/count', prefixed), {})).status).toBe(401);
  });

  it('admit on MCP a token for their own MCP audience, and refuse the other Preview’s', async () => {
    const dispatch = handler();
    const forA = await accessToken(`${PREVIEW_A}/mcp`);
    const atA = await dispatch(listTools(PREVIEW_A, forA), {});
    expect(atA.status).toBe(200);
    expect(await atA.text()).toContain('count_notes');
    const resources = await (await dispatch(listTools(PREVIEW_A, forA, 'resources/list'), {})).text();
    expect(resources).toContain(`"uri":"${PREVIEW_A}/api/openapi.json"`);
    expect(resources).not.toContain(ORIGIN);
    expect((await dispatch(listTools(PREVIEW_B, forA), {})).status).toBe(401);
    // The API's audience is not MCP's, at the same origin.
    expect((await dispatch(listTools(PREVIEW_A, await accessToken(`${PREVIEW_A}/api`)), {})).status).toBe(
      401,
    );
  });

  it('keep an MCP audience the policy pins, whatever host the request reached', async () => {
    const pinned = `${ORIGIN}/mcp`;
    const dispatch = handler({ audience: pinned });
    const root = await (
      await dispatch(requestTo(PREVIEW_A, '/.well-known/oauth-protected-resource'), {})
    ).json();
    expect(root).toMatchObject({ resource: pinned });
    expect((await dispatch(listTools(PREVIEW_A, await accessToken(pinned)), {})).status).toBe(200);
    expect((await dispatch(listTools(PREVIEW_A, await accessToken(`${PREVIEW_A}/mcp`)), {})).status).toBe(
      401,
    );
  });
});

describe('a deployed Worker that a Service Binding calls', () => {
  // A Service Binding routes by the binding, not the host: the caller writes whatever host it likes in the URL.
  it('names its configured origin whatever host the caller writes', async () => {
    const dispatch = handler({}, false);
    const metadata = await (
      await dispatch(requestTo(PREVIEW_A, '/.well-known/oauth-protected-resource/api'), {})
    ).json();
    expect(metadata).toMatchObject({ resource: `${ORIGIN}/api` });
    const denied = await dispatch(requestTo(PREVIEW_A, '/api/v1/notes/count'), {});
    expect(denied.headers.get('www-authenticate')).toContain(
      `resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api"`,
    );
    const document = (await (await dispatch(requestTo(PREVIEW_A, '/api/openapi.json'), {})).json()) as Record<
      string,
      unknown
    >;
    expect(document.servers).toStrictEqual([{ url: `${ORIGIN}/api` }]);
  });

  it("refuses a Preview's token sent with the Preview's host, and admits its own", async () => {
    const dispatch = handler({}, false);
    const previewToken = await accessToken(`${PREVIEW_A}/api`);
    expect((await dispatch(requestTo(PREVIEW_A, '/api/v1/notes/count', previewToken), {})).status).toBe(401);
    const ownToken = await accessToken(`${ORIGIN}/api`);
    expect((await dispatch(requestTo(PREVIEW_A, '/api/v1/notes/count', ownToken), {})).status).toBe(200);
    expect((await dispatch(listTools(PREVIEW_A, await accessToken(`${PREVIEW_A}/mcp`)), {})).status).toBe(
      401,
    );
    expect((await dispatch(listTools(PREVIEW_A, await accessToken(`${ORIGIN}/mcp`)), {})).status).toBe(200);
  });
});

describe("a Service Binding call that forwards the caller's token", () => {
  const CALLER_API = 'https://payer.example.test/api';
  /** The called Worker, deployed at ORIGIN, that lists the calling Worker's API among its audiences. */
  const called = () =>
    createHttpHandler(application({}, false), {
      basePath: '/api',
      audiences: [CALLER_API],
    });

  it('validates the receiving audience and scope independently on a multi-audience token', async () => {
    const target = handler({}, false);
    const audiences = [CALLER_API, `${ORIGIN}/api`];
    const path = '/api/v1/notes/count';
    const granted = await accessToken(audiences);
    expect((await target(requestTo(ORIGIN, path, granted), {})).status).toBe(200);
    const missing = await accessToken(audiences, 'payer:affiliations:read');
    expect((await target(requestTo(ORIGIN, path, missing), {})).status).toBe(403);
    const wrong = await accessToken([CALLER_API, `${ORIGIN}/mcp`]);
    expect((await target(requestTo(ORIGIN, path, wrong), {})).status).toBe(401);
  });

  it("admits a token for the caller's API that the called Worker lists, whatever host the URL names", async () => {
    const token = await accessToken(CALLER_API);
    for (const host of [ORIGIN, 'https://payer.example.test', PREVIEW_A]) {
      expect((await called()(requestTo(host, '/api/v1/notes/count', token), {})).status).toBe(200);
    }
  });

  it("refuses a token for the caller's API that it does not list, and a Preview's", async () => {
    const dispatch = handler({}, false);
    expect(
      (await dispatch(requestTo(ORIGIN, '/api/v1/notes/count', await accessToken(CALLER_API)), {})).status,
    ).toBe(401);
    const preview = await accessToken('https://feature-a-payer.acme.workers.dev/api');
    expect((await called()(requestTo(ORIGIN, '/api/v1/notes/count', preview), {})).status).toBe(401);
  });
});

describe('a development server', () => {
  it('names its loopback origin over plain HTTP', async () => {
    const dispatch = handler();
    const local = 'http://localhost:5173';
    const metadata = await (
      await dispatch(requestTo(local, '/.well-known/oauth-protected-resource/api'), {})
    ).json();
    expect(metadata).toMatchObject({ resource: `${local}/api` });
    const document = (await (await dispatch(requestTo(local, '/api/openapi.json'), {})).json()) as Record<
      string,
      unknown
    >;
    expect(document.servers).toStrictEqual([{ url: `${local}/api` }]);
    expect(
      (await dispatch(requestTo(local, '/api/v1/notes/count', await accessToken(`${local}/api`)), {})).status,
    ).toBe(200);
  });
});

it('refuses a pinned MCP audience that is no HTTPS URL', () => {
  expect(() => application({ audience: 'http://notes.example.test/mcp' })).toThrow(TypeError);
  expect(() => application({ audience: '' })).toThrow('tokens.audience, when stated');
});
