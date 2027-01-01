import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

/**
 * `auth0Auth`, through the admission every request takes: tokens really signed, as Auth0's two profiles write
 * them. Each refusal changes one claim of a caller that is otherwise admitted.
 */
import { CompactEncrypt, generateKeyPair, SignJWT } from 'jose';

import { auth0Auth } from '../../src/auth0';
import type { Auth0AuthSettings } from '../../src/auth0';
import { createTokenAuthorization, refusalReason } from '../../src/core/identity/admission';
import type { Claims } from '../../src/core/identity/principal';
import { createTestIssuer } from '../../src/testing';

const ISSUER = 'https://auth.example.test/';
const API = 'https://notes.example.test/api';
const MCP = 'https://notes.example.test/mcp';
const USERINFO = 'https://auth.example.test/userinfo';
const NOTES_READ = 'notes:notes:read';
const NOTES_WRITE = 'notes:notes:write';
const env = { AUTH0_CLIENT_ID: 'SPA0123456789' };
type Env = typeof env;

const issuer = createTestIssuer(ISSUER);
let logged: string[];
beforeEach(() => {
  logged = [];
  vi.spyOn(console, 'error').mockImplementation((...line: unknown[]) => {
    logged.push(line.map((part) => (part instanceof Error ? part.message : JSON.stringify(part))).join(' '));
  });
  vi.stubGlobal('fetch', issuer.fetch());
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** What a request with this bearer is admitted as, or the code and the reason it is refused with. */
const admission = async (
  bearer: string,
  {
    surface = 'http' as 'http' | 'mcp',
    changes = {} as Partial<Auth0AuthSettings>,
    scope = false as false | string,
  } = {},
) => {
  const settings = { sessions: { clients: [env.AUTH0_CLIENT_ID] }, connect: {}, ...changes };
  const authorize = createTokenAuthorization<Env>(
    { issuer: ISSUER, ...auth0Auth<Env>(() => settings) },
    undefined,
    { basePath: '/api', others: [] },
  );
  const request = new Request(surface === 'mcp' ? MCP : `${API}/v1/notes`, {
    headers: { authorization: `Bearer ${bearer}` },
  });
  const outcome = await authorize(
    request,
    { scope },
    { env, request, surface, applicationScopes: [NOTES_READ, NOTES_WRITE] },
  );
  return outcome.ok ? outcome.value : `${outcome.error.code} ${refusalReason(outcome.error)}`;
};

/** Ana at the web app, as the RFC 9068 profile writes her token. */
const session: Claims = {
  sub: 'auth0|64f0c0ffee',
  client_id: env.AUTH0_CLIENT_ID,
  aud: [API, USERINFO],
  org_id: 'org_ACME',
  jti: 'token-1',
  scope: 'openid profile email',
  permissions: [NOTES_READ, NOTES_WRITE],
};
/** Ana at an assistant she allowed, which holds part of what she may do. */
const consent: Claims = { ...session, client_id: 'tpc_ASSISTANT', aud: API, scope: `openid ${NOTES_READ}` };
/** A machine, as Auth0's own profile writes its token. */
const machine: Claims = {
  sub: 'ROBOT0123456789@clients',
  azp: 'ROBOT0123456789',
  gty: 'client-credentials',
  aud: API,
  org_id: 'org_ACME',
  scope: NOTES_READ,
};

describe('callers', () => {
  it('admits a person at your own application with what their roles grant', async () => {
    expect(await admission(issuer.sign(session))).toMatchObject({
      actorId: 'auth0|64f0c0ffee',
      actorKind: 'user',
      organizationId: 'org_ACME',
      clientId: env.AUTH0_CLIENT_ID,
      credential: 'session',
      scopes: [NOTES_READ, NOTES_WRITE],
      claims: { jti: 'token-1' },
    });
  });

  it('reads both token profiles alike', async () => {
    const { client_id: azp, ...rest } = session;
    expect(await admission(issuer.sign({ ...rest, azp }, { typ: 'JWT' }))).toMatchObject({
      credential: 'session',
      scopes: [NOTES_READ, NOTES_WRITE],
    });
    const robot = {
      actorKind: 'service',
      actorId: 'ROBOT0123456789',
      credential: 'machine',
      scopes: [NOTES_READ],
    };
    expect(await admission(issuer.sign(machine, { typ: 'JWT' }))).toMatchObject(robot);
    const { azp: client_id, gty: _, ...standard } = machine;
    expect(await admission(issuer.sign({ ...standard, client_id }))).toMatchObject(robot);
    // With agent subject claims on, the suffix is gone.
    const agentic = { ...standard, client_id, sub: client_id, sub_profile: 'service' };
    expect(await admission(issuer.sign(agentic))).toMatchObject(robot);
  });

  it('gives an application no more than the person allowed it, nor than their roles grant', async () => {
    const allowed = { credential: 'consent', scopes: [NOTES_READ] };
    expect(await admission(issuer.sign(consent))).toMatchObject(allowed);
    const described = { ...consent, client_id: 'https://assistant.example.test/client.json' };
    expect(await admission(issuer.sign(described))).toMatchObject(allowed);
    const greedy = { ...consent, scope: `${NOTES_READ} ${NOTES_WRITE}`, permissions: [NOTES_READ] };
    expect(await admission(issuer.sign(greedy))).toMatchObject(allowed);
    expect(await admission(issuer.sign({ ...consent, aud: MCP }), { surface: 'mcp' })).toMatchObject(allowed);
  });

  it('takes your own application for one like any other over MCP, or when the settings do not list it', async () => {
    const own = { ...session, scope: NOTES_READ };
    const allowed = { credential: 'consent', scopes: [NOTES_READ] };
    expect(await admission(issuer.sign({ ...own, aud: MCP }), { surface: 'mcp' })).toMatchObject(allowed);
    const changes = { sessions: { clients: ['ANOTHER'] } };
    expect(await admission(issuer.sign(own), { changes })).toMatchObject(allowed);
  });

  it('holds the HTTP API to the applications listed, and MCP to none', async () => {
    const changes = { connect: { clients: ['tpc_OTHER'] } };
    expect(await admission(issuer.sign(consent), { changes })).toBe('UNAUTHORIZED client_id');
    expect(await admission(issuer.sign({ ...consent, aud: MCP }), { changes, surface: 'mcp' })).toMatchObject(
      { credential: 'consent' },
    );
  });

  it('refuses the people of an application, and nobody else, without connect', async () => {
    const changes = { connect: undefined } as never;
    expect(await admission(issuer.sign(consent), { changes })).toBe('UNAUTHORIZED connect');
    expect(await admission(issuer.sign({ ...session, aud: MCP }), { changes, surface: 'mcp' })).toBe(
      'UNAUTHORIZED connect',
    );
    expect(await admission(issuer.sign(session), { changes })).toMatchObject({ credential: 'session' });
    expect(await admission(issuer.sign(machine), { changes })).toMatchObject({ credential: 'machine' });
  });

  it('grants a person nothing without permissions, whatever the scope says', async () => {
    const open = { permissions: undefined, scope: `${NOTES_READ} ${NOTES_WRITE}` };
    expect(await admission(issuer.sign({ ...session, ...open }), { scope: NOTES_READ })).toBe(
      'FORBIDDEN scope',
    );
    expect(await admission(issuer.sign({ ...consent, ...open }), { scope: NOTES_READ })).toBe(
      'FORBIDDEN scope',
    );
  });

  it('admits every caller to the one organization a service states', async () => {
    const changes = { organizationId: 'acme' };
    const alone = { organizationId: 'acme' };
    expect(await admission(issuer.sign({ ...session, org_id: undefined }), { changes })).toMatchObject(alone);
    expect(await admission(issuer.sign({ ...machine, org_id: undefined }), { changes })).toMatchObject(alone);
    expect(await admission(issuer.sign(session), { changes })).toBe('UNAUTHORIZED org_id');
  });
});

describe('a machine whose plan names no organization', () => {
  const SIGNED = 'https://notes.example.test/organization';
  const auth0 = auth0Auth<Env>(() => ({}));
  const authorize = createTokenAuthorization<Env>(
    {
      issuer: ISSUER,
      principal: (claims, context) =>
        auth0.principal({ ...claims, org_id: claims.org_id ?? claims[SIGNED] }, context),
    },
    undefined,
    { basePath: '/api', others: [] },
  );
  const readOrganization = async (claims: Claims) => {
    const headers = { authorization: `Bearer ${issuer.sign({ ...machine, org_id: undefined, ...claims })}` };
    const request = new Request(`${API}/v1/notes`, { headers });
    const outcome = await authorize(
      request,
      { scope: false },
      { env, request, surface: 'http', applicationScopes: [] },
    );
    return outcome.ok ? outcome.value.organizationId : refusalReason(outcome.error);
  };

  it('acts in the one an Action of the tenant signed, or in none', async () => {
    expect(await readOrganization({ [SIGNED]: 'org_ACME' })).toBe('org_ACME');
    expect(await readOrganization({ [SIGNED]: 'org_OTHER', org_id: 'org_ACME' })).toBe('org_ACME');
    expect(await readOrganization({ [SIGNED]: 'acme' })).toBe('org_id');
    expect(await readOrganization({})).toBe('org_id');
  });
});

describe('refusals', () => {
  it.each<[string, Claims, string]>([
    ['another audience', { aud: 'https://other.example.test/api' }, 'aud'],
    ['the user-info audience alone', { aud: USERINFO }, 'aud'],
    ['a token for MCP at the API', { aud: MCP }, 'aud'],
    ['another tenant', { iss: 'https://other.example.test/' }, 'iss'],
    ['an expired token', { exp: 1_700_000_000 }, 'exp'],
    ['no subject', { sub: undefined }, 'sub'],
    ['no client', { client_id: undefined }, 'client_id'],
    ['no organization', { org_id: undefined }, 'org_id'],
    ['the name of an organization', { org_id: 'acme' }, 'org_id'],
    ['a visitor', { sub: 'anon@1234-5678-90', permissions: undefined }, 'sub'],
    ['an agent of its own', { sub: 'agt_1a2b3c', sub_profile: 'ai_agent' }, 'sub'],
    ['an agent whose id looks like a person', { sub: 'auth0|agent', sub_profile: 'ai_agent' }, 'sub_profile'],
    ['who acts for a person', { act: { sub: 'agt_1a2b3c' } }, 'act'],
    ['a token bound to a key', { cnf: { jkt: 'thumbprint' } }, 'cnf'],
  ])('refuses %s, and the log says why', async (_, change, reason) => {
    expect(await admission(issuer.sign({ ...session, ...change }))).toBe(`UNAUTHORIZED ${reason}`);
  });

  it('refuses an agent that calls for itself, whose id is written like a person', async () => {
    const agent: Claims = { ...machine, sub: 'vendor|assistant', permissions: [NOTES_READ] };
    expect(await admission(issuer.sign(agent, { typ: 'JWT' }))).toBe('UNAUTHORIZED gty');
    // How the RFC 9068 profile says the same, once the API asks for the claims of agents.
    const { azp: client_id, gty: _, ...standard } = agent;
    const said = { ...standard, client_id, sub_profile: 'ai_agent' };
    expect(await admission(issuer.sign(said))).toBe('UNAUTHORIZED sub_profile');
    // A person's token says how it was renewed there.
    expect(await admission(issuer.sign({ ...session, gty: 'refresh_token' }))).toMatchObject({
      actorKind: 'user',
    });
  });

  it('refuses a machine that acts for a person or says it is one', async () => {
    expect(await admission(issuer.sign({ ...machine, act: { sub: 'x' } }))).toBe('UNAUTHORIZED act');
    expect(await admission(issuer.sign({ ...machine, sub_profile: 'user' }))).toBe(
      'UNAUTHORIZED sub_profile',
    );
  });

  it('refuses a shared secret, an opaque token and an encrypted one', async () => {
    const symmetric = await new SignJWT({ ...session, iss: ISSUER, exp: 9_999_999_999 })
      .setProtectedHeader({ alg: 'HS256', kid: 'test-key' })
      .sign(new TextEncoder().encode('a shared secret of thirty-two bytes!'));
    expect(await admission(symmetric)).toBe('UNAUTHORIZED signature');
    expect(await admission('opaque-user-info-token')).toBe('UNAUTHORIZED opaque');
    const { publicKey } = await generateKeyPair('RSA-OAEP-256');
    const encrypted = await new CompactEncrypt(new TextEncoder().encode(issuer.sign(session)))
      .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM', cty: 'JWT' })
      .encrypt(publicKey);
    expect(await admission(encrypted)).toBe('UNAUTHORIZED opaque');
  });

  // The compiler refuses the ones it can see, which a cast lets through.
  it.each<[object, string]>([
    [{ sessions: { clients: [] } }, 'sessions.clients takes the client ids of your own'],
    [{ sessions: {} }, 'sessions.clients takes the client ids of your own'],
    [{ sessions: { clients: [undefined] } }, 'sessions.clients takes the client ids of your own'],
    [{ sessions: { clients: ['tpc_ASSISTANT'] } }, 'is a third party'],
    [{ sessions: { clients: ['https://assistant.example.test/client.json'] } }, 'is a third party'],
    [{ sessions: { clients: ['A'], origins: [] } }, 'auth0Auth: sessions does not take origins'],
    [{ connect: { clients: [''] } }, 'connect.clients takes the client ids'],
    [{ connect: { clients: undefined } }, 'connect.clients takes the client ids'],
    [{ connect: { introspection: {} } }, 'auth0Auth: connect does not take introspection'],
    [{ secretKey: 'x' }, 'auth0Auth does not take secretKey'],
  ])('admits nobody by the settings %j, and says what to correct', async (changes, why) => {
    expect(await admission(issuer.sign(session), { changes })).toBe('UNAUTHORIZED caller');
    expect(logged.join('\n')).toContain(why);
  });
});
