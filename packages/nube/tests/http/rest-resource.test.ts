import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'bun:test';

/**
 * The REST API as an OAuth protected resource of its own: the RFC 9728 document at
 * `/.well-known/oauth-protected-resource<basePath>`, the challenge that points REST clients at it, and the
 * access tokens an HTTP operation admits: JWTs its issuer signed for one of its audiences.
 */
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

import {
  createHttpHandler,
  defineAuth,
  defineErrors,
  defineFeatures,
  defineHandler,
  fromClaims,
  nube,
  ok,
  readPrincipal,
  standardErrors,
  t,
} from '../../src';
import type { Claims, Credential, HttpTransport, TokenPolicy, TokenPrincipal } from '../../src';
import { authJwt } from '../../src/auth-jwt';
import { bindRoute } from '../../src/bind';
import { registerOperation } from '../../src/core/application/builder';
import { isJwtShaped } from '../../src/core/identity/access-tokens';
import { nowMs } from '../../src/core/internal/clock';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://records.example.test';
const ISSUER = 'https://auth.example.test';
const PROXY = 'https://proxy.example.test';
const RECORDS_READ = 'records:records:read';

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
/** The issuer's signing key, and another no issuer publishes. */
let issuer: Keys;
let stranger: Keys;
/** The key set the issuer publishes. */
let jwks: { keys: object[] };

beforeAll(async () => {
  issuer = await generateKeyPair('ES256');
  stranger = await generateKeyPair('ES256');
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
  vi.restoreAllMocks();
});

/** A records service with one public REST route and the MCP audience the Vite plugin gives it. */
const application = (
  tokens: Partial<TokenPolicy<Record<string, string>>> = { issuer: ISSUER },
  actors: readonly ('user' | 'service')[] | null = ['user', 'service'],
  credentials?: readonly Credential[],
) =>
  registerOperation(
    nube<Record<string, string>>({
      name: 'records',
      namespace: 'records',
      title: 'Records',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp`, ...tokens },
      errors: defineErrors({}),
    }),
    'listRecords',
    {
      scope: RECORDS_READ,
      title: 'List records',
      description: 'List the organization records.',
      effect: 'read',
      ...(actors ? { actorKinds: actors } : {}),
      ...(credentials ? { credentials } : {}),
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object(
        { actor: t.String(), kind: t.String(), organization: t.String(), subject: t.String() },
        { additionalProperties: false },
      ),
      http: { method: 'GET', path: '/v1/records' },
      openapi: true,
    },
    async ({ principal, auth, claims }) =>
      ok({
        actor: principal.actorId,
        kind: principal.actorKind,
        organization: auth.organizationId,
        subject: String(claims.sub),
      }),
  ).build();

/** An access token the issuer signs, with the claims a test changes. */
const accessToken = async (claims: Record<string, unknown> = {}, signer: Keys = issuer): Promise<string> => {
  const now = Math.floor(nowMs() / 1000);
  return new SignJWT({
    iss: ISSUER,
    sub: 'user_1',
    org_id: 'org_1',
    aud: `${ORIGIN}/api`,
    client_id: 'client_app',
    scope: RECORDS_READ,
    iat: now,
    exp: now + 600,
    ...claims,
  })
    .setProtectedHeader({ alg: 'ES256', kid: 'key-1', typ: 'at+jwt' })
    .sign(signer.privateKey);
};

/** The REST route's answer for a bearer token. */
const call = async (token: string, dispatch = createHttpHandler(application(), { basePath: '/api' })) =>
  dispatch(new Request(`${ORIGIN}/api/v1/records`, { headers: { authorization: `Bearer ${token}` } }), {});

it('says in the log why a credential was refused, and never in the answer', async () => {
  const lines: { reason?: string }[] = [];
  const log = vi.spyOn(console, 'warn').mockImplementation((line: string) => {
    lines.push(JSON.parse(line) as { reason?: string });
  });
  const past = Math.floor(nowMs() / 1000) - 3600;
  const refused = [
    ['opaque', 'sk_0123456789'],
    ['aud', await accessToken({ aud: `${ORIGIN}/mcp` })],
    ['iss', await accessToken({ iss: `${ISSUER}/` })],
    ['iss', await accessToken({ iss: 'https://another.example.test' }, stranger)],
    ['exp', await accessToken({ exp: past })],
    ['sub', await accessToken({ sub: undefined })],
    ['signature', await accessToken({}, stranger)],
    ['caller', await accessToken({ client_id: undefined })],
  ] as const;
  const details = new Set<unknown>();
  for (const [, token] of refused) {
    const response = await call(token);
    expect(response.status).toBe(401);
    details.add(((await response.json()) as { detail: unknown }).detail);
  }
  expect((await call(await accessToken({ scope: 'records:records:write' }))).status).toBe(403);
  const dispatch = createHttpHandler(application(), { basePath: '/api' });
  await dispatch(new Request(`${ORIGIN}/api/v1/records`), {});
  expect(lines.map(({ reason }) => reason)).toEqual([...refused.map(([why]) => why), 'scope', 'missing']);
  // Whoever presents a wrong token learns the same, whatever is wrong with it.
  expect(details.size).toBe(1);
  log.mockRestore();
});

it("says in the log why the project's own check refuses, and never in the answer", async () => {
  const reasons = loggedReasons();
  const refusals: [string, string, Partial<TokenPolicy<Record<string, string>>>][] = [
    ['tenant', await accessToken(), { principal: () => ({ refused: 'tenant' }) }],
    ['suspended', await accessToken(), { accessToken: async () => ({ refused: 'suspended' }) }],
    ['revoked', 'sk_0123456789', { apiKey: () => ({ refused: 'revoked' }) }],
    // The project's word on a machine whose binding it already is.
    ['paused', await accessToken(machineClaims), { machine, principal: () => ({ refused: 'paused' }) }],
  ];
  for (const [reason, credential, tokens] of refusals) {
    const dispatch = createHttpHandler(application({ issuer: ISSUER, ...tokens }), { basePath: '/api' });
    const response = await call(credential, dispatch);
    expect(response.status).toBe(401);
    expect(JSON.stringify([...response.headers, await response.text()])).not.toContain(reason);
  }
  expect(reasons).toEqual(refusals.map(([reason]) => reason));
});

/** Reads what a caller presented from a claim of its own, as a verifier does that knows its issuer. */
const presenting = (claims: Claims): TokenPrincipal | null => {
  const caller = readPrincipal(claims);
  return caller && claims.came_by ? { ...caller, credential: claims.came_by as Credential } : caller;
};

/** Why each refusal of this test was, as its log says it. */
const loggedReasons = () => {
  const reasons: unknown[] = [];
  vi.spyOn(console, 'warn').mockImplementation((line: string) => {
    reasons.push((JSON.parse(line) as { reason?: string }).reason);
  });
  return reasons;
};

it('admits a caller by a credential the operation takes, and says in the log alone that another is none', async () => {
  const reasons = loggedReasons();
  const forPeople = application({ issuer: ISSUER, principal: presenting }, null, ['session']);
  const dispatch = createHttpHandler(forPeople, { basePath: '/api' });
  expect((await call(await accessToken({ came_by: 'session' }), dispatch)).status).toBe(200);
  const refused = [
    { came_by: 'consent' },
    // Its verifier says nothing of it, or it is no person at all.
    {},
    { sub: 'client_app' },
    // It lacks the scope too, and is not sent for one that would not admit it.
    { came_by: 'consent', scope: 'records:records:write' },
  ];
  for (const claims of refused) {
    const response = await call(await accessToken(claims), dispatch);
    expect(response.status).toBe(403);
    expect(response.headers.get('www-authenticate')).toBeNull();
    expect(await response.text()).not.toContain('credential');
  }
  expect(reasons).toEqual(refused.map(() => 'credential'));
});

it('runs an operation from another transport for the credential it takes alone', async () => {
  const reasons = loggedReasons();
  const offered: string[][] = [];
  const batch: HttpTransport = {
    path: '/batch',
    scope: () => false,
    maxBodyBytes: (operations, fallback) => {
      offered.push(operations.map(([name]) => name));
      return fallback;
    },
    handle: async ({ operations: [first], invoke }) => {
      const [name, operation] = first ?? [];
      return Response.json(name && operation ? await invoke(name, operation, {}) : null);
    },
  };
  const app = application({ issuer: ISSUER, principal: presenting }, null, ['session']);
  const dispatch = createHttpHandler(app, { transports: [batch] });
  const readOutcome = async (claims: Claims) => {
    const token = await accessToken({ aud: `${ORIGIN}/mcp`, ...claims });
    const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
    const response = await dispatch(
      new Request(`${ORIGIN}/batch`, { method: 'POST', headers, body: '{}' }),
      {},
    );
    return await response.json();
  };
  expect(await readOutcome({ came_by: 'session' })).toMatchObject({ ok: true, value: { actor: 'user_1' } });
  expect(await readOutcome({ came_by: 'consent' })).toMatchObject({
    ok: false,
    error: { code: 'FORBIDDEN' },
  });
  expect(offered).toEqual([['listRecords'], []]);
  expect(reasons).toEqual(['credential']);
});

it('tells a handler what its caller presented, when who verified it can', async () => {
  const base = nube({
    name: 'records',
    namespace: 'records',
    title: 'Records',
    version: '1',
    origin: ORIGIN,
    tokens: { issuer: ISSUER, principal: presenting },
    errors: standardErrors,
  });
  const readCaller = defineHandler({
    description: 'Say how the caller came.',
    permissions: false,
    output: { credential: t.String() },
    handler: ({ authority }) => ({ credential: authority?.credential ?? 'unsaid' }),
  });
  const app = base
    .mount(bindRoute(base, readCaller, { method: 'GET', path: '/v1/records', name: 'readCaller' }))
    .build();
  const dispatch = createHttpHandler(app, { basePath: '/api' });
  const said = async (claims: Claims) => await (await call(await accessToken(claims), dispatch)).json();
  expect(await said({ came_by: 'consent' })).toEqual({ credential: 'consent' });
  expect(await said({ sub: 'client_app' })).toEqual({ credential: 'machine' });
  expect(await said({})).toEqual({ credential: 'unsaid' });
});

it('refuses a caller that names no client by any credential, since it has no authority to say it in', async () => {
  const reasons = loggedReasons();
  const unnamed = (claims: Claims): TokenPrincipal | null => {
    const { clientId: _, ...caller } = readPrincipal(claims) ?? {};
    return { ...caller, credential: 'session' } as TokenPrincipal;
  };
  const readStatus = async (credentials?: readonly Credential[]) => {
    const app = application({ issuer: ISSUER, principal: unnamed }, null, credentials);
    return (await call(await accessToken(), createHttpHandler(app, { basePath: '/api' }))).status;
  };
  expect(await readStatus()).toBe(200);
  expect(await readStatus(['session'])).toBe(403);
  expect(reasons).toEqual(['credential']);
});

it('publishes the REST API as its own resource at the base path', async () => {
  const dispatch = createHttpHandler(application(), { basePath: '/api' });
  const response = await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api`), {});
  expect(response.status).toBe(200);
  expect(response.headers.get('access-control-allow-origin')).toBe('*');
  expect(await response.json()).toStrictEqual({
    resource: `${ORIGIN}/api`,
    resource_name: 'Records',
    authorization_servers: [ISSUER],
    bearer_methods_supported: ['header'],
    scopes_supported: [RECORDS_READ],
    resource_documentation: `${ORIGIN}/api/openapi.json`,
  });
  const root = await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource`), {});
  expect(await root.json()).toMatchObject({ resource: `${ORIGIN}/mcp` });
});

it("names each of the application's own resources by its title, unless one has a name", async () => {
  const at = '/.well-known/oauth-protected-resource';
  const resource = { audience: `${ORIGIN}/api`, authorizationServers: [ISSUER], scopes: [RECORDS_READ] };
  const dispatch = createHttpHandler(
    application({
      issuer: ISSUER,
      resourceMetadataUrl: `${ORIGIN}${at}`,
      resources: {
        [at]: resource,
        [`${at}/archive`]: { ...resource, audience: `${ORIGIN}/archive`, name: 'Records archive' },
      },
    }),
  );
  const described = await dispatch(new Request(`${ORIGIN}${at}`), {});
  expect(await described.json()).toStrictEqual({
    resource: `${ORIGIN}/api`,
    resource_name: 'Records',
    authorization_servers: [ISSUER],
    bearer_methods_supported: ['header'],
    scopes_supported: [RECORDS_READ],
  });
  const archive = await dispatch(new Request(`${ORIGIN}${at}/archive`), {});
  expect(await archive.json()).toMatchObject({
    resource: `${ORIGIN}/archive`,
    resource_name: 'Records archive',
  });
});

it('names no authorization server when the application verifies its own tokens', async () => {
  const dispatch = createHttpHandler(application({}), { basePath: '/api' });
  const response = await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api`), {});
  expect(await response.json()).not.toHaveProperty('authorization_servers');
});

it('publishes no REST resource without a base path', async () => {
  const dispatch = createHttpHandler(application());
  const response = await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api`), {});
  expect(response.status).toBe(404);
});

it("points a REST route's challenge at the REST resource", async () => {
  const rest = createHttpHandler(application(), { basePath: '/api' });
  const refused = await rest(new Request(`${ORIGIN}/api/v1/records`), {});
  expect(refused.status).toBe(401);
  expect(refused.headers.get('www-authenticate')).toBe(
    `Bearer resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/api", scope="${RECORDS_READ}"`,
  );
  const root = createHttpHandler(application());
  const plain = await root(new Request(`${ORIGIN}/v1/records`), {});
  expect(plain.headers.get('www-authenticate')).toBe(
    `Bearer resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource", scope="${RECORDS_READ}"`,
  );
});

it("names the issuer's own scopes to whoever asks for a token, and asks no caller for them", async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const verifier = defineAuth({ issuerScopes: ['organization'], principal: presenting });
  const tokens = { issuer: ISSUER, ...verifier };
  const dispatch = createHttpHandler(application(tokens, null, ['consent']), {
    basePath: '/api',
    transports: [mcp({ scope: false })],
  });
  const metadata = `${ORIGIN}/.well-known/oauth-protected-resource`;
  const supported = async (path: string) =>
    ((await (await dispatch(new Request(`${metadata}${path}`), {})).json()) as { scopes_supported: string[] })
      .scopes_supported;
  expect(await supported('/api')).toEqual([RECORDS_READ, 'organization']);
  // No tool reads the records, so a client of the MCP server never asks for that.
  expect(await supported('')).toEqual(['organization']);
  expect(await supported('/mcp')).toEqual(['organization']);
  const without = async (path: string) =>
    (await dispatch(new Request(`${ORIGIN}${path}`), {})).headers.get('www-authenticate');
  expect(await without('/api/v1/records')).toMatch(/, scope="records:records:read organization"$/v);
  // An MCP server that needs no scope of its own still says what its client asks the issuer for.
  expect(await without('/mcp')).toMatch(/, scope="organization"$/v);
  const presented = async (claims: Claims) => await call(await accessToken(claims), dispatch);
  const lacking = await presented({ came_by: 'consent', scope: 'openid' });
  expect(lacking.status).toBe(403);
  expect(lacking.headers.get('www-authenticate')).toMatch(
    /^Bearer error="insufficient_scope", scope="records:records:read organization", /v,
  );
  expect(await lacking.text()).not.toContain('organization');
  // No scope would admit it, so the answer names none.
  expect((await presented({ came_by: 'session' })).headers.get('www-authenticate')).toBeNull();
  expect((await presented({ came_by: 'consent' })).status).toBe(200);
});

it("refuses an issuer's scope that no challenge can name, or that is the client's own matter, or nobody's", () => {
  const stating = (issuerScopes: unknown) => () =>
    application({ issuer: ISSUER, issuerScopes: issuerScopes as string[] });
  expect(stating(['openid profile'])).toThrow(/^issuerScopes lists scopes of who issues the tokens/v);
  expect(stating(['a"b'])).toThrow(TypeError);
  expect(stating('profile')).toThrow(/^issuerScopes lists scopes/v);
  expect(stating(['profile', 'offline_access'])).toThrow(/^issuerScopes takes no offline_access/v);
  expect(stating([])).not.toThrow();
  expect(() => application({ issuerScopes: ['organization'] })).toThrow(/state tokens\.issuer/v);
});

it('admits a token for the REST resource or a configured audience, and no other', async () => {
  const dispatch = createHttpHandler(application(), { basePath: '/api', audiences: [PROXY] });
  const status = async (claims: Record<string, unknown>) =>
    (await call(await accessToken(claims), dispatch)).status;
  expect(await status({})).toBe(200);
  expect(await status({ aud: PROXY })).toBe(200);
  expect(await status({ aud: [PROXY, 'https://other.example.test'] })).toBe(200);
  expect(await status({ aud: `${ORIGIN}/mcp` })).toBe(401);
  expect(await status({ aud: 'https://other.example.test' })).toBe(401);
  expect(await status({ aud: undefined })).toBe(401);
});

it('admits the MCP audience on HTTP when the API has no resource of its own', async () => {
  const dispatch = createHttpHandler(application());
  const token = await accessToken({ aud: `${ORIGIN}/mcp` });
  const response = await dispatch(
    new Request(`${ORIGIN}/v1/records`, { headers: { authorization: `Bearer ${token}` } }),
    {},
  );
  expect(response.status).toBe(200);
});

it('refuses a token its issuer did not sign, an expired one and another issuer', async () => {
  expect((await call(await accessToken({}, stranger))).status).toBe(401);
  expect((await call(await accessToken({ exp: Math.floor(nowMs() / 1000) - 60 }))).status).toBe(401);
  expect((await call(await accessToken({ iss: 'https://evil.example.test' }))).status).toBe(401);
  expect((await call(await accessToken({ sub: undefined }))).status).toBe(401);
  expect((await call(await accessToken({ client_id: undefined }))).status).toBe(401);
  expect((await call('not-a-token')).status).toBe(401);
});

it('refuses a token signed with a shared secret, whatever the secret', async () => {
  const now = Math.floor(nowMs() / 1000);
  const forged = await new SignJWT({
    iss: ISSUER,
    sub: 'user_1',
    aud: `${ORIGIN}/api`,
    client_id: 'client_app',
    scope: RECORDS_READ,
    exp: now + 600,
  })
    .setProtectedHeader({ alg: 'HS256', kid: 'key-1' })
    .sign(new TextEncoder().encode(JSON.stringify(jwks.keys[0])));
  expect((await call(forged)).status).toBe(401);
});

it('answers FORBIDDEN to a verified token without the scope', async () => {
  const response = await call(await accessToken({ scope: 'records:records:write' }));
  expect(response.status).toBe(403);
});

it('reads the caller from the standard claims', async () => {
  const person = await call(await accessToken());
  expect(await person.json()).toStrictEqual({
    actor: 'user_1',
    kind: 'user',
    organization: 'org_1',
    subject: 'user_1',
  });
  // A token issued to the client itself is a service, and without an organization it acts in its own.
  const machine = await call(
    await accessToken({
      sub: 'client_app',
      org_id: undefined,
      scope: undefined,
      permissions: [RECORDS_READ],
    }),
  );
  expect(await machine.json()).toMatchObject({
    actor: 'client_app',
    kind: 'service',
    organization: 'client_app',
  });
  // OpenID Connect names the client `azp`, and some issuers the scopes `scp`.
  const oidc = await call(
    await accessToken({ client_id: undefined, azp: 'client_app', scope: undefined, scp: [RECORDS_READ] }),
  );
  expect(oidc.status).toBe(200);
});

it("maps another issuer's claims with tokens.principal, checked as strictly", async () => {
  const mapped = createHttpHandler(
    application({
      issuer: ISSUER,
      principal: (claims) => ({
        actorId: String(claims.sub),
        actorKind: 'user',
        organizationId: String(claims['https://example.test/tenant']),
        scopes: [RECORDS_READ],
        clientId: 'client_app',
      }),
    }),
    { basePath: '/api' },
  );
  const token = await accessToken({ 'https://example.test/tenant': 'tenant_9', scope: undefined });
  expect(await (await call(token, mapped)).json()).toMatchObject({ organization: 'tenant_9' });
  // A principal that is not one is a refusal, never a caller.
  const malformed = await accessToken({ 'https://example.test/tenant': 'not an organization id' });
  expect((await call(malformed, mapped)).status).toBe(401);
  const refusing = createHttpHandler(application({ issuer: ISSUER, principal: () => null }), {
    basePath: '/api',
  });
  expect((await call(await accessToken(), refusing)).status).toBe(401);
});

it('answers UPSTREAM_UNAVAILABLE when the issuer cannot be read, and never admits', async () => {
  const unreachable = createHttpHandler(application({ issuer: 'https://down.example.test' }), {
    basePath: '/api',
  });
  const response = await call(await accessToken({ iss: 'https://down.example.test' }), unreachable);
  expect(response.status).toBe(503);
});

it('refuses metadata that names another issuer', async () => {
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) =>
    String(input).includes('/.well-known/')
      ? Response.json({ issuer: ISSUER, jwks_uri: `${ISSUER}/oauth2/jwks` })
      : Response.json(jwks),
  );
  const other = 'https://mirror.example.test';
  const dispatch = createHttpHandler(application({ issuer: other }), { basePath: '/api' });
  expect((await call(await accessToken({ iss: other }), dispatch)).status).toBe(503);
});

it('reads the keys at tokens.jwksUri without discovery', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    asked.push(String(input instanceof Request ? input.url : input));
    return Response.json(jwks);
  });
  const direct = 'https://direct.example.test';
  const dispatch = createHttpHandler(application({ issuer: direct, jwksUri: `${direct}/keys.json` }), {
    basePath: '/api',
  });
  expect((await call(await accessToken({ iss: direct }), dispatch)).status).toBe(200);
  expect(asked).toStrictEqual([`${direct}/keys.json`]);
});

it('admits no token without an issuer or a resolver', async () => {
  const dispatch = createHttpHandler(application({}), { basePath: '/api' });
  expect((await call(await accessToken(), dispatch)).status).toBe(401);
});

it('reads the claims a test verifier answers as a verified token', async () => {
  const reader = { sub: 'user_1', client_id: 'client_test', org_id: 'org_1', scope: RECORDS_READ };
  const dispatch = createTestHandler(application({}), {
    basePath: '/api',
    verify: async (token) => (token === 'reader-token' ? reader : null),
  });
  const response = await call('reader-token', dispatch);
  expect(response.status).toBe(200);
  expect(await response.json()).toStrictEqual({
    actor: 'user_1',
    kind: 'user',
    organization: 'org_1',
    subject: 'user_1',
  });
  expect((await call('another-token', dispatch)).status).toBe(401);
  const lacking = createTestHandler(application({}), {
    basePath: '/api',
    verify: async () => ({ ...reader, scope: 'records:records:write' }),
  });
  expect((await call('reader-token', lacking)).status).toBe(403);
});

it('ignores a verify hook passed to the public handler', async () => {
  const reader = { sub: 'user_1', client_id: 'client_test', org_id: 'org_1', scope: RECORDS_READ };
  const options = { basePath: '/api', verify: async () => reader };
  const dispatch = createHttpHandler(application({}), options);
  expect((await call('reader-token', dispatch)).status).toBe(401);
});

/** A service that verifies JWTs against its issuer and checks its own API keys with `apiKey`. */
const withApiKeys = (apiKey: NonNullable<TokenPolicy<Record<string, string>>['apiKey']>) =>
  createHttpHandler(application({ issuer: ISSUER, apiKey }), { basePath: '/api' });

/** The service an API key names. */
const keyHolder: TokenPrincipal = {
  actorId: 'key_1',
  actorKind: 'service',
  organizationId: 'org_1',
  scopes: [RECORDS_READ],
  clientId: 'key_1',
};

it('verifies a JWT against the issuer, and never hands it to apiKey', async () => {
  const apiKey = vi.fn(() => keyHolder);
  const dispatch = withApiKeys(apiKey);
  const response = await call(await accessToken(), dispatch);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ actor: 'user_1', kind: 'user', subject: 'user_1' });
  // A JWT-shaped token with a bad signature is still the issuer's to refuse.
  expect((await call(await accessToken({}, stranger), dispatch)).status).toBe(401);
  expect((await call('eyJhbGciOiJFUzI1NiJ9.e30.c2ln', dispatch)).status).toBe(401);
  expect(apiKey).not.toHaveBeenCalled();
});

it('admits the caller apiKey answers for an opaque key, with the claims it returns', async () => {
  const apiKey = vi.fn((key: string, _context: unknown) =>
    key === 'nbk_secret' ? { ...keyHolder, claims: { sub: 'key_1' } } : null,
  );
  const dispatch = withApiKeys(apiKey);
  const response = await call('nbk_secret', dispatch);
  expect(response.status).toBe(200);
  expect(await response.json()).toStrictEqual({
    actor: 'key_1',
    kind: 'service',
    organization: 'org_1',
    subject: 'key_1',
  });
  // An opaque token's own service says for whom it is, which the check compares with what this one expects.
  expect(apiKey.mock.calls[0]?.[1]).toMatchObject({
    surface: 'http',
    expected: { issuer: ISSUER, audience: [`${ORIGIN}/api`] },
  });
  // A key apiKey does not know is refused.
  expect((await call('nbk_unknown', dispatch)).status).toBe(401);
});

it('refuses an opaque credential when the application checks no API keys', async () => {
  const dispatch = createHttpHandler(application({ issuer: ISSUER }), { basePath: '/api' });
  expect((await call('nbk_secret', dispatch)).status).toBe(401);
});

it('answers 503 when apiKey throws: the service that knows the key did not answer', async () => {
  const throwing = withApiKeys(() => {
    throw new Error('The key store did not answer.');
  });
  const response = await call('nbk_secret', throwing);
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: 'UPSTREAM_UNAVAILABLE', retryable: true });
});

it('refuses an apiKey answer that is not strictly a caller, and one without the scope', async () => {
  const answering = (principal: unknown) => withApiKeys(() => principal as TokenPrincipal);
  expect((await call('nbk_secret', answering({ ...keyHolder, admin: true }))).status).toBe(401);
  expect((await call('nbk_secret', answering({ ...keyHolder, actorKind: 'machine' }))).status).toBe(401);
  expect((await call('nbk_secret', answering({ ...keyHolder, claims: 'key_1' }))).status).toBe(401);
  expect((await call('nbk_secret', answering('key_1'))).status).toBe(401);
  // The client is its id alone: an object in its place is not a principal.
  const { clientId: _, ...withoutClient } = keyHolder;
  expect(
    (await call('nbk_secret', answering({ ...withoutClient, client: { id: 'key_1', class: 'machine' } })))
      .status,
  ).toBe(401);
  const lacking = await call('nbk_secret', answering({ ...keyHolder, scopes: ['records:records:write'] }));
  expect(lacking.status).toBe(403);
  expect(await lacking.json()).toMatchObject({ code: 'FORBIDDEN' });
});

it('refuses a field defineAuth does not know', () => {
  expect(() => defineAuth({ issuer: ISSUER } as never)).toThrow(
    /^defineAuth does not take issuer\. .* The issuer, its keys/v,
  );
});

it('tells a JWT from an opaque credential by its shape alone', () => {
  expect(isJwtShaped('eyJhbGciOiJFUzI1NiJ9.e30.c2ln')).toBe(true);
  expect(isJwtShaped('nbk_secret')).toBe(false);
  expect(isJwtShaped('a.b.c')).toBe(false);
  expect(isJwtShaped('eyJ0eXAiOiJKV1QifQ.e30.c2ln')).toBe(false);
  expect(isJwtShaped('eyJhbGciOiJFUzI1NiJ9..c2ln')).toBe(false);
  expect(isJwtShaped('eyJhbGciOiJFUzI1NiJ9.e30.c2ln.extra')).toBe(false);
});

it('refuses an issuer or an audience that is no HTTPS URL', () => {
  expect(() => createHttpHandler(application(), { audiences: ['http://gateway.example.test'] })).toThrow(
    TypeError,
  );
  expect(() => application({ issuer: 'http://auth.example.test' })).toThrow(TypeError);
  expect(() => application({ issuer: ISSUER, jwksUri: 'http://auth.example.test/jwks' })).toThrow(TypeError);
});

const machine = {
  issuer: 'https://services.example.test',
  jwksUri: `${ISSUER}/oauth2/jwks`,
  audience: 'client_environment',
  clients: [{ clientId: 'client_worker', organizationId: 'org_1' }],
};
const machineClaims = {
  iss: machine.issuer,
  aud: machine.audience,
  sub: 'client_worker',
  client_id: 'client_worker',
};
it('admits an explicitly bound machine alongside ordinary users without sharing audiences', async () => {
  const dispatch = createHttpHandler(application({ issuer: ISSUER, machine }), { basePath: '/api' });
  const response = await call(await accessToken(machineClaims), dispatch);
  expect(await response.json()).toMatchObject({
    actor: 'client_worker',
    kind: 'service',
    organization: 'org_1',
  });
  expect((await call(await accessToken(), dispatch)).status).toBe(200);
  for (const claims of [
    { ...machineClaims, aud: `${ORIGIN}/api` },
    { ...machineClaims, sub: 'user_1' },
    { ...machineClaims, org_id: 'org_2' },
    { ...machineClaims, org_id: undefined },
    { ...machineClaims, sub: 'other', client_id: 'other' },
    { ...machineClaims, iss: ISSUER },
    { ...machineClaims, exp: 1 },
    { ...machineClaims, scope: undefined, permissions: [RECORDS_READ] },
    { aud: machine.audience },
  ]) {
    expect((await call(await accessToken(claims), dispatch)).status).toBe(401);
  }
  expect((await call(await accessToken(machineClaims, stranger), dispatch)).status).toBe(401);
  expect(
    (
      await call(
        await accessToken({ ...machineClaims, scope: 'other', permissions: [RECORDS_READ] }),
        dispatch,
      )
    ).status,
  ).toBe(403);
});

it('keeps environment-wide tokens off implicit and user-only routes and rejects identity remapping', async () => {
  const token = await accessToken(machineClaims);
  for (const actors of [null, ['user'] as const]) {
    const dispatch = createHttpHandler(application({ issuer: ISSUER, machine }, actors), {
      basePath: '/api',
    });
    expect((await call(token, dispatch)).status).toBe(401);
  }
  const dispatch = createHttpHandler(
    application({
      issuer: ISSUER,
      machine,
      principal: () => ({
        actorId: 'client_worker',
        clientId: 'client_worker',
        actorKind: 'user',
        organizationId: 'org_1',
        scopes: [RECORDS_READ],
      }),
    }),
    { basePath: '/api' },
  );
  expect((await call(token, dispatch)).status).toBe(401);
  expect((await call(token)).status).toBe(401);
});

it('requires distinct, trusted machine configuration', () => {
  for (const invalid of [
    { ...machine, issuer: ISSUER },
    { ...machine, jwksUri: 'http://services.example.test/jwks' },
    { ...machine, audience: '' },
    { ...machine, clients: [] },
    { ...machine, clients: [...machine.clients, ...machine.clients] },
  ]) {
    expect(() => application({ issuer: ISSUER, machine: invalid })).toThrow(/tokens.machine/v);
  }
});

it('knows a bound machine for one, whatever the project maps', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const principal = (claims: Claims): TokenPrincipal => ({
    actorId: String(claims.sub),
    clientId: String(claims.client_id),
    organizationId: 'org_1',
    actorKind: 'service',
    scopes: [RECORDS_READ],
    credential: 'session',
  });
  const readStatus = async (credentials: readonly Credential[]) => {
    const app = application({ issuer: ISSUER, machine, principal }, ['user', 'service'], credentials);
    return (await call(await accessToken(machineClaims), createHttpHandler(app, { basePath: '/api' })))
      .status;
  };
  expect(await readStatus(['machine'])).toBe(200);
  expect(await readStatus(['session'])).toBe(403);
});

it('checks the machine binding before calling project code and caps the mapped grant', async () => {
  const principal = vi.fn(() => ({
    actorId: 'client_worker',
    clientId: 'client_worker',
    organizationId: 'org_1',
    actorKind: 'service' as const,
    scopes: [RECORDS_READ],
  }));
  const dispatch = createHttpHandler(application({ issuer: ISSUER, machine, principal }), {
    basePath: '/api',
  });
  expect((await call(await accessToken({ ...machineClaims, org_id: 'org_2' }), dispatch)).status).toBe(401);
  expect(principal).not.toHaveBeenCalled();
  expect((await call(await accessToken({ ...machineClaims, scope: 'other' }), dispatch)).status).toBe(403);
  expect(principal).toHaveBeenCalledOnce();
});

/** Both dispatchers validate a locally signed token. The resource check stands in for a remote policy. */
it('preserves a user grant across HTTP dispatchers and evaluates feature and resource access at the receiver', async () => {
  const principal = authJwt({ clients: ['client_app'], requireOrganization: true });
  const tokens = { issuer: ISSUER, machine, principal };
  const base = {
    name: 'records',
    namespace: 'records',
    title: 'Records',
    version: '1',
    tokens,
    errors: standardErrors,
  };
  const policy = vi.fn(async (_member: string, _record: string) => true);
  const features = defineFeatures({ features: { READ_RECORDS: 'read-records' }, resolve: fromClaims });
  const records = nube({ ...base, origin: ORIGIN, features });
  const readRecord = defineHandler({
    description: 'Read the first record for this organization.',
    actorKinds: ['user'],
    permissions: [RECORDS_READ],
    requires: features.READ_RECORDS,
    output: { ok: t.Boolean() },
    async handler({ claims, auth, errors }) {
      const member = claims.organization_membership_id;
      if (!auth.userId || auth.organizationId !== 'org_1' || typeof member !== 'string') {
        throw errors.FORBIDDEN();
      }
      const allowed = await policy(member, 'record_1').catch(() => undefined);
      if (allowed === undefined) {
        throw errors.UPSTREAM_UNAVAILABLE();
      }
      if (!allowed) {
        throw errors.FORBIDDEN();
      }
      return { ok: true };
    },
  });
  const target = records
    .mount(bindRoute(records, readRecord, { method: 'GET', path: '/v1/records', name: 'readRecord' }))
    .build();
  const receiver = createHttpHandler(target, { basePath: '/api' });
  const gateway = nube({ ...base, origin: PROXY });
  const forward = defineHandler({
    description: 'Forward the original grant to the receiver.',
    actorKinds: ['user'],
    permissions: [RECORDS_READ],
    output: { status: t.Integer() },
    async handler({ authority }) {
      const reply = await receiver(
        new Request(`${ORIGIN}/api/v1/records`, { headers: { authorization: `Bearer ${authority?.token}` } }),
        {},
      );
      await reply.body?.cancel();
      return { status: reply.status };
    },
  });
  const source = gateway
    .mount(bindRoute(gateway, forward, { method: 'GET', path: '/v1/records', name: 'forwardRecord' }))
    .build();
  const dispatch = createHttpHandler(source, { basePath: '/api' });
  const granted = {
    aud: [`${PROXY}/api`, `${ORIGIN}/api`],
    feature_flags: ['read-records'],
    organization_membership_id: 'om_reader',
  };
  const send = async (changes: Record<string, unknown> = {}) => {
    const token = await accessToken({ ...granted, ...changes });
    const response = await dispatch(
      new Request(`${PROXY}/api/v1/records`, {
        headers: { authorization: `Bearer ${token}`, 'x-organization-membership-id': 'om_spoof' },
      }),
      {},
    );
    expect(response.status).toBe(200);
    const problem = (await response.json()) as { status: number };
    return problem.status;
  };
  expect(await send({ aud: `${PROXY}/api` })).toBe(401);
  expect(await send({ feature_flags: [] })).toBe(403);
  expect(await send({ organization_membership_id: undefined })).toBe(403);
  expect(policy).not.toHaveBeenCalled();
  expect(await send()).toBe(200);
  expect(policy).toHaveBeenCalledWith('om_reader', 'record_1');
  policy.mockResolvedValueOnce(false);
  expect(await send()).toBe(403);
  policy.mockRejectedValueOnce(new Error('offline'));
  expect(await send()).toBe(503);
});
