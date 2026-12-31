import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'bun:test';

/**
 * `workosAuth`, through the admission every request takes: tokens really signed, against a stand-in for
 * WorkOS that answers in the shapes of its API. Each refusal changes one thing of a caller that is otherwise
 * admitted.
 */
import { exportJWK, generateKeyPair, SignJWT } from 'jose';

import { createTokenAuthorization, refusalReason } from '../../src/core/identity/admission';
import { pageOf } from '../../src/testing/workos';
import { workosAuth } from '../../src/workos';
import type { WorkosAuthSettings } from '../../src/workos';

const AUTHKIT = 'https://auth.example.test';
const SESSIONS = 'https://api.workos.com/user_management/client_environment';
const API = 'https://notes.example.test/api';
const MCP = 'https://notes.example.test/mcp';
const NOTES_READ = 'notes:notes:read';
const NOTES_WRITE = 'notes:notes:write';
const HOUR = 3600;

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
let signer: Keys;
let stranger: Keys;
let jwks: { keys: object[] };
beforeAll(async () => {
  signer = await generateKeyPair('RS256');
  stranger = await generateKeyPair('RS256');
  jwks = { keys: [{ ...(await exportJWK(signer.publicKey)), kid: 'key-1', alg: 'RS256', use: 'sig' }] };
});

/** What WorkOS holds, which a test changes to say what happened since a credential was issued. */
const initial = () => ({
  membership: {
    id: 'om_ANA',
    user_id: 'user_ANA',
    organization_id: 'org_ACME',
    status: 'active',
    role: { slug: 'member' },
  } as Record<string, unknown>,
  roles: [
    { slug: 'member', resource_type_slug: 'organization', permissions: [NOTES_READ] },
    { slug: 'editor', resource_type_slug: 'organization', permissions: [NOTES_READ, NOTES_WRITE] },
    // A role of one resource never grants anything in the whole organization.
    { slug: 'member', resource_type_slug: 'project', permissions: ['notes:notes:delete'] },
  ],
  assignments: [] as object[],
  applications: {
    client_ROBOT: {
      application_type: 'm2m',
      client_id: 'client_ROBOT',
      organization_id: 'org_ACME',
      scopes: [NOTES_READ],
    },
  } as Record<string, object>,
  keys: {
    sk_org: { id: 'api_key_1', owner: { type: 'organization', id: 'org_ACME' }, permissions: [NOTES_READ] },
    sk_ana: {
      id: 'api_key_2',
      owner: { type: 'user', id: 'user_ANA', organization_id: 'org_ACME' },
      permissions: [NOTES_READ, NOTES_WRITE],
    },
    sk_old: {
      id: 'api_key_5',
      owner: { type: 'organization', id: 'org_ACME' },
      permissions: [NOTES_READ],
      expires_at: '2020-01-01T00:00:00.000Z',
    },
    sk_odd: {
      id: 'api_key_6',
      owner: { type: 'organization', id: 'org_ACME' },
      permissions: [NOTES_READ],
      expires_at: 1,
    },
    sk_agent: { id: 'api_key_3', owner: { type: 'organization', id: 'org_ACME' }, permissions: [NOTES_READ] },
    sk_alone: { id: 'api_key_7', owner: { type: 'user', id: 'user_ANA' }, permissions: [NOTES_READ] },
    // WorkOS would hardly answer for the Worker's own key; if it did, it is still no caller's.
    sk_environment: {
      id: 'api_key_4',
      owner: { type: 'organization', id: 'org_ACME' },
      permissions: [NOTES_READ],
    },
  } as Record<string, object>,
  /** What the validation of a key answers in place of the key it holds. */
  validation: undefined as object | undefined,
  /** What introspection answers beside the token's own claims, and who may ask. */
  consent: { active: true, token_type: 'access_token' } as Record<string, unknown>,
  introspectors: { client_GATEWAY: 'gateway-secret', client_CHAT: 'chat-secret' } as Record<string, string>,
  /** The part of WorkOS that answers `status` in place of what it holds. */
  down: undefined as string | undefined,
  status: 503,
  /** How many requests it answers so, before it answers what it holds again. */
  times: Number.POSITIVE_INFINITY,
  /** How long it takes to answer, in milliseconds. */
  delay: 0,
});
let workos: ReturnType<typeof initial>;
/** Every request that reached WorkOS, but for its public metadata and keys. */
let asked: { path: string; form?: Record<string, string> }[];

const claimsOf = (token: string): Record<string, unknown> =>
  JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString());

/** The answer of the stand-in to one question of WorkOS's API. */
const answerAt = ({ pathname: path, searchParams: query }: URL, sent: string): unknown => {
  if (path === '/user_management/organization_memberships') {
    return { data: [workos.membership] };
  }
  if (path === '/authorization/organizations/org_ACME/roles') {
    return { data: workos.roles };
  }
  if (path.endsWith('/role_assignments')) {
    const assignments = workos.assignments.map((assignment, index) => ({
      id: `role_${index}`,
      ...assignment,
    }));
    return pageOf(assignments, query);
  }
  if (path === '/api_keys/validations') {
    const { value } = JSON.parse(sent) as { value: string };
    if (workos.validation) {
      return workos.validation;
    }
    return {
      api_key: workos.keys[value] ?? null,
      ...(value === 'sk_agent' ? { agent_registration_id: 'agent_1' } : {}),
    };
  }
  return workos.applications[path.replace('/connect/applications/', '')];
};

/** AuthKit's introspection, which knows an application by its secret. */
const introspection = (form: Record<string, string>): Response => {
  if (workos.introspectors[form.client_id ?? ''] !== form.client_secret) {
    return new Response(null, { status: 401 });
  }
  const { iss, sub, org_id: organization, client_id: client } = claimsOf(form.token ?? '');
  // An application with a secret answers for itself alone, as WorkOS documents.
  const isOwn = client === form.client_id || client !== 'client_CHAT';
  return Response.json(
    isOwn ? { iss, sub, org_id: organization, client_id: client, ...workos.consent } : { active: false },
  );
};

beforeEach(() => {
  workos = initial();
  asked = [];
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const { origin, pathname } = new URL(request.url);
    const issuer = origin === AUTHKIT ? AUTHKIT : SESSIONS;
    if (pathname.endsWith('/.well-known/openid-configuration')) {
      return Response.json({ issuer, jwks_uri: `${issuer}/jwks` });
    }
    if (pathname.endsWith('/jwks')) {
      return Response.json(jwks);
    }
    if (pathname.includes('/.well-known/')) {
      return new Response(null, { status: 404 });
    }
    const sent = await request.text();
    const form =
      pathname === '/oauth2/introspection' ? Object.fromEntries(new URLSearchParams(sent)) : undefined;
    asked.push({ path: pathname, ...(form ? { form } : {}) });
    if (workos.delay) {
      const { promise, resolve, reject } = Promise.withResolvers<unknown>();
      setTimeout(resolve, workos.delay);
      request.signal.addEventListener('abort', () => reject(request.signal.reason));
      await promise;
    }
    if (workos.down && pathname.includes(workos.down) && workos.times > 0) {
      workos.times -= 1;
      return new Response(null, { status: workos.status });
    }
    if (form) {
      return introspection(form);
    }
    if (pathname.endsWith('/role_assignments')) {
      expect(new URL(request.url).searchParams.get('resource_type_slug')).toBe('organization');
    }
    expect(request.headers.get('authorization')).toBe('Bearer sk_environment');
    const answer = answerAt(new URL(request.url), sent);
    return answer ? Response.json(answer) : new Response(null, { status: 404 });
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const settings: WorkosAuthSettings = {
  apiKey: { get: async () => 'sk_environment' },
  sessions: { issuer: SESSIONS, clients: ['client_APP', 'client_CLI'] },
  connect: { introspection: { client_GATEWAY: 'gateway-secret', client_CHAT: 'chat-secret' } },
};
const env = { NAME: 'notes' };

/** What a test says of a request: the settings it changes or states whole, and the scope its operation needs. */
interface Arrival {
  surface?: 'http' | 'mcp';
  changes?: Partial<WorkosAuthSettings>;
  stated?: WorkosAuthSettings;
  scope?: false | string;
  /** What admits the callers, to keep it from one arrival to the next. */
  auth?: ReturnType<typeof workosAuth<typeof env>>;
}

/**
 * What a request with this bearer is admitted as, or how the log says that it was refused: `UNAUTHORIZED
 * (aud)`.
 */
const admission = async (
  bearer: string,
  {
    surface = 'http',
    changes,
    stated = { ...settings, ...changes },
    scope = false,
    auth = workosAuth<typeof env>(() => stated),
  }: Arrival = {},
) => {
  const authorize = createTokenAuthorization({ issuer: AUTHKIT, ...auth }, undefined, {
    basePath: '/api',
    others: [],
  });
  const request = new Request(surface === 'mcp' ? MCP : `${API}/v1/notes`, {
    headers: { authorization: `Bearer ${bearer}` },
  });
  const outcome = await authorize(
    request,
    { scope },
    { env, request, surface, applicationScopes: [NOTES_READ, NOTES_WRITE] },
  );
  if (outcome.ok) {
    return outcome.value;
  }
  const reason = refusalReason(outcome.error);
  return reason ? `${outcome.error.code} (${reason})` : outcome.error.code;
};

/** A token WorkOS signed with these claims; `undefined` leaves one out. */
const signed = async (claims: Record<string, unknown>, key = signer.privateKey) => {
  const now = Math.floor(Date.now() / 1000);
  const stated = { iat: now, exp: now + HOUR, ...claims };
  return await new SignJWT(
    Object.fromEntries(Object.entries(stated).filter(([, claim]) => claim !== undefined)),
  )
    .setProtectedHeader({ alg: 'RS256', kid: 'key-1' })
    .sign(key);
};
const ana = { sub: 'user_ANA', org_id: 'org_ACME', sid: 'session_1', auth_time: 1_700_000_000 };
const session = {
  iss: SESSIONS,
  ...ana,
  client_id: 'client_APP',
  permissions: [NOTES_READ, NOTES_WRITE, 'notes:notes:delete'],
};
const consent = {
  iss: AUTHKIT,
  ...ana,
  client_id: 'https://assistant.example.test/client.json',
  aud: MCP,
  scope: `openid ${NOTES_READ} ${NOTES_WRITE}`,
};
const machine = {
  iss: AUTHKIT,
  sub: 'client_ROBOT',
  client_id: 'client_ROBOT',
  org_id: 'org_ACME',
  aud: 'client_env',
};

describe('people', () => {
  it('admits a session with what its roles still grant of what it was signed with', async () => {
    const caller = await admission(await signed(session));
    expect(caller).toMatchObject({
      actorId: 'user_ANA',
      actorKind: 'user',
      organizationId: 'org_ACME',
      clientId: 'client_APP',
      scopes: [NOTES_READ],
      claims: { organization_membership_id: 'om_ANA' },
    });
    // A role given since adds nothing the session does not hold, and one from a group counts like any other.
    workos.assignments = [
      {
        organization_membership_id: 'om_ANA',
        role: { slug: 'editor' },
        resource: { resource_type_slug: 'organization' },
      },
    ];
    expect(await admission(await signed(session))).toMatchObject({ scopes: [NOTES_READ, NOTES_WRITE] });
    expect(await admission(await signed({ ...session, permissions: [NOTES_READ] }))).toMatchObject({
      scopes: [NOTES_READ],
    });
    expect(await admission(await signed({ ...session, permissions: undefined }))).toMatchObject({
      scopes: [],
    });
  });

  it('tells a handler the roles the person has now, whatever they presented and whatever it says', async () => {
    const rolesOf = async (bearer: string) => {
      const caller = await admission(bearer);
      const { role, roles } = (typeof caller === 'object' && caller.claims) || {};
      return { role, roles };
    };
    const demoted = await signed({ ...session, role: 'owner', roles: ['owner', 'editor'] });
    const bearers = [demoted, await signed({ ...consent, aud: API }), 'sk_ana'];
    expect(await Promise.all(bearers.map(rolesOf))).toEqual(
      bearers.map(() => ({ role: 'member', roles: ['member'] })),
    );
    workos.membership.roles = [{ slug: 'member' }, { slug: 'auditor' }];
    workos.assignments = [
      {
        organization_membership_id: 'om_ANA',
        role: { slug: 'editor' },
        resource: { resource_type_slug: 'organization' },
        source: { type: 'group' },
      },
    ];
    expect(await rolesOf(demoted)).toEqual({ role: 'member', roles: ['member', 'auditor', 'editor'] });
  });

  it('admits what a wildcard role covers, up to what the credential allows', async () => {
    workos.roles = [{ slug: 'member', resource_type_slug: 'organization', permissions: ['notes:*'] }];
    expect(await admission(await signed({ ...session, permissions: ['notes:*'] }))).toMatchObject({
      scopes: ['notes:*'],
    });
    expect(await admission(await signed({ ...session, permissions: [NOTES_READ] }))).toMatchObject({
      scopes: [NOTES_READ],
    });
    expect(
      await admission(await signed({ ...consent, aud: API, scope: NOTES_READ }), { scope: NOTES_WRITE }),
    ).toBe('FORBIDDEN (scope)');
  });

  it('reads a group of namespaces only when the service names it', async () => {
    workos.roles = [{ slug: 'member', resource_type_slug: 'organization', permissions: ['integrations:*'] }];
    const grouped = await signed({ ...session, permissions: ['integrations:*'] });
    expect(await admission(grouped, { scope: NOTES_READ })).toBe('FORBIDDEN (scope)');
    const changes = { scopeGroups: ['integrations:notes'] };
    expect(await admission(grouped, { scope: NOTES_READ, changes })).toMatchObject({ actorId: 'user_ANA' });

    const [application] = Object.values(workos.applications);
    workos.applications = { client_ROBOT: { ...application, scopes: ['integrations:*'] } };
    workos.keys = Object.fromEntries(
      Object.entries(workos.keys).map(([key, held]) => [key, { ...held, permissions: ['integrations:*'] }]),
    );
    const robot = await signed({ ...machine, scope: 'integrations:notes:notes:read' });
    for (const bearer of ['sk_org', 'sk_ana', robot, await signed(machine)]) {
      // oxlint-disable-next-line no-await-in-loop -- one caller at a time, so a failure says whose it is
      expect(await admission(bearer, { scope: NOTES_READ })).toBe('FORBIDDEN (scope)');
      // oxlint-disable-next-line no-await-in-loop -- as above
      expect(await admission(bearer, { scope: NOTES_READ, changes })).toMatchObject({
        scopes: expect.any(Array),
      });
    }
    expect(await admission(robot, { scope: NOTES_WRITE, changes })).toBe('FORBIDDEN (scope)');
  });

  it('admits a session whose JWT template adds an audience, when it is this API or its application', async () => {
    for (const aud of [API, 'client_APP', ['https://other.example.test/api', API]]) {
      // oxlint-disable-next-line no-await-in-loop -- one audience at a time, so a failure says which
      expect(await admission(await signed({ ...session, aud }))).toMatchObject({ actorId: 'user_ANA' });
    }
    expect(await admission(await signed({ ...session, aud: MCP }), { surface: 'mcp' })).toBe(
      'UNAUTHORIZED (aud)',
    );
  });

  it('counts only a role assigned to this membership in the whole organization', async () => {
    const editor = { role: { slug: 'editor' } };
    workos.assignments = [
      { ...editor, organization_membership_id: 'om_BEN', resource: { resource_type_slug: 'organization' } },
      { ...editor, organization_membership_id: 'om_ANA', resource: { resource_type_slug: 'project' } },
    ];
    expect(await admission(await signed(session))).toMatchObject({ scopes: [NOTES_READ] });
  });

  it('admits an application the person allowed, for the resource its token names', async () => {
    const caller = await admission(await signed(consent), { surface: 'mcp' });
    expect(caller).toMatchObject({ actorId: 'user_ANA', clientId: consent.client_id, scopes: [NOTES_READ] });
    expect(await admission(await signed({ ...consent, aud: API }))).toMatchObject({ scopes: [NOTES_READ] });
  });

  it('tells a person at your own application from one who allowed another, a machine and a key', async () => {
    const presented = async (bearer: string) => {
      const caller = await admission(bearer);
      return typeof caller === 'object' ? caller.credential : caller;
    };
    expect(await presented(await signed(session))).toBe('session');
    expect(await presented(await signed({ ...consent, aud: API }))).toBe('consent');
    expect(await presented(await signed(machine))).toBe('machine');
    expect(await presented('sk_org')).toBe('api_key');
    expect(await presented('sk_ana')).toBe('api_key');
  });

  it('asks the first-party application about a public client, and one with a secret about itself', async () => {
    const formOf = async (client: string) => {
      asked = [];
      const admitted = await admission(await signed({ ...consent, client_id: client }), { surface: 'mcp' });
      expect(admitted).toMatchObject({ clientId: client });
      return asked.flatMap(({ form }) => form?.client_id ?? []);
    };
    expect(await formOf(consent.client_id)).toEqual(['client_GATEWAY']);
    expect(await formOf('client_CHAT')).toEqual(['client_CHAT']);
  });

  it('reads the roles of a key beside the rest once it knows whose membership it is, and never of another', async () => {
    workos.keys.sk_eva = {
      id: 'api_key_7',
      owner: { type: 'user', id: 'user_EVA', organization_id: 'org_ACME' },
      permissions: [NOTES_READ, NOTES_WRITE],
    };
    const memberIs = (id: string, slug: string) => {
      workos.membership = { ...workos.membership, id, user_id: 'user_EVA' };
      workos.assignments = [
        {
          organization_membership_id: id,
          role: { slug },
          resource: { resource_type_slug: 'organization' },
        },
      ];
    };
    const auth = workosAuth<typeof env>(() => ({ ...settings, cacheTtlMs: 0 }));
    const admitted = async () => {
      asked = [];
      const caller = await admission('sk_eva', { auth });
      const asks = asked.flatMap(({ path }) => /memberships\/(om_\w+)\/role/.exec(path)?.[1] ?? []);
      return { scopes: typeof caller === 'object' ? caller.scopes : caller, asks };
    };
    memberIs('om_EVA', 'editor');
    expect(await admitted()).toEqual({ scopes: [NOTES_READ, NOTES_WRITE], asks: ['om_EVA'] });
    expect(await admitted()).toEqual({ scopes: [NOTES_READ, NOTES_WRITE], asks: ['om_EVA'] });
    // Removed and invited again, she has another membership, and only what that one was assigned.
    memberIs('om_EVA2', 'member');
    expect(await admitted()).toEqual({ scopes: [NOTES_READ], asks: ['om_EVA', 'om_EVA2'] });
    expect(await admitted()).toEqual({ scopes: [NOTES_READ], asks: ['om_EVA2'] });
    workos.membership = { ...workos.membership, status: 'inactive' };
    expect((await admitted()).scopes).toBe('UNAUTHORIZED (membership)');
  });

  it('asks WorkOS once for everything when the token names its membership', async () => {
    await admission(await signed({ ...session, organization_membership_id: 'om_ANA' }));
    expect(asked.map(({ path }) => path).toSorted()).toEqual([
      '/authorization/organization_memberships/om_ANA/role_assignments',
      '/authorization/organizations/org_ACME/roles',
      '/user_management/organization_memberships',
    ]);
  });

  it.each<[string, reason: string, Record<string, unknown>]>([
    ['an application that is not listed', 'client_id', { client_id: 'client_OTHER' }],
    ['another issuer', 'iss', { iss: 'https://evil.example.test' }],
    ['an expired session', 'exp', { exp: 1 }],
    ['the audience of another application', 'aud', { aud: 'client_CLI' }],
    ['the audience of another service', 'aud', { aud: ['https://other.example.test/api', MCP] }],
    ['a consent', 'scope', { scope: NOTES_READ }],
    ['an impersonator', 'act', { act: { sub: 'support@example.test' } }],
    [
      'an impersonator by the other name',
      'impersonator',
      { impersonator: { email: 'support@example.test' } },
    ],
    ['an agent', 'sub_profile', { sub_profile: 'ai_agent' }],
    ['a widget', 'sub_type', { sub_type: 'widget' }],
    ['no sign-in', 'sid', { sid: undefined }],
    ['no time of sign-in', 'auth_time', { auth_time: undefined }],
    ['no time of issue', 'iat', { iat: undefined }],
    ['a time that has not come', 'iat', { iat: Math.floor(Date.now() / 1000) + HOUR }],
    ['permissions that are no list', 'permissions', { permissions: NOTES_READ }],
    ['no organization', 'org_id', { org_id: undefined }],
    ['an organization that is no id', 'org_id', { org_id: 'org_ACME/../org_B' }],
    ['a subject that is no person', 'sub', { sub: 'agent_1' }],
    [
      'a membership that is no id',
      'organization_membership_id',
      { organization_membership_id: 'om_ANA/../om_BEN' },
    ],
  ])('refuses a session of %s, without asking WorkOS, and the log says %s', async (_name, reason, change) => {
    expect(await admission(await signed({ ...session, ...change }))).toBe(`UNAUTHORIZED (${reason})`);
    expect(asked).toEqual([]);
  });

  it('refuses a token that names another membership than the active one', async () => {
    const token = await signed({ ...session, organization_membership_id: 'om_OTHER' });
    expect(await admission(token)).toBe('UNAUTHORIZED (membership)');
  });

  it.each<[string, reason: string, Record<string, unknown>]>([
    ['another resource', 'aud', { aud: 'https://other.example.test/mcp' }],
    ['the REST API, at MCP', 'aud', { aud: API }],
    ['no resource', 'aud', { aud: undefined }],
    ['several resources', 'aud', { aud: [MCP, API] }],
    ['no scope', 'scope', { scope: undefined }],
    ['an agent acting for the person', 'act', { act: { sub: 'user_BEN' } }],
    ['no application', 'client_id', { client_id: undefined }],
    ['an agent of its own', 'sub_profile', { sub_profile: 'ai_agent' }],
  ])(
    'refuses a consent for %s, without asking WorkOS, and the log says %s',
    async (_name, reason, change) => {
      const token = await signed({ ...consent, ...change });
      expect(await admission(token, { surface: 'mcp' })).toBe(`UNAUTHORIZED (${reason})`);
      expect(asked).toEqual([]);
    },
  );

  it.each<[string, Record<string, unknown>]>([
    ['was withdrawn', { active: false }],
    ['is a refresh token', { token_type: 'refresh_token' }],
    ['has expired', { exp: 1 }],
    ['is of another person', { sub: 'user_BEN' }],
    ['is of another organization', { org_id: 'org_OTHER' }],
    ['is of another application', { client_id: 'client_OTHER' }],
    ['is of another issuer', { iss: 'https://evil.example.test' }],
  ])('refuses a consent that %s', async (_name, change) => {
    workos.consent = { ...workos.consent, ...change };
    expect(await admission(await signed(consent), { surface: 'mcp' })).toBe('UNAUTHORIZED (revoked)');
  });

  it('refuses a token nobody published the key of, without asking WorkOS', async () => {
    const forged = [session, consent, machine].map(
      async (claims) => await admission(await signed(claims, stranger.privateKey), { surface: 'http' }),
    );
    expect(new Set(await Promise.all(forged))).toEqual(new Set(['UNAUTHORIZED (signature)']));
    expect(asked).toEqual([]);
  });

  it('refuses whoever is no longer a member, however fresh the token', async () => {
    for (const change of [
      { status: 'inactive' },
      { user_id: 'user_BEN' },
      { organization_id: 'org_OTHER' },
    ]) {
      workos = initial();
      Object.assign(workos.membership, change);
      // oxlint-disable-next-line no-await-in-loop -- each one changes what the stand-in holds.
      expect(await admission(await signed(session))).toBe('UNAUTHORIZED (membership)');
    }
  });

  it('never opens MCP with a session, and holds the HTTP API to the applications it lists', async () => {
    expect(await admission(await signed(session), { surface: 'mcp' })).toBe('UNAUTHORIZED (aud)');
    const connect = { ...settings.connect, clients: ['client_CHAT'] } as WorkosAuthSettings['connect'];
    const changes = { connect } as Partial<WorkosAuthSettings>;
    const forApi = { ...consent, aud: API };
    expect(await admission(await signed(forApi), { changes })).toBe('UNAUTHORIZED (client_id)');
    expect(await admission(await signed({ ...forApi, client_id: 'client_CHAT' }), { changes })).toMatchObject(
      {
        clientId: 'client_CHAT',
      },
    );
    const closed = { connect: { ...connect, clients: [] } } as Partial<WorkosAuthSettings>;
    expect(await admission(await signed(forApi), { changes: closed })).toBe('UNAUTHORIZED (client_id)');
    // A person chooses their own MCP client, so the list says nothing there.
    expect(await admission(await signed(consent), { changes, surface: 'mcp' })).toMatchObject({
      scopes: [NOTES_READ],
    });
  });

  it('reads the keys of a session where its settings say, over HTTPS', async () => {
    const token = await signed({
      ...session,
      iss: 'https://unlisted.example.test/user_management/client_APP',
    });
    const at = (jwksUri: string) => ({
      sessions: {
        issuer: 'https://unlisted.example.test/user_management/client_APP',
        clients: ['client_APP'],
        jwksUri,
      },
    });
    // The stand-in's metadata names another issuer, so the keys could not be found there.
    expect(await admission(token, { changes: at(`${SESSIONS}/jwks`) })).toMatchObject({
      actorId: 'user_ANA',
    });
    expect(await admission(token, { changes: at('http://keys.example.test/jwks') })).toBe(
      'UPSTREAM_UNAVAILABLE',
    );
  });

  it('reads the keys of an AuthKit domain at their address, and asks for no metadata first', async () => {
    const domain = 'https://login.example.test';
    const addresses: string[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      addresses.push(new Request(input).url);
      return Response.json(jwks);
    });
    const { accessToken } = workosAuth<typeof env>(() => settings);
    await accessToken(await signed({ ...consent, iss: domain, aud: 'https://other.example.test' }), {
      env,
      request: new Request(MCP),
      surface: 'mcp',
      applicationScopes: [],
      expected: { issuer: domain, audience: [MCP] },
    });
    expect(addresses).toEqual([`${domain}/oauth2/jwks`]);
  });

  it('refuses the kinds of token its settings leave out', async () => {
    const stated = { apiKey: 'sk_environment' };
    // Without `sessions`, nothing says that WorkOS signed one.
    expect(await admission(await signed(session), { stated })).toBe('UNAUTHORIZED (iss)');
    const forApi = await signed({ ...consent, aud: API });
    expect(await admission(forApi, { stated })).toBe('UNAUTHORIZED (connect)');
    const forMcp = await signed(consent);
    expect(await admission(forMcp, { stated, surface: 'mcp' })).toBe('UNAUTHORIZED (connect)');
    expect(asked).toEqual([]);
  });
});

describe('services', () => {
  it('admits a machine with what its token says and its application is granted now', async () => {
    const [application] = Object.values(workos.applications);
    workos.applications = { client_ROBOT: { ...application, scopes: [NOTES_READ, NOTES_WRITE] } };
    const reader = await signed({ ...machine, scope: NOTES_READ });
    expect(await admission(reader)).toMatchObject({ scopes: [NOTES_READ] });
    expect(await admission(reader, { scope: NOTES_WRITE })).toBe('FORBIDDEN (scope)');
    // One whose token says nothing of it has what the application has.
    expect(await admission(await signed(machine))).toMatchObject({ scopes: [NOTES_READ, NOTES_WRITE] });

    workos.applications = { client_ROBOT: { ...application, scopes: [NOTES_READ] } };
    const token = await signed({ ...machine, scope: `${NOTES_READ} ${NOTES_WRITE}` });
    expect(await admission(token)).toMatchObject({
      actorId: 'client_ROBOT',
      actorKind: 'service',
      organizationId: 'org_ACME',
      scopes: [NOTES_READ],
    });
    expect(await admission(token, { scope: NOTES_WRITE })).toBe('FORBIDDEN (scope)');
  });

  it.each<[string, Record<string, unknown> | undefined]>([
    ['deleted', undefined],
    ['of a person’s sign-in', { application_type: 'oauth' }],
    ['of another organization', { organization_id: 'org_OTHER' }],
    ['with another id', { client_id: 'client_OTHER' }],
  ])('refuses a machine whose application is %s', async (_name, change) => {
    const [application] = Object.values(workos.applications);
    workos.applications = change ? { client_ROBOT: { ...application, ...change } } : {};
    expect(await admission(await signed(machine))).toBe('UNAUTHORIZED (revoked)');
  });

  it('refuses a machine whose token is not as WorkOS writes it, without asking WorkOS', async () => {
    const other = { sub: 'robot', client_id: 'robot' };
    expect(await admission(await signed({ ...machine, ...other }))).toBe('UNAUTHORIZED (sub)');
    expect(await admission(await signed({ ...machine, org_id: undefined }))).toBe('UNAUTHORIZED (org_id)');
    expect(await admission(await signed({ ...machine, scope: [NOTES_READ] }))).toBe('UNAUTHORIZED (scope)');
    expect(asked).toEqual([]);
  });

  it('admits a key as its organization, or as a member with what its roles still grant', async () => {
    expect(await admission('sk_org')).toEqual({
      actorId: 'org_ACME',
      actorKind: 'service',
      organizationId: 'org_ACME',
      scopes: [NOTES_READ],
      clientId: 'api_key_1',
      credential: 'api_key',
      claims: {},
    });
    expect(await admission('sk_ana', { surface: 'mcp' })).toMatchObject({
      actorId: 'user_ANA',
      actorKind: 'user',
      clientId: 'api_key_2',
      scopes: [NOTES_READ],
      claims: { sub: 'user_ANA', org_id: 'org_ACME', organization_membership_id: 'om_ANA' },
    });
    workos.membership.status = 'inactive';
    expect(await admission('sk_ana')).toBe('UNAUTHORIZED (membership)');
  });

  it.each([
    ['WorkOS does not know', 'sk_unknown', 'revoked'],
    ['that expired', 'sk_old', 'exp'],
    ['whose expiry is no date', 'sk_odd', 'exp'],
    ['of an agent', 'sk_agent', 'owner'],
    ['of a person in no organization', 'sk_alone', 'owner'],
    ['that is the Worker’s own', 'sk_environment', 'own_key'],
    ['that no key looks like', 'sk/../other', 'opaque'],
  ])('refuses a key %s', async (_name, key, reason) => {
    expect(await admission(key)).toBe(`UNAUTHORIZED (${reason})`);
    // The last two are never sent.
    expect(asked).toHaveLength(['own_key', 'opaque'].includes(reason) ? 0 : 1);
  });
});

describe('what WorkOS does not answer', () => {
  it('has five seconds for each question, not for all of them', async () => {
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => timeout(ms / 20));
    workos.keys.sk_new = {
      id: 'api_key_8',
      owner: { type: 'user', id: 'user_NEW', organization_id: 'org_ACME' },
      permissions: [NOTES_READ],
    };
    workos.membership = { ...workos.membership, id: 'om_NEW', user_id: 'user_NEW' };
    const auth = workosAuth<typeof env>(() => ({ ...settings, cacheTtlMs: 0 }));
    // Two seconds each: about the key, then about the member, then about their roles.
    workos.delay = 2000 / 20;
    expect(await admission('sk_new', { auth })).toMatchObject({ actorId: 'user_NEW' });
    workos.delay = 6000 / 20;
    expect(await admission('sk_new', { auth })).toBe('UPSTREAM_UNAVAILABLE');
  });

  it.each([
    ['memberships', session, 'http'],
    ['roles', session, 'http'],
    ['role_assignments', session, 'http'],
    ['introspection', consent, 'mcp'],
    ['applications', machine, 'http'],
  ] as const)('is unavailable, never a refusal: %s', async (down, claims, surface) => {
    workos.down = down;
    expect(await admission(await signed(claims), { surface })).toBe('UPSTREAM_UNAVAILABLE');
    expect(console.error).toHaveBeenCalled();
  });

  it.each([
    ['user_management', session, 'http'],
    ['roles', session, 'http'],
    ['role_assignments', session, 'http'],
    ['introspection', consent, 'mcp'],
    ['applications', machine, 'http'],
    ['validations', 'sk_ana', 'http'],
  ] as const)(
    'is asked for once more, so one failure signs nobody out: %s',
    async (down, caller, surface) => {
      const bearer = typeof caller === 'string' ? caller : await signed(caller);
      Object.assign(workos, { down, times: 1 });
      expect(await admission(bearer, { surface })).toMatchObject({ organizationId: 'org_ACME' });
      expect(asked.filter(({ path }) => path.includes(down))).toHaveLength(2);
      asked = [];
      Object.assign(workos, { times: 1, status: 429 });
      await admission(bearer, { surface });
      expect(asked.filter(({ path }) => path.includes(down))).toHaveLength(1);
    },
  );

  it.each(['memberships', 'roles', 'role_assignments', 'validations'])(
    'is no refusal either when it has no %s to answer about',
    async (down) => {
      Object.assign(workos, { down, status: 404 });
      expect(await admission('sk_ana')).toBe('UPSTREAM_UNAVAILABLE');
    },
  );

  it('decides nothing with an answer that is malformed', async () => {
    const [member] = workos.roles;
    const [robot] = Object.values(workos.applications);
    Object.assign(member ?? {}, { permissions: 'all' });
    Object.assign(robot ?? {}, { scopes: undefined });
    Object.assign(workos.keys.sk_org ?? {}, { permissions: [NOTES_READ, 7] });
    const bearers = [await signed(session), await signed(machine), 'sk_org'];
    expect(await Promise.all(bearers.map((bearer) => admission(bearer)))).toEqual(
      bearers.map(() => 'UPSTREAM_UNAVAILABLE'),
    );
  });

  it.each<[string, Record<string, unknown>]>([
    ['nothing', { active: undefined }],
    ['a text', { active: 'true' }],
    ['a null', { active: null }],
  ])('refuses no consent whose introspection says %s of whether it is active', async (_name, change) => {
    workos.consent = { ...workos.consent, ...change };
    expect(await admission(await signed(consent), { surface: 'mcp' })).toBe('UPSTREAM_UNAVAILABLE');
  });

  it('refuses a key only when its validation says there is none', async () => {
    for (const validation of [{}, { error: 'try later' }, { api_key: 'sk_org' }, { api_key: {} }]) {
      workos.validation = validation;
      // oxlint-disable-next-line no-await-in-loop -- each one changes what the stand-in answers.
      expect(await admission('sk_org')).toBe('UPSTREAM_UNAVAILABLE');
    }
    workos.validation = { api_key: null };
    expect(await admission('sk_org')).toBe('UNAUTHORIZED (revoked)');
  });

  it('is asked again for what it failed to answer ahead, and refuses who is no longer a member', async () => {
    const token = await signed({ ...session, organization_membership_id: 'om_ANA' });
    Object.assign(workos, { down: 'role_assignments' });
    expect(await admission(token)).toBe('UPSTREAM_UNAVAILABLE');
    expect(asked.filter(({ path }) => path.endsWith('/role_assignments'))).toHaveLength(4);
    workos.membership.status = 'inactive';
    expect(await admission(token)).toBe('UNAUTHORIZED (membership)');
  });

  it('is told apart from wrong settings, which the log of a deployed Worker names', async () => {
    // What a variable is that the project declares and this environment lacks.
    const { WORKOS_CLIENT_ID: unset } = {} as { WORKOS_CLIENT_ID: string };
    const noSession =
      'sessions takes the issuer of a session and the client ids of the applications it admits.';
    const wrong: [changes: Partial<WorkosAuthSettings>, said: string][] = [
      [{ sessions: { issuer: SESSIONS, clients: [''] } }, noSession],
      [{ sessions: { issuer: '', clients: ['client_APP'] } }, noSession],
      [
        { sessions: { issuer: AUTHKIT, clients: ['client_APP'] } },
        'sessions.issuer is the iss of a session, never the AuthKit domain that tokens.issuer names.',
      ],
      [
        { connect: { introspection: {} } },
        'connect.introspection takes the client secret of a first-party application, by its client id.',
      ],
      [
        { connect: { introspection: { client_GATEWAY: 'gateway-secret' }, clients: ['client_CHAT', unset] } },
        'connect.clients takes the client ids of the applications the HTTP API admits.',
      ],
      [
        // The compiler refuses it, unless whoever wrote it said otherwise.
        { connect: { introspection: { client_GATEWAY: 'gateway-secret' }, clients: undefined as never } },
        'connect.clients takes the client ids of the applications the HTTP API admits.',
      ],
      [
        { scopeGroups: ['notebook'] },
        'scopeGroups takes <group>:<namespace> pairs, such as integrations:notebook.',
      ],
      [{ cacheTtlMs: 300_001 }, 'cacheTtlMs takes whole milliseconds, from 0 to 300000.'],
      [{ apiKey: '' }, 'apiKey answered no secret.'],
    ];
    const token = await signed(session);
    for (const [changes, said] of wrong) {
      // oxlint-disable-next-line no-await-in-loop -- the log is read after each one.
      expect(await admission(token, { changes })).toBe('UPSTREAM_UNAVAILABLE');
      expect(String(vi.mocked(console.error).mock.lastCall?.[0])).toBe(`ProjectError: workosAuth: ${said}`);
    }
  });
});

it('takes the settings it declares and no other, for the compiler and for a call', async () => {
  const { apiKey } = settings;
  const sessions = { issuer: SESSIONS, clients: ['client_APP'] };
  const connect = { introspection: { client_GATEWAY: 'gateway-secret' } };
  const context = {
    env,
    request: new Request(API),
    surface: 'http' as const,
    applicationScopes: [],
    expected: undefined,
  };
  const chosen = workosAuth((own: typeof env) =>
    own.NAME === 'notes' ? { apiKey, sessions, connect } : { apiKey, scopeGroups: ['integrations:notes'] },
  );
  expect(await chosen.apiKey('sk_org', context)).toMatchObject({ actorId: 'org_ACME' });
  const misspelled = [
    // @ts-expect-error -- it is called scopeGroups.
    workosAuth(() => ({ apiKey, scopeGroup: ['integrations:notes'] })),
    // @ts-expect-error -- it is called clients.
    workosAuth(() => ({ apiKey, sessions: { ...sessions, client: 'client_APP' } })),
    // @ts-expect-error -- the issuer of consents is tokens.issuer.
    workosAuth(() => ({ apiKey, connect: { ...connect, issuer: AUTHKIT } })),
  ];
  const refusals = await Promise.allSettled(misspelled.map((auth) => auth.apiKey('sk_org', context)));
  expect(refusals.map((refusal) => refusal.status === 'rejected' && String(refusal.reason))).toEqual([
    'ProjectError: workosAuth does not take scopeGroup. It takes apiKey, sessions, connect, scopeGroups, cacheTtlMs.',
    'ProjectError: workosAuth: sessions does not take client. It takes issuer, clients, jwksUri.',
    'ProjectError: workosAuth: connect does not take issuer. It takes introspection, clients.',
  ]);
});

it('keeps an answer only for as long as the project says a revocation may wait', async () => {
  const token = await signed(session);
  await admission(token);
  await admission(token);
  expect(asked).toHaveLength(6);
  asked = [];
  const { accessToken } = workosAuth<typeof env>(() => ({ ...settings, cacheTtlMs: 1000 }));
  const request = new Request(API);
  const context = { env, request, surface: 'http' as const, applicationScopes: [], expected: undefined };
  await accessToken(token, context);
  workos.membership.status = 'inactive';
  expect(await accessToken(token, context)).toMatchObject({ actorId: 'user_ANA' });
  expect(asked).toHaveLength(3);
  vi.useFakeTimers({ now: Date.now() + 1001 });
  try {
    expect(await accessToken(token, context)).toEqual({ refused: 'membership' });
    // What is kept is what WorkOS answered, never that the token was good: it still expires.
    vi.setSystemTime(Date.now() + HOUR * 1000);
    expect(await accessToken(token, context)).toEqual({ refused: 'exp' });
  } finally {
    vi.useRealTimers();
  }
});

it('never keeps an answer past the expiry of its key', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-22T12:00:00.000Z') });
  try {
    Object.assign(workos.keys.sk_org ?? {}, { expires_at: '2026-12-22T12:00:05.000Z' });
    const { apiKey } = workosAuth<typeof env>(() => ({ ...settings, cacheTtlMs: 300_000 }));
    const request = new Request(API);
    const context = { env, request, surface: 'http' as const, applicationScopes: [], expected: undefined };
    expect(await apiKey('sk_org', context)).toMatchObject({ actorId: 'org_ACME' });
    vi.advanceTimersByTime(4000);
    expect(await apiKey('sk_org', context)).toMatchObject({ actorId: 'org_ACME' });
    expect(asked).toHaveLength(1);
    vi.advanceTimersByTime(1000);
    expect(await apiKey('sk_org', context)).toEqual({ refused: 'exp' });
  } finally {
    vi.useRealTimers();
  }
});
