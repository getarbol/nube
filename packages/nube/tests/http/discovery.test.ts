/**
 * The standard documents a client reads to find out how to reach a service: the web app's OAuth Client ID
 * Metadata Document and the MCP Server Card. Each is public, cacheable, built from configuration and the
 * origin the request reached, and can be turned off.
 */
import { describe, expect, it, vi } from 'bun:test';

import { ok, t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { createHttpHandler } from '../../src/core/http/dispatcher';
import type { HttpOptions } from '../../src/core/http/dispatcher';
import { mcp } from '../../src/mcp';

const ORIGIN = 'https://notes.example.test';
const ISSUER = 'https://issuer.example.test';
const NOTES_READ = 'notes:notes:read';
const AUDIT = 'notes:audit:read';

const application = (icon?: string, requestOrigin = false) => {
  const Empty = t.Object({}, { additionalProperties: false });
  const Count = t.Object({ count: t.Integer() }, { additionalProperties: false });
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    description: 'The notes of an organization, for people and agents.',
    version: '7.1.0',
    origin: ORIGIN,
    ...(requestOrigin ? { requestOrigin: true } : {}),
    ...(icon ? { icon } : {}),
    tokens: { audience: `${ORIGIN}/mcp`, issuer: ISSUER },
    errors: defineErrors({}),
  });
  const withCountNotes = registerOperation(
    base,
    'countNotes',
    {
      scope: NOTES_READ,
      title: 'Count notes',
      description: 'Count the notes of the organization.',
      effect: 'read',
      input: Empty,
      output: Count,
      http: { method: 'GET', path: '/v1/notes/count' },
      mcp: { name: 'count_notes', idempotent: true },
    },
    async () => ok({ count: 3 }),
  );
  const withAuditNotes = registerOperation(
    withCountNotes,
    'auditNotes',
    {
      scope: AUDIT,
      title: 'Audit notes',
      description: 'Audit the notes.',
      effect: 'read',
      input: Empty,
      output: Count,
      http: { method: 'GET', path: '/v1/notes/audit' },
    },
    async () => ok({ count: 0 }),
  );
  return withAuditNotes.build();
};

const handler = (options: HttpOptions<Record<string, string>> = {}, icon?: string) =>
  createHttpHandler(application(icon), { basePath: '/api', transports: [mcp({ scope: false })], ...options });

const requestTo = (path: string, headers: HeadersInit = {}) => new Request(`${ORIGIN}${path}`, { headers });

describe('the MCP Server Card', () => {
  it('is served below the MCP endpoint with its identity and its one remote, and lists no tools', async () => {
    const response = await handler()(requestTo('/mcp/server-card'), {});
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/mcp-server-card+json');
    const card = (await response.json()) as Record<string, unknown>;
    expect(card).toEqual({
      $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
      name: 'test.example.notes/notes',
      version: '7.1.0',
      title: 'Notes',
      description: 'The notes of an organization, for people and agents.',
      websiteUrl: ORIGIN,
      remotes: [{ type: 'streamable-http', url: `${ORIGIN}/mcp` }],
    });
  });

  it('is cacheable, readable from any origin, and answers 304 to a current copy', async () => {
    const dispatch = handler();
    const first = await dispatch(requestTo('/mcp/server-card'), {});
    const etag = first.headers.get('etag');
    expect(etag).toMatch(/^"[0-9a-f]{32}"$/);
    expect(first.headers.get('cache-control')).toBe('public, max-age=3600');
    expect(first.headers.get('access-control-expose-headers')).toBe('ETag');
    const statusFor = async (held: string) =>
      (await dispatch(requestTo('/mcp/server-card', { 'if-none-match': held }), {})).status;
    // Cloudflare makes the tag of an answer it compresses weak, and a cache may hold several copies.
    for (const held of [`${etag}`, `W/${etag}`, `"another", W/${etag}`, '*']) {
      expect(await statusFor(held)).toBe(304);
    }
    for (const held of ['"another"', `${etag}`.slice(1, -1), '']) {
      expect(await statusFor(held)).toBe(200);
    }
    const preflight = await dispatch(new Request(`${ORIGIN}/mcp/server-card`, { method: 'OPTIONS' }), {});
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-headers')).toBe('Content-Type, If-None-Match');
  });

  it('digests the card once per origin, not on every request', async () => {
    const dispatch = handler();
    await dispatch(requestTo('/mcp/server-card'), {});
    const digest = vi.spyOn(crypto.subtle, 'digest');
    const again = await dispatch(requestTo('/mcp/server-card'), {});
    expect(again.status).toBe(200);
    expect(
      digest.mock.calls.filter(([, data]) =>
        new TextDecoder().decode(data as Uint8Array).includes('remotes'),
      ),
    ).toEqual([]);
    digest.mockRestore();
  });

  it('names the application icon as an absolute URL with its type', async () => {
    const card = (await (
      await handler({}, '/favicon.svg')(requestTo('/mcp/server-card'), {})
    ).json()) as Record<string, unknown>;
    expect(card.icons).toEqual([{ src: `${ORIGIN}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] }]);
  });

  it('is absent when the application serves no MCP, or turns its card off', async () => {
    const plain = createHttpHandler(application(), { basePath: '/api' });
    expect((await plain(requestTo('/mcp/server-card'), {})).status).toBe(404);
    const off = handler({ discovery: { serverCard: false } });
    expect((await off(requestTo('/mcp/server-card'), {})).status).toBe(404);
  });
});

describe("the web app's Client ID Metadata Document", () => {
  it('names its own URL as client_id, a public client with PKCE and its redirect URIs', async () => {
    const dispatch = handler({ oauthClient: { redirectPaths: ['/callback'] } });
    const response = await dispatch(requestTo('/oauth/client.json'), {});
    expect(response.headers.get('content-type')).toBe('application/json');
    expect(await response.json()).toEqual({
      client_id: `${ORIGIN}/oauth/client.json`,
      client_name: 'Notes',
      client_uri: ORIGIN,
      redirect_uris: [`${ORIGIN}/callback`],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
    });
  });

  it('names the application icon as its logo', async () => {
    const dispatch = handler({ oauthClient: { redirectPaths: ['/callback'] } }, '/favicon.svg');
    const metadata = (await (await dispatch(requestTo('/oauth/client.json'), {})).json()) as Record<
      string,
      unknown
    >;
    expect(metadata.logo_uri).toBe(`${ORIGIN}/favicon.svg`);
  });

  it('is absent without a web client', async () => {
    expect((await handler()(requestTo('/oauth/client.json'), {})).status).toBe(404);
  });

  it.each([
    [[]],
    [['callback']],
    [['https://elsewhere.example.test/callback']],
    [['//elsewhere.example.test/callback']],
    [['/callback#x']],
    [['/callback?next=/']],
  ])('refuses redirect paths %j', (redirectPaths) => {
    expect(() => handler({ oauthClient: { redirectPaths } })).toThrow(/redirectPaths/);
  });

  it('names each redirect path at a loopback origin for local development', async () => {
    const dispatch = createHttpHandler(application(undefined, true), {
      basePath: '/api',
      oauthClient: { redirectPaths: ['/callback', '/auth/done'] },
    });
    const local = new Request('http://localhost:5173/oauth/client.json');
    const metadata = (await (await dispatch(local, {})).json()) as Record<string, unknown>;
    expect(metadata.redirect_uris).toEqual([
      'http://localhost:5173/callback',
      'http://localhost:5173/auth/done',
    ]);
  });
});

describe('references', () => {
  it('serves llms.txt by default and none once turned off', async () => {
    expect((await handler()(requestTo('/api/llms.txt'), {})).status).toBe(200);
    const off = handler({ discovery: { llmsTxt: false } });
    expect((await off(requestTo('/api/llms.txt'), {})).status).toBe(404);
  });
});

describe('the application icon', () => {
  it.each(['//cdn.example.test/icon.svg', 'http://notes.example.test/icon.svg', 'icon.svg', '/icon.svg#x'])(
    'refuses %s',
    (icon) => {
      expect(() => application(icon)).toThrow(/icon/);
    },
  );
});

describe('protected-resource metadata', () => {
  const METADATA = '/.well-known/oauth-protected-resource';
  const SIGN_IN = 'https://mcp.example.test';
  const described = async (
    path: string,
    authorizationServer?: string,
    basePath: string | undefined = '/api',
  ) => {
    const dispatch = createHttpHandler(
      { ...application(), ...(authorizationServer ? { mcp: { authorizationServer } } : {}) },
      { basePath, transports: [mcp({ scope: false })] },
    );
    return await (await dispatch(requestTo(path), {})).json();
  };

  it('asks an MCP client for the permissions of the tools alone, and a client of the API for those of its routes', async () => {
    for (const path of [METADATA, `${METADATA}/mcp`]) {
      // oxlint-disable-next-line no-await-in-loop -- one document after the other.
      expect(await described(path)).toMatchObject({
        resource: `${ORIGIN}/mcp`,
        authorization_servers: [ISSUER],
        scopes_supported: [NOTES_READ],
      });
    }
    expect(await described(`${METADATA}/api`)).toMatchObject({ scopes_supported: [NOTES_READ, AUDIT] });
  });

  it('names the permissions of the routes too where the API has no resource of its own', async () => {
    expect(await described(METADATA, undefined, '')).toMatchObject({ scopes_supported: [NOTES_READ, AUDIT] });
  });

  it('sends an MCP client to sign in where the application says, and a client of the API to the issuer', async () => {
    for (const path of [METADATA, `${METADATA}/mcp`]) {
      // oxlint-disable-next-line no-await-in-loop -- one document after the other.
      expect(await described(path, SIGN_IN)).toMatchObject({
        resource: `${ORIGIN}/mcp`,
        authorization_servers: [SIGN_IN],
      });
    }
    expect(await described(`${METADATA}/api`, SIGN_IN)).toMatchObject({ authorization_servers: [ISSUER] });
  });
});

describe('the 401 challenge', () => {
  it('names the scopes the operation needs, as MCP clients request them first', async () => {
    const response = await handler()(requestTo('/api/v1/notes/count'), {});
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toBe(
      `Bearer resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api", scope="${NOTES_READ}"`,
    );
  });
});
