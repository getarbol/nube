import { describe, expect, it } from 'bun:test';

/**
 * `createMcpOAuth`: a service's OAuth connection to an external MCP server, against a fake authorization
 * server served by a stubbed `fetch` and an in-memory storage. Each guard has its own test: HTTPS only, the
 * issuer and the resource pinned, a callback used once, refreshes, and revocation on disconnect.
 */
import { nowMs } from '../../src/core/internal/clock';
import { createMcpOAuth, McpOAuthError } from '../../src/mcp/oauth';
import type {
  McpOAuthGrant,
  McpOAuthOptions,
  McpOAuthStorage,
  McpPendingAuthorization,
} from '../../src/mcp/oauth';

const SERVER = 'https://mcp.example.test/mcp';
const ISSUER = 'https://auth.example.test';
/** Who starts the authorizations, and completes them. */
const PERSON = 'user_1';
const REDIRECT = 'https://app.example.test/oauth/callback';

interface Recorded {
  url: string;
  method: string;
  body: string;
  headers: Headers;
  redirect: RequestRedirect | undefined;
}

/** What the fake servers publish; each test changes what it needs. */
const serverState = () => ({
  resource: {
    resource: SERVER,
    authorization_servers: [ISSUER],
    scopes_supported: ['notes:read'],
  } as Record<string, unknown>,
  metadata: {
    issuer: ISSUER,
    authorization_endpoint: `${ISSUER}/authorize`,
    token_endpoint: `${ISSUER}/token`,
    registration_endpoint: `${ISSUER}/register`,
    revocation_endpoint: `${ISSUER}/revoke`,
    response_types_supported: ['code'],
    code_challenge_methods_supported: ['S256'],
    scopes_supported: ['notes:read', 'offline_access'],
  } as Record<string, unknown>,
  tokenAnswers: [] as (() => Response)[],
  revokeStatus: 200,
});

const json = (value: unknown, status = 200) => Response.json(value, { status });

const tokens =
  (accessToken: string, extra: Record<string, unknown> = {}) =>
  () =>
    json({ access_token: accessToken, token_type: 'Bearer', expires_in: 3600, ...extra });

/** The fake servers, and every request they received. */
const fakeFetch = (state: ReturnType<typeof serverState>) => {
  const requests: Recorded[] = [];
  const fetch: McpOAuthOptions['fetch'] = async (input, init) => {
    const url = String(input);
    const body = init?.body ? String(init.body) : '';
    requests.push({
      url,
      method: init?.method ?? 'GET',
      body,
      headers: new Headers(init?.headers),
      redirect: init?.redirect,
    });
    if (url === 'https://mcp.example.test/.well-known/oauth-protected-resource/mcp') {
      return json(state.resource);
    }
    if (url === `${ISSUER}/.well-known/oauth-authorization-server`) {
      return json(state.metadata);
    }
    if (url === `${ISSUER}/register`) {
      return json({ client_id: 'registered-client', redirect_uris: [REDIRECT] }, 201);
    }
    if (url === `${ISSUER}/token`) {
      const answer = state.tokenAnswers.shift();
      return answer ? answer() : json({ error: 'invalid_request' }, 400);
    }
    if (url === `${ISSUER}/revoke`) {
      return new Response(null, { status: state.revokeStatus });
    }
    return new Response('not found', { status: 404 });
  };
  return { fetch, requests };
};

/** An in-memory storage, as the caller would keep it encrypted. */
const memoryStorage = () => {
  const clients = new Map<string, Awaited<ReturnType<McpOAuthStorage['getClient']>>>();
  const pending = new Map<string, McpPendingAuthorization>();
  const grants = new Map<string, McpOAuthGrant>();
  const storage: McpOAuthStorage = {
    getClient: async (issuer) => clients.get(issuer),
    putClient: async (issuer, client) => {
      clients.set(issuer, client);
    },
    putPending: async (state, authorization) => {
      pending.set(state, authorization);
    },
    takePending: async (state) => {
      const found = pending.get(state);
      pending.delete(state);
      return found;
    },
    getGrant: async (connection) => grants.get(connection),
    putGrant: async (connection, grant) => {
      grants.set(connection, grant);
    },
    deleteGrant: async (connection) => {
      grants.delete(connection);
    },
    exclusive: async (_connection, refresh) => refresh(),
  };
  return { storage, clients, pending, grants };
};

const setup = (change: (state: ReturnType<typeof serverState>) => void = () => {}) => {
  const state = serverState();
  change(state);
  const { fetch, requests } = fakeFetch(state);
  const memory = memoryStorage();
  const oauth = createMcpOAuth({
    fetch,
    storage: memory.storage,
    redirectUrl: REDIRECT,
    clientMetadata: { client_name: 'Example service' },
  });
  return { oauth, state, requests, ...memory };
};

/** The code of the McpOAuthError a promise rejects with. */
const catchCode = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(McpOAuthError);
    return (error as McpOAuthError).code;
  }
  return 'resolved';
};

/** The McpOAuthError a promise rejects with. */
const catchError = async (promise: Promise<unknown>): Promise<McpOAuthError> => {
  try {
    await promise;
  } catch (error) {
    return error as McpOAuthError;
  }
  throw new Error('The promise resolved.');
};

/** Authorizes a connection end to end and answers its grant. */
const connect = async (context: ReturnType<typeof setup>, connection = 'conn_1') => {
  const { authorizationUrl, state } = await context.oauth.authorize({
    connection,
    initiator: PERSON,
    serverUrl: SERVER,
  });
  context.state.tokenAnswers.push(tokens('access-1', { refresh_token: 'refresh-1' }));
  const completed = await context.oauth.complete(
    new URLSearchParams({ state, code: 'code-1', iss: ISSUER }),
    PERSON,
  );
  return { authorizationUrl, state, completed };
};

describe('createMcpOAuth: HTTPS only', () => {
  it('refuses a redirect URL or a client metadata document that is not HTTPS', () => {
    const { fetch } = fakeFetch(serverState());
    const { storage } = memoryStorage();
    const base = { fetch, storage, clientMetadata: {} };
    expect(() => createMcpOAuth({ ...base, redirectUrl: 'http://app.example.test/cb' })).toThrow(
      McpOAuthError,
    );
    expect(() => createMcpOAuth({ ...base, redirectUrl: 'https://user:pw@app.example.test/cb' })).toThrow(
      McpOAuthError,
    );
    expect(() =>
      createMcpOAuth({
        ...base,
        redirectUrl: REDIRECT,
        clientMetadataUrl: 'http://app.example.test/client.json',
      }),
    ).toThrow(McpOAuthError);
  });

  it('refuses a server, a resource metadata URL and endpoints that are not HTTPS', async () => {
    const plain = setup();
    expect(await catchCode(plain.oauth.discover({ serverUrl: 'http://mcp.example.test/mcp' }))).toBe(
      'INSECURE_SERVER',
    );
    const challenge = new Response(null, {
      status: 401,
      headers: { 'www-authenticate': 'Bearer resource_metadata="http://mcp.example.test/prm"' },
    });
    expect(await catchCode(plain.oauth.discover({ serverUrl: SERVER, challenge }))).toBe('INSECURE_SERVER');
    for (const endpoint of [
      'authorization_endpoint',
      'token_endpoint',
      'registration_endpoint',
      'revocation_endpoint',
    ]) {
      const insecure = setup((state) => {
        state.metadata[endpoint] = `http://auth.example.test/${endpoint}`;
      });
      expect(await catchCode(insecure.oauth.discover({ serverUrl: SERVER }))).toBe('INSECURE_SERVER');
    }
  });

  it('refuses an authorization server without PKCE S256', async () => {
    const context = setup((state) => {
      state.metadata.code_challenge_methods_supported = ['plain'];
    });
    expect(await catchCode(context.oauth.discover({ serverUrl: SERVER }))).toBe('INSECURE_SERVER');
  });
});

describe('createMcpOAuth: discovery and pinning', () => {
  it('discovers the resource, its issuer and the scopes it publishes', async () => {
    const { oauth } = setup();
    const found = await oauth.discover({ serverUrl: SERVER });
    expect(found).toMatchObject({ serverUrl: SERVER, resource: SERVER, issuer: ISSUER, scope: 'notes:read' });
  });

  it('takes the scope a challenge names, and the one the caller names over both', async () => {
    const { oauth } = setup();
    const challenge = () =>
      new Response(null, { status: 403, headers: { 'www-authenticate': 'Bearer scope="notes:write"' } });
    expect((await oauth.discover({ serverUrl: SERVER, challenge: challenge() })).scope).toBe('notes:write');
    expect((await oauth.discover({ serverUrl: SERVER, challenge: challenge(), scope: 'own' })).scope).toBe(
      'own',
    );
  });

  it('refuses metadata that describes another resource', async () => {
    const context = setup((state) => {
      state.resource.resource = 'https://other.example.test/mcp';
    });
    expect(await catchCode(context.oauth.discover({ serverUrl: SERVER }))).toBe('RESOURCE_MISMATCH');
  });

  it('refuses an issuer the resource does not name, and a resource that names none', async () => {
    const { oauth } = setup();
    expect(await catchCode(oauth.discover({ serverUrl: SERVER, issuer: 'https://evil.example.test' }))).toBe(
      'DISCOVERY_FAILED',
    );
    const none = setup((state) => {
      state.resource.authorization_servers = [];
    });
    expect(await catchCode(none.oauth.discover({ serverUrl: SERVER }))).toBe('DISCOVERY_FAILED');
  });

  it('refuses authorization server metadata that names another issuer', async () => {
    const context = setup((state) => {
      state.metadata.issuer = 'https://evil.example.test';
    });
    expect(await catchCode(context.oauth.discover({ serverUrl: SERVER }))).toBe('ISSUER_MISMATCH');
  });

  it('answers DISCOVERY_FAILED when nothing is published', async () => {
    const context = setup();
    expect(await catchCode(context.oauth.discover({ serverUrl: 'https://empty.example.test/mcp' }))).toBe(
      'DISCOVERY_FAILED',
    );
  });
});

describe('createMcpOAuth: authorization', () => {
  it('registers the service once, sends PKCE, the resource and offline access, and stores the grant', async () => {
    const context = setup();
    const { authorizationUrl, completed } = await connect(context);
    const url = new URL(authorizationUrl);
    expect(url.origin + url.pathname).toBe(`${ISSUER}/authorize`);
    expect(url.searchParams.get('client_id')).toBe('registered-client');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('resource')).toBe(SERVER);
    expect(url.searchParams.get('scope')).toBe('notes:read offline_access');
    expect(url.searchParams.get('redirect_uri')).toBe(REDIRECT);
    expect(context.clients.get(ISSUER)?.client_id).toBe('registered-client');
    expect(completed.connection).toBe('conn_1');
    expect(completed.grant).toMatchObject({
      serverUrl: SERVER,
      resource: SERVER,
      issuer: ISSUER,
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      scope: 'notes:read offline_access',
    });
    expect(context.grants.get('conn_1')?.accessToken).toBe('access-1');
    const registration = context.requests.find((request) => request.url.endsWith('/register'));
    expect(JSON.parse(registration?.body ?? '{}')).toMatchObject({
      client_name: 'Example service',
      redirect_uris: [REDIRECT],
      grant_types: ['authorization_code', 'refresh_token'],
    });
    const exchange = context.requests.find((request) => request.url.endsWith('/token'));
    const sent = new URLSearchParams(exchange?.body);
    expect(sent.get('code')).toBe('code-1');
    expect(sent.get('code_verifier')).toBeTruthy();
    expect(sent.get('resource')).toBe(SERVER);

    // A second authorization reuses the registered client.
    await context.oauth.authorize({ connection: 'conn_2', initiator: PERSON, serverUrl: SERVER });
    expect(context.requests.filter((request) => request.url.endsWith('/register'))).toHaveLength(1);
  });

  it('uses the client metadata document instead of registering where the server reads one', async () => {
    const state = serverState();
    state.metadata.client_id_metadata_document_supported = true;
    const { fetch, requests } = fakeFetch(state);
    const { storage } = memoryStorage();
    const oauth = createMcpOAuth({
      fetch,
      storage,
      redirectUrl: REDIRECT,
      clientMetadata: {},
      clientMetadataUrl: 'https://app.example.test/client.json',
    });
    const { authorizationUrl } = await oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    expect(new URL(authorizationUrl).searchParams.get('client_id')).toBe(
      'https://app.example.test/client.json',
    );
    expect(requests.some((request) => request.url.endsWith('/register'))).toBe(false);
  });

  it('registers again when the kept client secret has expired', async () => {
    const context = setup();
    context.clients.set(ISSUER, { client_id: 'old', client_secret: 's', client_secret_expires_at: 1 });
    const { authorizationUrl } = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    expect(new URL(authorizationUrl).searchParams.get('client_id')).toBe('registered-client');
  });

  it('refuses a server that takes no registration', async () => {
    const context = setup((state) => {
      delete state.metadata.registration_endpoint;
    });
    expect(
      await catchCode(
        context.oauth.authorize({ connection: 'conn_1', initiator: PERSON, serverUrl: SERVER }),
      ),
    ).toBe('REGISTRATION_FAILED');
  });

  it('keeps the pending authorization for ten minutes under an unguessable state', async () => {
    const context = setup();
    const before = nowMs();
    const { state } = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    expect(state.length).toBeGreaterThanOrEqual(64);
    const pending = context.pending.get(state);
    expect(pending?.codeVerifier).toBeTruthy();
    expect(pending?.expiresAt).toBeGreaterThanOrEqual(before + 10 * 60_000);
    expect(pending?.expiresAt).toBeLessThanOrEqual(nowMs() + 10 * 60_000);
  });
});

describe('createMcpOAuth: the callback', () => {
  it('is used once', async () => {
    const context = setup();
    const { state } = await connect(context);
    context.state.tokenAnswers.push(tokens('access-2'));
    expect(
      await catchCode(context.oauth.complete(new URLSearchParams({ state, code: 'code-1' }), PERSON)),
    ).toBe('UNKNOWN_AUTHORIZATION');
  });

  it('refuses an unknown, absent or expired state', async () => {
    const context = setup();
    expect(await catchCode(context.oauth.complete(new URLSearchParams({ code: 'c' }), PERSON))).toBe(
      'UNKNOWN_AUTHORIZATION',
    );
    expect(
      await catchCode(context.oauth.complete(new URLSearchParams({ state: 'nope', code: 'c' }), PERSON)),
    ).toBe('UNKNOWN_AUTHORIZATION');
    const { state } = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    const pending = context.pending.get(state);
    if (pending) {
      pending.expiresAt = nowMs() - 1;
    }
    expect(await catchCode(context.oauth.complete(new URLSearchParams({ state, code: 'c' }), PERSON))).toBe(
      'UNKNOWN_AUTHORIZATION',
    );
  });

  it('refuses a callback brought by someone other than who started it', async () => {
    const context = setup();
    const { state } = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    context.state.tokenAnswers.push(tokens('access-1'));
    const answer = new URLSearchParams({ state, code: 'c' });
    expect(await catchCode(context.oauth.complete(answer, 'user_2'))).toBe('UNKNOWN_AUTHORIZATION');
    expect(context.grants.size).toBe(0);
    await expect(
      context.oauth.authorize({ connection: 'conn_1', initiator: '', serverUrl: SERVER }),
    ).rejects.toThrow(/needs the initiator/v);
  });

  it('refuses a response that names another issuer', async () => {
    const context = setup();
    const { state } = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    const answer = new URLSearchParams({ state, code: 'c', iss: 'https://evil.example.test' });
    expect(await catchCode(context.oauth.complete(answer, PERSON))).toBe('ISSUER_MISMATCH');
  });

  it('answers a refusal with its OAuth code, and drops a reason that is not a code', async () => {
    const context = setup();
    const first = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    const refused = await catchError(
      context.oauth.complete(new URLSearchParams({ state: first.state, error: 'access_denied' }), PERSON),
    );
    expect(refused).toMatchObject({ code: 'AUTHORIZATION_DENIED', reason: 'access_denied' });
    const second = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    const noisy = await catchError(
      context.oauth.complete(new URLSearchParams({ state: second.state, error: 'a token <script>' }), PERSON),
    );
    expect(noisy.code).toBe('AUTHORIZATION_DENIED');
    expect(noisy.reason).toBeUndefined();
  });

  it('answers AUTHORIZATION_DENIED for an ended grant and SERVER_UNAVAILABLE for an outage', async () => {
    const context = setup();
    const first = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    context.state.tokenAnswers.push(() =>
      json({ error: 'invalid_grant', error_description: 'secret body' }, 400),
    );
    const ended = await catchError(
      context.oauth.complete(new URLSearchParams({ state: first.state, code: 'c' }), PERSON),
    );
    expect(ended).toMatchObject({ code: 'AUTHORIZATION_DENIED', reason: 'invalid_grant' });
    expect(ended.message).not.toContain('secret body');
    const second = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    context.state.tokenAnswers.push(() => new Response('down', { status: 503 }));
    expect(
      await catchCode(
        context.oauth.complete(new URLSearchParams({ state: second.state, code: 'c' }), PERSON),
      ),
    ).toBe('SERVER_UNAVAILABLE');
  });

  it('refuses a token that is not a bearer token', async () => {
    const context = setup();
    const { state } = await context.oauth.authorize({
      connection: 'conn_1',
      initiator: PERSON,
      serverUrl: SERVER,
    });
    context.state.tokenAnswers.push(() => json({ access_token: 'a', token_type: 'mac' }));
    expect(await catchCode(context.oauth.complete(new URLSearchParams({ state, code: 'c' }), PERSON))).toBe(
      'SERVER_UNAVAILABLE',
    );
  });
});

describe('createMcpOAuth: access tokens and refresh', () => {
  it('answers the stored token for its own resource only', async () => {
    const context = setup();
    await connect(context);
    expect(await context.oauth.accessToken('conn_1', SERVER)).toBe('access-1');
    expect(await catchCode(context.oauth.accessToken('conn_1', 'https://other.example.test/mcp'))).toBe(
      'RESOURCE_MISMATCH',
    );
    expect(await catchCode(context.oauth.accessToken('conn_1', 'http://mcp.example.test/mcp'))).toBe(
      'INSECURE_SERVER',
    );
    expect(await catchCode(context.oauth.accessToken('unknown', SERVER))).toBe('AUTHORIZATION_REQUIRED');
  });

  it('refreshes a token about to expire and keeps the refresh token the answer leaves out', async () => {
    const context = setup();
    await connect(context);
    const grant = context.grants.get('conn_1');
    if (grant) {
      grant.expiresAt = nowMs() + 30_000;
    }
    context.state.tokenAnswers.push(tokens('access-2'));
    expect(await context.oauth.accessToken('conn_1', SERVER)).toBe('access-2');
    expect(context.grants.get('conn_1')).toMatchObject({
      accessToken: 'access-2',
      refreshToken: 'refresh-1',
    });
    const refresh = context.requests.findLast((request) => request.url.endsWith('/token'));
    const sent = new URLSearchParams(refresh?.body);
    expect(sent.get('grant_type')).toBe('refresh_token');
    expect(sent.get('refresh_token')).toBe('refresh-1');
    expect(sent.get('resource')).toBe(SERVER);
  });

  it('refreshes a refused token once, and not when another call already replaced it', async () => {
    const context = setup();
    await connect(context);
    context.state.tokenAnswers.push(tokens('access-2'));
    expect(await context.oauth.refresh('conn_1', 'access-1')).toBe('access-2');
    expect(await context.oauth.refresh('conn_1', 'access-1')).toBe('access-2');
    expect(context.requests.filter((request) => request.url.endsWith('/token'))).toHaveLength(2);
  });

  it('runs a refresh inside the storage lock', async () => {
    const context = setup();
    await connect(context);
    const locked: string[] = [];
    const { exclusive } = context.storage;
    context.storage.exclusive = async (connection, refresh) => {
      locked.push(connection);
      return exclusive(connection, refresh);
    };
    context.state.tokenAnswers.push(tokens('access-2'));
    await context.oauth.refresh('conn_1', 'access-1');
    expect(locked).toEqual(['conn_1']);
  });

  it('asks for a new authorization when the grant ended or has no refresh token', async () => {
    const context = setup();
    await connect(context);
    context.state.tokenAnswers.push(() => json({ error: 'invalid_grant' }, 400));
    expect(await catchCode(context.oauth.refresh('conn_1', 'access-1'))).toBe('AUTHORIZATION_REQUIRED');
    const grant = context.grants.get('conn_1');
    if (grant) {
      delete grant.refreshToken;
    }
    expect(await catchCode(context.oauth.refresh('conn_1', 'access-1'))).toBe('AUTHORIZATION_REQUIRED');
  });

  it('answers SERVER_UNAVAILABLE for an outage and keeps the grant', async () => {
    const context = setup();
    await connect(context);
    context.state.tokenAnswers.push(() => new Response('down', { status: 503 }));
    expect(await catchCode(context.oauth.refresh('conn_1', 'access-1'))).toBe('SERVER_UNAVAILABLE');
    expect(context.grants.get('conn_1')?.accessToken).toBe('access-1');
  });
});

describe('createMcpOAuth: revocation', () => {
  it('deletes the grant, then revokes the refresh token and the access token without following redirects', async () => {
    const context = setup();
    await connect(context);
    expect(await context.oauth.revoke('conn_1')).toEqual({ revoked: true });
    expect(context.grants.has('conn_1')).toBe(false);
    const revocations = context.requests.filter((request) => request.url.endsWith('/revoke'));
    expect(revocations.map((request) => new URLSearchParams(request.body).get('token_type_hint'))).toEqual([
      'refresh_token',
      'access_token',
    ]);
    expect(revocations.map((request) => new URLSearchParams(request.body).get('token'))).toEqual([
      'refresh-1',
      'access-1',
    ]);
    for (const request of revocations) {
      expect(request.method).toBe('POST');
      expect(request.redirect).toBe('manual');
      expect(new URLSearchParams(request.body).get('client_id')).toBe('registered-client');
    }
  });

  it('authenticates a confidential client with HTTP Basic, form-encoding its credentials', async () => {
    const context = setup();
    context.clients.set(ISSUER, { client_id: 'id:1', client_secret: 's&ecret' });
    await connect(context);
    await context.oauth.revoke('conn_1');
    const revocation = context.requests.find((request) => request.url.endsWith('/revoke'));
    expect(revocation?.headers.get('authorization')).toBe(
      `Basic ${new TextEncoder().encode('id%3A1:s%26ecret').toBase64()}`,
    );
    expect(new URLSearchParams(revocation?.body).get('client_id')).toBeNull();
  });

  it('deletes the grant and answers false when the server refuses, takes no revocations or is unknown', async () => {
    const refusing = setup((state) => {
      state.revokeStatus = 400;
    });
    await connect(refusing);
    expect(await refusing.oauth.revoke('conn_1')).toEqual({ revoked: false });
    expect(refusing.grants.has('conn_1')).toBe(false);

    const without = setup((state) => {
      delete state.metadata.revocation_endpoint;
    });
    await connect(without);
    expect(await without.oauth.revoke('conn_1')).toEqual({ revoked: false });
    expect(without.grants.has('conn_1')).toBe(false);

    expect(await without.oauth.revoke('never')).toEqual({ revoked: false });
  });
});
