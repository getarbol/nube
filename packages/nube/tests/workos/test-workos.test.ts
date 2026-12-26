/**
 * `createTestWorkos`: a project whose callers, access and accounts WorkOS keeps, tested as it would test itself, with its own
 * `workosAuth`, `workosPolicy` and `workosLogins` and no network.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import type { PolicyProvider } from '../../src';
import { definePolicy, defineErrors, defineHandler, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { mcp } from '../../src/mcp';
import { createTestHandler, createTestWorkos } from '../../src/testing';
import type { TestWorkosOptions } from '../../src/testing';
import { ConnectionId, workosPolicy, workosAuth, workosLogins } from '../../src/workos';
import type { WorkosAuthSettings } from '../../src/workos';
import { known, ProjectId } from '../ids';

type Env = ReturnType<typeof createTestWorkos>['env'];
const ORIGIN = 'https://clinic.example.test';
const ISSUER = 'https://auth.claims.example.test';
const CLAIMS_READ = 'claims:claims:read';
const CLAIMS_WRITE = 'claims:claims:write';

/** Says who calls, and what they may do. */
const whoAmI = defineHandler({
  description: 'Say who calls.',
  permissions: [CLAIMS_READ],
  conditionalScopes: [CLAIMS_WRITE],
  output: { caller: t.String(), scopes: t.String() },
  mcp: 'get_me',
  handler({ principal: { actorKind, actorId, organizationId }, authority }) {
    return {
      caller: `${authority?.credential}: ${actorKind} ${actorId} of ${organizationId} from ${authority?.clientId}`,
      scopes: authority?.scopes.join(' ') ?? '',
    };
  },
});

const Login = t.Object({ username: t.String(), password: t.String({ secret: true }) });
const logins = workosLogins<typeof Login, Env>({
  provider: 'acme',
  apiKey: ({ WORKOS_API_KEY }) => WORKOS_API_KEY,
  login: Login,
  identity: (organizationId, { username }) => ['acme', organizationId, username],
});
/** Signs in to the portal with the login of an account, and says as whom. */
const listClaims = defineHandler({
  operationId: 'listClaims',
  description: 'List the claims of an account.',
  permissions: [CLAIMS_READ],
  input: { connectionId: t.Optional(ConnectionId) },
  output: { signedInAs: t.String() },
  async handler({ input, principal, errors }) {
    const own = logins.of(workos.env, principal.organizationId);
    const connection = await own.choose(input.connectionId, {
      CONNECTION_NOT_FOUND: errors.FORBIDDEN,
      CONNECTION_REQUIRED: errors.INVALID_INPUT,
    });
    const sealed = await own.login(connection);
    const portal = await fetch('https://portal.example.test/session', {
      method: 'POST',
      body: JSON.stringify(sealed?.login),
    });
    return { signedInAs: await portal.text() };
  },
});

/** Asks each kind of question of access about one project. */
const getProject = defineHandler({
  description: 'Say what the caller may do to a project, and who reads it.',
  permissions: false,
  access: { action: 'read', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema },
  output: { actions: t.String(), readers: t.String(), mayInvite: t.Boolean() },
  async handler({ input: { projectId }, principal, access }) {
    const people = await access.listPeople('project', projectId, 'read');
    return {
      actions: (await access.listActions('project', projectId)).join(' '),
      readers: people
        .map(({ id, role, group }) => [id, role, group?.name].filter(Boolean).join(' '))
        .join(', '),
      mayInvite: await access.check('invite', 'organization', principal.organizationId),
    };
  },
});
const policy = definePolicy({
  resources: {
    organization: ['invite'],
    workspace: ['read'],
    project: { parent: 'workspace', actions: ['read', 'edit'], roles: ['project-editor', 'project-viewer'] },
  },
  provider: workosPolicy<Env>(({ WORKOS_API_KEY }) => ({ apiKey: WORKOS_API_KEY })) as PolicyProvider,
});

/** The project, with the issuer its `nube.config.ts` names and the settings of its `verifier.ts`. */
const applicationOf = (
  settings: (env: Env) => WorkosAuthSettings,
  { issuer = ISSUER, isPreview = false } = {}
) => {
  const base = nube({
    name: 'claims',
    namespace: 'claims',
    title: 'Claims',
    version: '1',
    origin: ORIGIN,
    // What the build of a Preview says, whose address nobody knows before it is deployed.
    ...(isPreview ? { requestOrigin: true } : {}),
    tokens: { issuer, ...workosAuth<Env>(settings) },
    errors: defineErrors({}),
    policy,
  });
  return base
    .mount(
      bindRoute(base, whoAmI, { method: 'GET', path: '/v1/me', name: 'getMe' }),
      bindRoute(base, listClaims, { method: 'GET', path: '/v1/claims', name: 'listClaims' }),
      bindRoute(base, getProject, { method: 'GET', path: '/v1/projects/{projectId}', name: 'getProject' })
    )
    .build();
};
/** The `verifier.ts` of the guide, which reads each name of the environment. */
const settingsOf = (env: Env): WorkosAuthSettings => ({
  apiKey: env.WORKOS_API_KEY,
  sessions: { issuer: env.WORKOS_SESSION_ISSUER, clients: [env.WORKOS_CLIENT_ID] },
  connect: { introspection: { [env.WORKOS_CONNECT_CLIENT_ID]: env.WORKOS_CONNECT_CLIENT_SECRET } },
});
const everyone = applicationOf(settingsOf);

/** The portal, which answers the name and the password it was sent. */
const portal = async (request: Request): Promise<Response> => {
  const { username, password } = (await request.json()) as { username: string; password: string };
  return new Response(`${username}:${password}`);
};

let workos: ReturnType<typeof createTestWorkos>;
/** WorkOS, with callers who may read claims unless the test says otherwise. */
const holding = (options: Partial<TestWorkosOptions> = {}) => {
  workos = createTestWorkos({ issuer: ISSUER, origin: ORIGIN, permissions: [CLAIMS_READ], ...options });
  vi.stubGlobal('fetch', workos.fetch(portal));
  return workos;
};
const handlerOf = (app: typeof everyone) =>
  createTestHandler(app, { basePath: '/api', transports: [mcp({ scope: false })] });

/** What the HTTP API answers a caller: a body, or its refusal. */
const call = async (token: string, path = '/v1/me', handler = handlerOf(everyone)) => {
  const request = new Request(`${ORIGIN}/api${path}`, { headers: { authorization: `Bearer ${token}` } });
  const response = await handler(request, workos.env as never);
  const { code, ...body } = (await response.json()) as Record<string, unknown>;
  return code ? `${response.status} ${String(code)}` : body;
};
/** What the MCP tool answers a caller, or the status of its refusal. */
const callTool = async (token: string, { origin = ORIGIN, app = everyone } = {}) => {
  const request = new Request(`${origin}/mcp`, {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_me' } }),
  });
  const response = await handlerOf(app)(request, workos.env as never);
  return response.ok ? await response.text() : `${response.status}`;
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  holding();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const CALLERS = {
  session: 'session: user user_TEST of org_TEST from client_APP',
  consent: 'consent: user user_TEST of org_TEST from client_TEST',
  machine: 'machine: service client_ROBOT of org_TEST from client_ROBOT',
  organizationKey: 'api_key: service org_TEST of org_TEST from api_key_TEST',
  userKey: 'api_key: user user_TEST of org_TEST from api_key_TEST',
} as const;
const KINDS = Object.keys(CALLERS) as (keyof typeof CALLERS)[];

describe('the callers of createTestWorkos', () => {
  it.each(KINDS)('has a %s, whom the verifier of the project admits as who they are', async (kind) => {
    expect(await call(workos.tokens[kind])).toEqual({ caller: CALLERS[kind], scopes: CLAIMS_READ });
  });

  it('opens MCP to whom WorkOS would: a consent for it, a machine and the keys, and no session', async () => {
    const { session, machine, organizationKey, userKey, consent } = holding({
      audience: `${ORIGIN}/mcp`,
    }).tokens;
    expect(await callTool(consent)).toContain(CALLERS.consent);
    expect(await callTool(machine)).toContain(CALLERS.machine);
    expect(await callTool(organizationKey)).toContain(CALLERS.organizationKey);
    expect(await callTool(userKey)).toContain(CALLERS.userKey);
    expect(await callTool(session)).toBe('401');
    // A token is for one resource: that one opens no HTTP operation, as the one for the API opens no tool.
    expect(await call(consent)).toBe('401 UNAUTHORIZED');
    expect(await callTool(holding().tokens.consent)).toBe('401');
  });

  it('opens a Preview, at an address nobody registered, to a machine and the keys', async () => {
    const origin = 'https://feature-x-claims.acme.workers.dev';
    const app = applicationOf(settingsOf, { isPreview: true });
    const whoCalls = async (token: string) => {
      const headers = { authorization: `Bearer ${token}` };
      const response = await handlerOf(app)(
        new Request(`${origin}/api/v1/me`, { headers }),
        workos.env as never
      );
      return response.ok ? await response.text() : `${response.status}`;
    };
    for (const kind of ['machine', 'organizationKey', 'userKey'] as const) {
      expect(await whoCalls(workos.tokens[kind])).toContain(CALLERS[kind]);
      expect(await callTool(workos.tokens[kind], { origin, app })).toContain(CALLERS[kind]);
    }
    // What a person allowed names production, whose address this is not.
    expect(await whoCalls(workos.tokens.consent)).toBe('401');
    expect(await callTool(holding({ audience: `${ORIGIN}/mcp` }).tokens.consent, { origin, app })).toBe(
      '401'
    );
  });

  it('leaves the decision to the verifier of the project', async () => {
    const nobody = handlerOf(applicationOf((env) => ({ apiKey: env.WORKOS_API_KEY })));
    expect(await call(workos.tokens.session, '/v1/me', nobody)).toBe('401 UNAUTHORIZED');
    expect(await call(workos.tokens.consent, '/v1/me', nobody)).toBe('401 UNAUTHORIZED');
    expect(await call(workos.tokens.userKey, '/v1/me', nobody)).toMatchObject({ caller: CALLERS.userKey });

    const some = handlerOf(
      applicationOf((env) => ({
        apiKey: env.WORKOS_API_KEY,
        connect: { introspection: { client_GATEWAY: 'secret_GATEWAY' }, clients: ['client_LISTED'] },
      }))
    );
    expect(await call(workos.tokens.consent, '/v1/me', some)).toBe('401 UNAUTHORIZED');
    expect(await call(holding({ clientId: 'client_LISTED' }).tokens.consent, '/v1/me', some)).toMatchObject({
      caller: 'consent: user user_TEST of org_TEST from client_LISTED',
    });
  });

  it('signs the sessions of a verifier.ts that names them itself', async () => {
    // An authentication domain of the project, whose keys stay at WorkOS.
    const sessions = {
      issuer: 'https://login.example.test/user_management/client_environment',
      jwksUri: 'https://api.workos.com/sso/jwks/client_environment',
      clients: ['client_WEB', 'client_CLI'],
    };
    const own = handlerOf(applicationOf((env) => ({ apiKey: env.WORKOS_API_KEY, sessions })));
    expect(await call(workos.tokens.session, '/v1/me', own)).toBe('401 UNAUTHORIZED');
    const { tokens, env } = holding({ sessions });
    expect(await call(tokens.session, '/v1/me', own)).toMatchObject({
      caller: 'session: user user_TEST of org_TEST from client_WEB',
    });
    expect(env).toMatchObject({ WORKOS_SESSION_ISSUER: sessions.issuer, WORKOS_CLIENT_ID: 'client_WEB' });
  });

  it('is another customer with another organization, and refuses what a stranger signed', async () => {
    const other = createTestWorkos({
      issuer: ISSUER,
      origin: ORIGIN,
      permissions: [],
      organizationId: 'org_OTHER',
    });
    const stranger = createTestWorkos({
      issuer: 'https://auth.other.test',
      origin: ORIGIN,
      permissions: [CLAIMS_READ],
    });
    const { session, consent, machine, organizationKey } = other.tokens;
    for (const token of [session, consent, machine, organizationKey, stranger.tokens.consent, 'sk_unknown']) {
      // oxlint-disable-next-line no-await-in-loop -- one caller at a time, so a failure says whose it is
      expect(await call(token)).toBe('401 UNAUTHORIZED');
    }
  });

  it.each([
    ['nothing', []],
    ['another scope', [CLAIMS_WRITE]],
  ])('grants what the test says alone: %s', async (_name, permissions) => {
    const { tokens } = holding({ permissions });
    for (const kind of KINDS) {
      // oxlint-disable-next-line no-await-in-loop -- one caller at a time, so a failure says whose it is
      expect(await call(tokens[kind])).toBe('403 FORBIDDEN');
    }
  });

  it('needs neither the issuer nor the address for a test of sessions and API keys', async () => {
    workos = createTestWorkos({ permissions: [CLAIMS_READ] });
    vi.stubGlobal('fetch', workos.fetch());
    const { session, organizationKey, userKey, consent } = workos.tokens;
    expect(await call(session)).toMatchObject({ caller: CALLERS.session });
    expect(await call(organizationKey)).toMatchObject({ caller: CALLERS.organizationKey });
    expect(await call(userKey)).toMatchObject({ caller: CALLERS.userKey });
    expect(await call(consent)).toBe('401 UNAUTHORIZED');
  });

  it('answers nobody who asks with another key or another secret', async () => {
    const { session, consent, organizationKey } = workos.tokens;
    const wrong = [
      { ...workos.env, WORKOS_API_KEY: 'sk_OTHER' },
      { ...workos.env, WORKOS_CONNECT_CLIENT_SECRET: 'secret_OTHER' },
      { ...workos.env, WORKOS_CONNECT_CLIENT_ID: 'client_OTHER' },
    ];
    const answers = wrong.map(async (env) => {
      const app = applicationOf(() => ({
        apiKey: env.WORKOS_API_KEY,
        sessions: { issuer: env.WORKOS_SESSION_ISSUER, clients: [env.WORKOS_CLIENT_ID] },
        connect: { introspection: { [env.WORKOS_CONNECT_CLIENT_ID]: env.WORKOS_CONNECT_CLIENT_SECRET } },
      }));
      const asking = [session, consent, organizationKey].map(async (token) => {
        const answer = await call(token, '/v1/me', handlerOf(app));
        return typeof answer === 'string' ? answer : 'admitted';
      });
      return await Promise.all(asking);
    });
    const unavailable = '503 UPSTREAM_UNAVAILABLE';
    expect(await Promise.all(answers)).toEqual([
      [unavailable, unavailable, unavailable],
      ['admitted', unavailable, 'admitted'],
      ['admitted', unavailable, 'admitted'],
    ]);
    // An application with a secret answers for its own tokens.
    const own = applicationOf((env) => ({
      apiKey: env.WORKOS_API_KEY,
      connect: { introspection: { client_TEST: env.WORKOS_CONNECT_CLIENT_SECRET } },
    }));
    expect(await call(consent, '/v1/me', handlerOf(own))).toMatchObject({ caller: CALLERS.consent });
  });

  it('says what WorkOS was asked, and stops answering when the test says so', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const { asked, outage, tokens } = workos;
    await call(tokens.consent);
    expect(asked.toSorted()).toEqual([
      expect.stringMatching(/^GET \/authorization\/organization_memberships\/om_\w+\/role_assignments$/),
      'GET /authorization/organizations/org_TEST/roles',
      'GET /user_management/organization_memberships',
      'POST /oauth2/introspection',
    ]);

    outage.isDown = true;
    const refused = call(tokens.session);
    await vi.runAllTimersAsync();
    expect(await refused).toBe('503 UPSTREAM_UNAVAILABLE');
    outage.isDown = false;
    expect(await call(tokens.session)).toMatchObject({ caller: CALLERS.session });
  });

  it('leaves to others what `/workos` does not ask, what the project asks WorkOS too', async () => {
    const answering = workos.fetch(async (request) => new Response(`${request.url} ${await request.text()}`));
    const sent = { method: 'POST', body: 'Ana' };
    for (const url of ['https://api.workos.com/user_management/invitations', 'https://mail.example.test/']) {
      // oxlint-disable-next-line no-await-in-loop -- one address at a time, so a failure says which
      expect(await (await answering(url, sent)).text()).toBe(`${url} Ana`);
      // oxlint-disable-next-line no-await-in-loop -- the same address, with nobody else to answer
      await expect(workos.fetch()(url, sent)).rejects.toThrow(`Nothing answers POST ${url}`);
    }
  });
});

describe('the access of createTestWorkos', () => {
  const roles = {
    administrator: ['organization:invite', 'project:read', 'project:edit'],
    'project-editor': ['project:read', 'project:edit'],
    'project-viewer': ['project:read'],
  };
  const openProject = async (token: string, projectId = known.project(1)) =>
    await call(token, `/v1/projects/${projectId}`);

  it('has as many people as a test names, each with what they were given', async () => {
    holding({ roles });
    const eva = workos.sessionOf('user_EVA', { role: 'administrator' });
    const ana = workos.sessionOf('user_ANA');
    const luis = workos.sessionOf('user_LUIS');
    workos.register('workspace', known.workspace(1));
    workos.register('project', known.project(1), {
      parent: { type: 'workspace', id: known.workspace(1) },
      name: 'Atlas',
    });
    workos.grant('project', known.project(1), { user: 'user_ANA', role: 'project-editor' });
    workos.grant('project', known.project(1), {
      group: workos.group('Sales', ['user_LUIS']),
      role: 'project-viewer',
    });

    const readers = 'user_EVA, user_ANA project-editor, user_LUIS project-viewer Sales';
    const seen = await openProject(ana);
    expect((seen as { readers: string }).readers.split(', ').toSorted()).toEqual(
      readers.split(', ').toSorted()
    );
    expect(seen).toMatchObject({ actions: 'read edit', mayInvite: false });
    expect(await openProject(luis)).toMatchObject({ actions: 'read' });
    // Whoever has the role in the whole organization may do it to all that is in it.
    expect(await openProject(eva)).toMatchObject({ actions: 'read edit', mayInvite: true });
    expect(await openProject(workos.sessionOf('user_ZOE'))).toBe('403 FORBIDDEN');
    expect(await openProject(ana, known.project(2))).toBe('403 FORBIDDEN');
  });

  it('keeps what a person was given when their session is read again, and changes a role that is said again', async () => {
    holding({ roles });
    workos.register('project', known.project(1));
    workos.grant('project', known.project(1), { user: 'user_ANA', role: 'project-editor' });
    workos.sessionOf('user_ANA', { role: 'administrator' });
    expect(await openProject(workos.sessionOf('user_ANA'))).toMatchObject({
      actions: 'read edit',
      mayInvite: true,
    });

    workos.grant('project', known.project(1), { user: 'user_ANA', role: 'project-viewer' });
    expect(await openProject(workos.sessionOf('user_ANA', { role: 'member' }))).toMatchObject({
      actions: 'read',
      mayInvite: false,
    });
  });

  it('moves a resource that is registered again, with all it holds', async () => {
    holding({ roles: { ...roles, 'workspace-reader': ['project:read'] } });
    const ana = workos.sessionOf('user_ANA');
    for (const id of [known.workspace(1), known.workspace(2)]) {
      workos.register('workspace', id);
    }
    workos.grant('workspace', known.workspace(2), { user: 'user_ANA', role: 'workspace-reader' });
    workos.register('project', known.project(1), { parent: { type: 'workspace', id: known.workspace(1) } });
    expect(await openProject(ana)).toBe('403 FORBIDDEN');
    workos.register('project', known.project(1), { parent: { type: 'workspace', id: known.workspace(2) } });
    expect(await openProject(ana)).toMatchObject({ actions: 'read' });
  });

  it('keeps the people and the resources of each organization apart, in the same WorkOS', async () => {
    holding({ roles });
    workos.register('project', known.project(1));
    workos.grant('project', known.project(1), { user: 'user_ANA', role: 'project-editor' });
    expect(await openProject(workos.sessionOf('user_ANA'))).toMatchObject({ actions: 'read edit' });
    const elsewhere = workos.sessionOf('user_ANA', { organizationId: 'org_OTHER' });
    expect(await call(elsewhere)).toMatchObject({
      caller: 'session: user user_ANA of org_OTHER from client_APP',
    });
    expect(await openProject(elsewhere)).toBe('403 FORBIDDEN');
  });

  it.each<[mistake: string, why: string, make: () => unknown]>([
    ['an id WorkOS never wrote', 'user_TEST', () => workos.sessionOf('ana')],
    [
      'an organization of another service',
      'org_TEST',
      () => createTestWorkos({ permissions: [], organizationId: 'acme' }),
    ],
    ['a role nobody stated', 'state in roles', () => workos.sessionOf('user_ANA', { role: 'owner' })],
    [
      'a resource nobody registered',
      `no project ${known.project(1)}`,
      () => workos.grant('project', known.project(1), { user: 'user_ANA', role: 'member' }),
    ],
    [
      'a parent nobody registered',
      `project ${known.project(1)} in workspace ${known.workspace(1)}`,
      () =>
        workos.register('project', known.project(1), {
          parent: { type: 'workspace', id: known.workspace(1) },
        }),
    ],
    [
      'a role of one type of resource given on another',
      'project-editor is for resources of the type project',
      () => {
        holding({ roles });
        workos.register('workspace', known.workspace(1));
        workos.register('project', known.project(1), {
          parent: { type: 'workspace', id: known.workspace(1) },
        });
        workos.grant('project', known.project(1), { user: 'user_ANA', role: 'project-editor' });
        workos.grant('workspace', known.workspace(1), { user: 'user_ANA', role: 'project-editor' });
      },
    ],
    [
      'a role of the organization given on a project',
      'member is for resources of the type organization',
      () => {
        workos.register('project', known.project(1));
        workos.grant('project', known.project(1), { user: 'user_ANA', role: 'member' });
      },
    ],
    [
      'a group nobody made',
      'no group Sales',
      () => {
        workos.register('project', known.project(1));
        workos.grant('project', known.project(1), { group: 'Sales', role: 'member' });
      },
    ],
  ])('says what is wrong with %s', (_mistake, why, make) => {
    expect(make).toThrow(TypeError);
    expect(make).toThrow(why);
  });
});

describe('the accounts of createTestWorkos', () => {
  const list = async (token: string, query = '') => await call(token, `/v1/claims${query}`);

  it('keeps the accounts an organization connects, and seals a new password over the old one', async () => {
    const { session } = workos.tokens;
    expect(await list(session)).toBe('403 FORBIDDEN');
    const first = await workos.connect(logins, { username: 'ana', password: 'first' });
    expect(await list(session)).toEqual({ signedInAs: 'ana:first' });
    const second = await workos.connect(logins, { username: 'eva', password: 'other' });
    expect(await list(session)).toBe('400 INVALID_INPUT');
    expect(await list(session, `?connectionId=${second}`)).toEqual({ signedInAs: 'eva:other' });

    const own = logins.of(workos.env, workos.organizationId);
    const before = await own.login({ key: '' });
    expect(await workos.connect(logins, { username: 'ana', password: 'changed' })).toBe(first);
    const after = await own.login({ key: '' });
    expect(after?.login.password).toBe('changed');
    expect(after?.revision).not.toEqual(before?.revision);

    expect(workos.disconnect(second)).toBe(true);
    expect(workos.disconnect(second)).toBe(false);
    expect(await list(session)).toEqual({ signedInAs: 'ana:changed' });
  });

  it('asks WorkOS and the Vault for one, after who calls', async () => {
    await workos.connect(logins, { username: 'ana', password: 'first' });
    await call(workos.tokens.session);
    const whoCalls = workos.asked.splice(0).length;
    await call(workos.tokens.session, '/v1/claims');
    expect(workos.asked.slice(whoCalls)).toEqual([
      'GET /authorization/resources',
      'GET /vault/v1/kv/name/acme-org_TEST',
    ]);
  });

  it('pages a list as WorkOS does, whose next page is in `after` only when the question states the order', async () => {
    const connect = async (username: string) =>
      await workos.connect(logins, { username, password: 'secret' });
    const [ana, eva, luis] = [await connect('ana'), await connect('eva'), await connect('luis')];
    const page = async (query: string) => {
      const connected =
        'https://api.workos.com/authorization/resources?resource_type_slug=integration&limit=2';
      const answer = await workos.fetch()(`${connected}${query}`, {
        headers: { authorization: `Bearer ${workos.env.WORKOS_API_KEY}` },
      });
      const { data, list_metadata: cursors } = (await answer.json()) as {
        data: { id: string }[];
        list_metadata: object;
      };
      return { ids: data.map(({ id }) => id), cursors };
    };
    expect(await page('&order=desc')).toEqual({ ids: [luis, eva], cursors: { before: null, after: eva } });
    expect(await page(`&order=desc&after=${eva}`)).toEqual({
      ids: [ana],
      cursors: { before: null, after: null },
    });
    expect(await page('')).toEqual({ ids: [luis, eva], cursors: { before: eva, after: null } });
    expect(await page(`&before=${eva}`)).toEqual({ ids: [ana], cursors: { before: null, after: null } });
  });
});
