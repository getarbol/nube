import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import { clerkAuth, organizationFeatures } from '../../src/clerk';
import type { ClerkAuthSettings } from '../../src/clerk';
import { createTokenAuthorization, refusalReason } from '../../src/core/identity/admission';
import type { Claims } from '../../src/core/identity/principal';
/**
 * `clerkAuth`, through the admission every request takes: tokens really signed, against a stand-in for Clerk
 * that answers in the shapes of its Backend API. Each refusal changes one thing of a caller that is otherwise
 * admitted.
 */
import { nowMs } from '../../src/core/internal/clock';
import { createTestIssuer } from '../../src/testing';

const ISSUER = 'https://clerk.example.test';
const ORIGIN = 'https://notebook.example.test';
const API = `${ORIGIN}/api`;
const MCP = `${ORIGIN}/mcp`;
const ANA = 'user_2fakeANAfakeANAfakeANAfake';
const ACME = 'org_2fakeACMEfakeACMEfakeACMEf';
const NOTES_READ = 'notebook:notes:read';
const NOTES_WRITE = 'notebook:notes:write';
const DAY = 86_400;

/** What Clerk holds, which a test changes to say what happened since a credential was issued. */
const initial = () => ({
  membership: {
    object: 'organization_membership',
    id: 'orgmem_1',
    role: 'org:editor',
    permissions: ['org:notes:read', 'org:notes:write', 'org:sys_memberships:read'] as unknown,
    organization: { id: ACME },
    public_user_data: { user_id: ANA, banned: false } as Record<string, unknown>,
  } as Record<string, unknown> | undefined,
  /** What the verification of a token or a key says beside what it names. */
  standing: { revoked: false, expired: false, expiration: null } as Record<string, unknown>,
  keys: {
    ak_acme: { id: 'ak_1', type: 'api_key', subject: ACME, scopes: [NOTES_READ] },
    ak_ana: { id: 'ak_2', type: 'api_key', subject: ANA, scopes: [NOTES_READ] },
    ak_machine: {
      id: 'ak_3',
      type: 'api_key',
      subject: 'mch_2fakeMACHINEfakeMACHINEfake',
      scopes: [NOTES_READ],
    },
  } as Record<string, object>,
  /** The tokens that are no JWT, which only Clerk can read. */
  opaque: {} as Record<string, object>,
  /** The question that answers `status` in place of what Clerk holds, and how many times. */
  down: undefined as string | undefined,
  status: 503,
  times: Number.POSITIVE_INFINITY,
});
let clerk: ReturnType<typeof initial>;
let asked: { path: string; authorization: string | null; version: string | null }[];

const decodeClaims = (token: string): Record<string, unknown> =>
  JSON.parse(
    new TextDecoder().decode(Uint8Array.fromBase64(token.split('.')[1] ?? '', { alphabet: 'base64url' })),
  );

/** What the stand-in answers about an application's token: those of a JWT are its own claims. */
const verification = (token: string): object | undefined => {
  if (token.startsWith('oat_')) {
    return clerk.opaque[token] && { ...clerk.opaque[token], ...clerk.standing };
  }
  const { sub, client_id, org_id, scope, aud } = decodeClaims(token);
  const scopes = String(scope).split(' ');
  return { id: 'oat_1', subject: sub, client_id, org_id, scopes, aud, ...clerk.standing };
};
const answerPath = (path: string, sent: Record<string, string>): object | undefined => {
  if (path === '/v1/oauth_applications/access_tokens/verify') {
    return verification(sent.access_token ?? '');
  }
  if (path === '/v1/api_keys/verify') {
    const key = clerk.keys[sent.secret ?? ''];
    return key && { ...key, ...clerk.standing };
  }
  const memberships = clerk.membership ? [clerk.membership] : [];
  return { data: memberships, total_count: memberships.length };
};

const issuer = createTestIssuer(ISSUER);
beforeEach(() => {
  clerk = initial();
  asked = [];
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const { pathname, search, href } = new URL(request.url);
    if (href === `${ISSUER}/.well-known/jwks.json`) {
      return await issuer.answer(request);
    }
    const { headers } = request;
    asked.push({
      path: `${pathname}${search}`,
      authorization: headers.get('authorization'),
      version: headers.get('clerk-api-version'),
    });
    if (clerk.down && pathname.endsWith(clerk.down) && clerk.times > 0) {
      clerk.times -= 1;
      return new Response('{}', { status: clerk.status });
    }
    const found = answerPath(pathname, JSON.parse((await request.text()) || '{}'));
    return found ? Response.json(found) : Response.json({ errors: [] }, { status: 404 });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const now = () => Math.floor(nowMs() / 1000);
/** A person's session, as Clerk signs one: a minute, and no mark of OAuth in its header. */
const session = (changes: Claims = {}) =>
  issuer.sign(
    {
      azp: ORIGIN,
      exp: now() + 60,
      fea: 'o:notes',
      fva: [1, -1],
      nbf: now() - 10,
      o: { id: ACME, slg: 'acme', rol: 'editor', per: 'read,write', fpm: '3' },
      pla: 'o:free_org',
      sid: 'sess_2fakeSESSIONfakeSESSIONfak',
      sts: 'active',
      sub: ANA,
      v: 2,
      ...changes,
    },
    { typ: 'JWT' },
  );
/** The token of an application a person allowed, which lives a day. */
const consentClaims = {
  aud: MCP,
  client_id: 'client_CHAT',
  org_id: ACME,
  scope: `${NOTES_READ} user:org:read offline_access`,
  sub: ANA,
};
const consent = (changes: Claims = {}) => issuer.sign({ ...consentClaims, exp: now() + DAY, ...changes });

const env = { CLERK_SECRET_KEY: 'sk_live_invented' };
type Settings = (bindings: typeof env) => ClerkAuthSettings;
const everyone: Settings = ({ CLERK_SECRET_KEY }) => ({
  secretKey: CLERK_SECRET_KEY,
  sessions: {},
  connect: {},
});
/** The settings of `everyone`, but for some of them. */
const but =
  (changes: Partial<ClerkAuthSettings>): Settings =>
  (bindings) => ({ ...everyone(bindings), ...changes });

interface Call {
  surface?: 'http' | 'mcp';
  scope?: false | string;
  settings?: Settings;
  origin?: string;
  policy?: ReturnType<typeof clerkAuth<typeof env>>;
  scopes?: string[];
}
/** What admission answers a credential: the caller, or the code and the reason the log would hold. */
const admission = async (
  token: string,
  {
    surface = 'http',
    scope = false,
    settings = everyone,
    origin = ORIGIN,
    policy = clerkAuth<typeof env>(settings),
    scopes = [NOTES_READ, NOTES_WRITE],
  }: Call = {},
) => {
  const authorize = createTokenAuthorization<typeof env>({ issuer: ISSUER, ...policy }, undefined, {
    basePath: '/api',
    others: [],
  });
  const request = new Request(`${origin}/${surface === 'mcp' ? 'mcp' : 'api/v1/notes'}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const admitted = await authorize(request, { scope }, { env, request, surface, applicationScopes: scopes });
  return admitted.ok
    ? admitted.value
    : [admitted.error.code, refusalReason(admitted.error)].filter(Boolean).join(' ');
};
/** What the log of a deployed Worker says of a mistake. */
const logged = () => String(vi.mocked(console.error).mock.lastCall?.[0]);

describe('a session', () => {
  it('is its person in the active organization, with what its role grants, without asking Clerk', async () => {
    expect(await admission(session())).toMatchObject({
      actorId: ANA,
      actorKind: 'user',
      organizationId: ACME,
      scopes: [NOTES_READ, NOTES_WRITE],
      clientId: ORIGIN,
      credential: 'session',
      claims: { org_id: ACME, sid: 'sess_2fakeSESSIONfakeSESSIONfak' },
    });
    expect(asked).toEqual([]);
  });

  it.each<[rule: string, change: Claims, reason: string]>([
    ["a machine's token is no session", { sub: 'mch_2fakeMACHINEfakeMACHINEfake', aud: API }, 'sub'],
    ['an ID token is no session', { sid: undefined, v: undefined, aud: 'client_APP' }, 'sid'],
    ["a JWT template's token is no session", { sid: undefined, v: undefined, aud: API }, 'sid'],
    ['only version 2 of the claims is read', { v: undefined, o: undefined, org_id: ACME }, 'v'],
    ['a session lives a minute', { exp: Math.floor(nowMs() / 1000) + 3600 }, 'lifetime'],
    ['a session says when it was issued', { iat: undefined }, 'lifetime'],
    ['nobody acts in place of a person', { act: { iss: ISSUER, sub: 'user_STAFF' } }, 'act'],
    ['an AI agent is not the person', { agt: { id: 'agent_1' } }, 'agt'],
    ['a session with a task pending is not signed in yet', { sts: 'pending' }, 'sts'],
    ['a page of another origin brings none', { azp: 'https://elsewhere.example.net' }, 'azp'],
    ['an origin is compared whole', { azp: `${ORIGIN}.example.net` }, 'azp'],
    ['a session says which page asked for it', { azp: undefined }, 'azp'],
    ['a session of another resource stays there', { aud: 'https://laboratory.example.test/api' }, 'aud'],
    ['a person acts in one organization', { o: undefined }, 'o'],
    ['an organization is named as Clerk names it', { o: { id: '../acme' } }, 'o'],
  ])('%s', async (_rule, change, reason) => {
    expect(await admission(session(change))).toBe(`UNAUTHORIZED ${reason}`);
    expect(asked).toEqual([]);
  });

  it('opens the HTTP API alone, and only when the settings admit sessions', async () => {
    expect(await admission(session(), { surface: 'mcp' })).toBe('UNAUTHORIZED aud');
    expect(await admission(session({ aud: MCP }), { surface: 'mcp' })).toBe('UNAUTHORIZED aud');
    const settings: Settings = () => ({ secretKey: 'sk_live_invented', connect: {} });
    expect(await admission(session(), { settings })).toBe('UNAUTHORIZED sessions');
  });

  it('may name this resource, when the instance adds an audience, and no status, when it has no tasks', async () => {
    expect(await admission(session({ aud: [API, 'other'], sts: undefined }))).toMatchObject({ actorId: ANA });
  });

  it('comes from the origin a Preview or vp dev is reached at, or from one the settings add', async () => {
    for (const origin of ['https://feature-x-notebook.acme.workers.example', 'http://localhost:5173']) {
      expect(await admission(session({ azp: origin }), { origin })).toMatchObject({ actorId: ANA });
    }
    const app = session({ azp: 'https://app.example.com' });
    expect(await admission(app)).toBe('UNAUTHORIZED azp');
    const settings = but({ sessions: { origins: ['https://app.example.com'] } });
    expect(await admission(app, { settings })).toMatchObject({ actorId: ANA });
  });

  it('is refused by its signature, its issuer and its expiry before anything else', async () => {
    const stranger = createTestIssuer('https://clerk.other.test');
    expect(await admission(stranger.sign({ iss: ISSUER, sub: ANA }))).toBe('UNAUTHORIZED signature');
    expect(await admission(stranger.sign({ sub: ANA }))).toBe('UNAUTHORIZED iss');
    expect(await admission(session({ exp: now() - 1 }))).toBe('UNAUTHORIZED exp');
  });
});

describe('the permissions of a session', () => {
  const actions = Array.from({ length: 40 }, (_, index) => `p${index}`);
  const scopes = [
    ...actions.map((action) => `notebook:notes:${action}`),
    'notebook:labs:read',
    'notebook:labs:write',
    'notebook:care-plans:send-reminder',
    'notebook:tasks:read:own',
    'directory:members:read',
    NOTES_READ,
    NOTES_WRITE,
  ];
  const holding = async (fea: string, per: string, fpm: string) => {
    const caller = await admission(session({ fea, o: { id: ACME, per, fpm } }), { scopes });
    return typeof caller === 'object' ? caller.scopes : caller;
  };

  it.each<[rule: string, claims: [fea: string, per: string, fpm: string], granted: string[]]>([
    ['the lowest bit is the first action', ['o:notes', actions.join(','), '1'], ['notebook:notes:p0']],
    [
      'a role has as many as it needs',
      ['o:notes', actions.join(','), String(2 ** 39)],
      ['notebook:notes:p39'],
    ],
    [
      'numbers follow the features of the organization, whoever else has them',
      ['u:beta,o:labs,ou:notes', 'read,write', '1,3'],
      ['notebook:labs:read', NOTES_READ, NOTES_WRITE],
    ],
    [
      'an underscore is a hyphen',
      ['o:care_plans', 'send_reminder', '1'],
      ['notebook:care-plans:send-reminder'],
    ],
    ['a hyphen is itself', ['o:care-plans', 'send-reminder', '1'], ['notebook:care-plans:send-reminder']],
    ['a scope of four parts joins the last', ['o:tasks', 'read_own', '1'], ['notebook:tasks:read:own']],
    ['a permission names no service', ['o:members', 'read', '1'], ['directory:members:read']],
    ['a role may have none', ['o:notes', '', ''], []],
    ['what the service declares nowhere is no scope', ['o:payroll', 'read', '1'], []],
  ])('%s', async (_rule, claims, granted) => {
    expect(await holding(...claims)).toEqual(granted);
  });

  it.each(['1,1', '0x1', '-1'])('are never fewer nor others when they cannot be read: %s', async (fpm) => {
    expect(await holding('o:notes', 'read', fpm)).toBe('UPSTREAM_UNAVAILABLE');
    expect(logged()).toContain('A Clerk session lists its permissions in a way clerkAuth cannot read.');
  });

  it('tell scopes apart, so two that are one permission grant nobody anything', async () => {
    const alike = ['notebook:members:read', 'directory:members:read'];
    expect(await admission(session(), { scopes: alike })).toBe('UPSTREAM_UNAVAILABLE');
    expect(logged()).toBe(
      'ProjectError: clerkAuth: notebook:members:read and directory:members:read are one Clerk permission, org:members:read. Name the resource of one otherwise.',
    );
  });
});

describe('the token of an application a person allowed', () => {
  it('is its person, with what both the consent and their role grant now', async () => {
    expect(await admission(consent(), { surface: 'mcp' })).toMatchObject({
      actorId: ANA,
      actorKind: 'user',
      organizationId: ACME,
      scopes: [NOTES_READ],
      clientId: 'client_CHAT',
      credential: 'consent',
    });
    const [first, ...others] = asked.toSorted((left, right) => left.path.localeCompare(right.path));
    expect(first).toEqual({
      path: '/v1/oauth_applications/access_tokens/verify',
      authorization: 'Bearer sk_live_invented',
      version: '2026-11-18',
    });
    expect(others.map(({ path }) => path)).toEqual([`/v1/organizations/${ACME}/memberships?user_id=${ANA}`]);
  });

  it.each<[rule: string, change: Claims, reason: string]>([
    ['a token of another service stays there', { aud: 'https://laboratory.example.test/mcp' }, 'aud'],
    ['a token names its resource', { aud: undefined }, 'aud'],
    ['a token of the HTTP API opens no MCP', { aud: API }, 'aud'],
    ['a person acts in one organization', { org_id: undefined }, 'org_id'],
    ['a token names its application', { client_id: undefined }, 'client_id'],
    ['an exchanged token is of whom it was exchanged for', { act: { iss: ISSUER, sub: 'client_B' } }, 'act'],
    ['a person is one of the instance', { sub: 'auth0|1' }, 'sub'],
  ])('%s', async (_rule, change, reason) => {
    expect(await admission(consent(change), { surface: 'mcp' })).toBe(`UNAUTHORIZED ${reason}`);
    expect(asked).toEqual([]);
  });

  it.each<[rule: string, change: () => void, reason: string]>([
    ['a revoked consent stops at once', () => (clerk.standing.revoked = true), 'revoked'],
    [
      'Clerk answers about the token it is asked about',
      () => (clerk.standing.client_id = 'client_B'),
      'revoked',
    ],
    ['Clerk may say it expired', () => (clerk.standing = { active: false }), 'revoked'],
    ['whoever left the organization is out', () => (clerk.membership = undefined), 'membership'],
    [
      'a membership is of the person it names',
      () => (clerk.membership = { ...clerk.membership, public_user_data: { user_id: 'user_2fakeBEN' } }),
      'membership',
    ],
    [
      'a membership is of the organization it names',
      () => (clerk.membership = { ...clerk.membership, organization: { id: 'org_2fakeOTHER' } }),
      'membership',
    ],
    [
      'a banned person is out',
      () => (clerk.membership = { ...clerk.membership, public_user_data: { user_id: ANA, banned: true } }),
      'membership',
    ],
    [
      'a person their directory removed is out',
      () =>
        (clerk.membership = { ...clerk.membership, public_user_data: { user_id: ANA, deprovisioned: true } }),
      'membership',
    ],
  ])('%s', async (_rule, change, reason) => {
    change();
    expect(await admission(consent(), { surface: 'mcp' })).toBe(`UNAUTHORIZED ${reason}`);
  });

  it('keeps no scope the role lost', async () => {
    clerk.membership = { ...clerk.membership, permissions: [] };
    expect(await admission(consent(), { surface: 'mcp', scope: NOTES_READ })).toBe('FORBIDDEN scope');
  });

  it('opens the HTTP API for its own audience, to the applications the settings list', async () => {
    const token = consent({ aud: API });
    expect(await admission(token)).toMatchObject({ actorId: ANA });
    const settings = but({ connect: { clients: ['client_CHAT'] } });
    expect(await admission(token, { settings })).toMatchObject({ actorId: ANA });
    const others = but({ connect: { clients: ['client_OTHER'] } });
    expect(await admission(token, { settings: others })).toBe('UNAUTHORIZED client_id');
    expect(await admission(consent(), { settings: others, surface: 'mcp' })).toMatchObject({ actorId: ANA });
  });

  it('is refused when the settings admit no application', async () => {
    clerk.opaque.oat_1 = { subject: ANA };
    const settings: Settings = () => ({ secretKey: 'sk_live_invented', sessions: {} });
    expect(await admission(consent(), { settings, surface: 'mcp' })).toBe('UNAUTHORIZED connect');
    expect(await admission('oat_1', { settings, surface: 'mcp' })).toBe('UNAUTHORIZED connect');
    expect(asked).toEqual([]);
  });

  it('may be opaque, and is then what Clerk says it is', async () => {
    const { sub: subject, scope, aud, client_id, org_id } = consentClaims;
    const token = { subject, client_id, org_id, scopes: scope.split(' ') };
    clerk.opaque = { oat_mcp: { ...token, aud: [aud] }, oat_api: { ...token, aud: [API] } };
    expect(await admission('oat_mcp', { surface: 'mcp' })).toMatchObject({
      actorId: ANA,
      organizationId: ACME,
      scopes: [NOTES_READ],
      credential: 'consent',
    });
    expect(await admission('oat_api', { surface: 'mcp' })).toBe('UNAUTHORIZED aud');
    expect(await admission('oat_unknown', { surface: 'mcp' })).toBe('UNAUTHORIZED revoked');
    clerk.membership = undefined;
    expect(await admission('oat_mcp', { surface: 'mcp' })).toBe('UNAUTHORIZED membership');
  });

  it('is still checked for its surface when the answer about it was kept', async () => {
    const { sub: subject, scope, client_id, org_id } = consentClaims;
    clerk.opaque.oat_1 = { subject, client_id, org_id, scopes: scope.split(' '), aud: [MCP] };
    const policy = clerkAuth<typeof env>(but({ cacheTtlMs: 60_000 }));
    expect(await admission('oat_1', { surface: 'mcp', policy })).toMatchObject({ actorId: ANA });
    expect(await admission('oat_1', { surface: 'http', policy })).toBe('UNAUTHORIZED aud');
    expect(asked).toHaveLength(2);
  });
});

describe('an API key', () => {
  it('is its organization, with the scopes it was created with', async () => {
    clerk.standing.expiration = (now() + DAY) * 1000;
    expect(await admission('ak_acme', { surface: 'mcp' })).toEqual({
      actorId: ACME,
      actorKind: 'service',
      organizationId: ACME,
      scopes: [NOTES_READ],
      clientId: 'ak_1',
      credential: 'api_key',
      claims: { exp: now() + DAY },
    });
    expect(asked.map(({ path }) => path)).toEqual(['/v1/api_keys/verify']);
  });

  it.each([
    ['ak_unknown', 'revoked'],
    ['ak_ana', 'subject'],
    ['ak_machine', 'subject'],
  ])('names an organization Clerk knows: %s does not', async (key, reason) => {
    expect(await admission(key)).toBe(`UNAUTHORIZED ${reason}`);
  });

  it('stops once it is revoked or expired', async () => {
    clerk.standing.revoked = true;
    expect(await admission('ak_acme')).toBe('UNAUTHORIZED revoked');
    clerk.standing = { revoked: false, expired: true };
    expect(await admission('ak_acme')).toBe('UNAUTHORIZED revoked');
  });

  it.each(['mt_machine', 'sk_live_leaked', 'ghp_other', 'ak_', 'ak_%C3%B1'])(
    'never leaves the Worker when it is none of Clerk: %s',
    async (credential) => {
      expect(await admission(credential)).toBe('UNAUTHORIZED opaque');
      expect(asked).toEqual([]);
    },
  );
});

describe('what Clerk does not answer', () => {
  it.each([
    ['access_tokens/verify', 503],
    ['memberships', 503],
    ['memberships', 429],
    ['access_tokens/verify', 401],
    ['access_tokens/verify', 400],
  ])('refuses nobody and admits nobody: %s answers %i', async (down, status) => {
    Object.assign(clerk, { down, status });
    expect(await admission(consent(), { surface: 'mcp' })).toBe('UPSTREAM_UNAVAILABLE');
    expect(logged()).toContain(`api.clerk.com answered ${status}.`);
  });

  it('is asked once more when Clerk is out of reach', async () => {
    Object.assign(clerk, { down: 'api_keys/verify', times: 1 });
    expect(await admission('ak_acme')).toMatchObject({ actorId: ACME });
    expect(asked).toHaveLength(2);
  });

  it.each<[left: string, change: () => void, said: string]>([
    [
      'whether it was revoked',
      () => (clerk.standing = { expired: false }),
      'The service answered no decision.',
    ],
    ['whether it expired', () => (clerk.standing = { revoked: false }), 'The service answered no decision.'],
    [
      'the permissions of a member',
      () => (clerk.membership = { ...clerk.membership, permissions: 'org:notes:read' }),
      'Clerk answered no list of names.',
    ],
  ])('decides nothing when it leaves out %s', async (_left, change, said) => {
    change();
    expect(await admission(consent(), { surface: 'mcp' })).toBe('UPSTREAM_UNAVAILABLE');
    expect(logged()).toBe(`ProjectError: ${said}`);
  });
});

describe('settings', () => {
  it.each<[mistake: string, changes: Partial<ClerkAuthSettings>, said: string]>([
    [
      'an origin with a slash',
      { sessions: { origins: ['https://app.example.com/'] } },
      'sessions.origins takes origins as a browser writes them, without a path, such as https://app.example.com.',
    ],
    [
      'an origin over HTTP',
      { sessions: { origins: ['http://app.example.com'] } },
      'sessions.origins takes origins as a browser writes them, without a path, such as https://app.example.com.',
    ],
    [
      'an empty client',
      { connect: { clients: [''] } },
      'connect.clients takes the client ids of the applications the HTTP API admits.',
    ],
    [
      'clients that the environment does not have',
      { connect: { clients: undefined as never } },
      'connect.clients takes the client ids of the applications the HTTP API admits.',
    ],
    [
      'a publishable key',
      { secretKey: 'pk_live_invented' },
      'secretKey takes the secret key of the instance, sk_…, never its publishable key or the key of a machine.',
    ],
    [
      'the key of another instance',
      { secretKey: 'sk_test_invented' },
      'secretKey and tokens.issuer are of two Clerk instances, one of development and one of production.',
    ],
    ['no key', { secretKey: '' }, 'secretKey answered no secret.'],
    [
      'too long a wait for a revocation',
      { cacheTtlMs: 300_001 },
      'cacheTtlMs takes whole milliseconds, from 0 to 300000.',
    ],
  ])('refuse %s, and the log of a deployed Worker says what to write', async (_mistake, changes, said) => {
    expect(await admission('ak_acme', { settings: but(changes) })).toBe('UPSTREAM_UNAVAILABLE');
    expect(logged()).toBe(`ProjectError: clerkAuth: ${said}`);
    expect(asked).toEqual([]);
  });

  it('are those clerkAuth declares and no other, for the compiler and for a call', async () => {
    const secretKey = 'sk_live_invented';
    const context = {
      env,
      request: new Request(API),
      surface: 'http' as const,
      applicationScopes: [],
      expected: { issuer: ISSUER, audience: [API] },
    };
    const chosen = clerkAuth((own: typeof env) =>
      own.CLERK_SECRET_KEY
        ? { secretKey, sessions: { origins: ['https://app.example.com'] } }
        : { secretKey },
    );
    expect(await chosen.apiKey('ak_acme', context)).toMatchObject({ actorId: ACME });
    const misspelled = [
      // @ts-expect-error -- it is called sessions.
      clerkAuth(() => ({ secretKey, session: {} })),
      // @ts-expect-error -- it is called origins.
      clerkAuth(() => ({ secretKey, sessions: { origin: 'https://app.example.com' } })),
      // @ts-expect-error -- WorkOS asks for it, and Clerk needs none.
      clerkAuth(() => ({ secretKey, connect: { introspection: {} } })),
    ];
    const refusals = await Promise.allSettled(misspelled.map((auth) => auth.apiKey('ak_acme', context)));
    expect(refusals.map((refusal) => refusal.status === 'rejected' && String(refusal.reason))).toEqual([
      'ProjectError: clerkAuth does not take session. It takes secretKey, sessions, connect, cacheTtlMs.',
      'ProjectError: clerkAuth: sessions does not take origin. It takes origins.',
      'ProjectError: clerkAuth: connect does not take introspection. It takes clients.',
    ]);
  });

  it('keep an answer only for as long as they say a revocation may wait', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'Temporal'] });
    const policy = clerkAuth<typeof env>(but({ cacheTtlMs: 60_000 }));
    await admission('ak_acme', { policy });
    clerk.standing.revoked = true;
    expect(await admission('ak_acme', { policy })).toMatchObject({ actorId: ACME });
    expect(asked).toHaveLength(1);
    vi.setSystemTime(nowMs() + 60_001);
    expect(await admission('ak_acme', { policy })).toBe('UNAUTHORIZED revoked');
  });
});

it('asks clients for the scope that names an organization', () => {
  expect(clerkAuth<typeof env>(everyone).issuerScopes).toEqual(['user:org:read']);
});

it('names the features of the organization, and not those of the person alone', () => {
  expect(organizationFeatures({ fea: 'u:beta,o:labs,ou:notes,uo:tasks' })).toEqual([
    'labs',
    'notes',
    'tasks',
  ]);
  expect(organizationFeatures({})).toEqual([]);
});
