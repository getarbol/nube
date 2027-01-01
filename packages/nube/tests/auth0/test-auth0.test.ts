/**
 * `createTestAuth0`: a project whose callers Auth0 signs in and whose access Auth0 FGA decides, tested as it
 * would test itself, with its own `auth0Auth` and `auth0Policy`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import type { PolicyProvider } from '../../src';
import { defineAuth, defineErrors, defineHandler, definePolicy, nube, t } from '../../src';
import { auth0Auth, auth0Policy } from '../../src/auth0';
import type { Auth0AuthSettings } from '../../src/auth0';
import { bindRoute } from '../../src/bind';
import { mcp } from '../../src/mcp';
import { createTestAuth0, createTestHandler, createTestWorkos } from '../../src/testing';
import type { TestAuth0Options } from '../../src/testing';
import { workosAuth } from '../../src/workos';
import { known, ProjectId } from '../ids';

type Env = ReturnType<typeof createTestAuth0>['env'];
const ORIGIN = 'https://notebook.example.test';
const ISSUER = 'https://auth.example.test/';
const NOTES_READ = 'notebook:notes:read';
const NOTES_WRITE = 'notebook:notes:write';

/** Says who calls, and what they may do. */
const whoAmI = defineHandler({
  description: 'Say who calls.',
  permissions: [NOTES_READ],
  conditionalScopes: [NOTES_WRITE],
  output: { caller: t.String(), scopes: t.String() },
  mcp: 'get_me',
  handler({ principal: { actorKind, actorId, organizationId }, authority }) {
    return {
      caller: `${authority?.credential}: ${actorKind} ${actorId} of ${organizationId} from ${authority?.clientId}`,
      scopes: authority?.scopes.join(' ') ?? '',
    };
  },
});
/** Shares a project, which says that all of `auth0Policy` works from a handler. */
const shareProject = defineHandler({
  description: 'Give a colleague a role on a project, and say who can read it.',
  permissions: false,
  access: { action: 'share', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema, userId: t.String() },
  output: { actions: t.Array(t.String()), people: t.Array(t.String()), projects: t.Array(t.String()) },
  async handler({ input: { projectId, userId }, access }) {
    await access.grant('project', projectId, { user: userId, role: 'project-viewer' });
    const people = await access.listPeople('project', projectId, 'read');
    return {
      actions: await access.listActions('project', projectId),
      people: people.map(({ id, role }) => `${id} ${role}`).toSorted(),
      projects: [...(await access.list('read', 'project'))],
    };
  },
});
const policy = definePolicy({
  resources: {
    project: { actions: ['read', 'share'], roles: ['project-owner', 'project-viewer'] },
  },
  provider: auth0Policy<Env>((env) => ({
    url: env.FGA_API_URL,
    storeId: env.FGA_STORE_ID,
    clientId: env.FGA_CLIENT_ID,
    clientSecret: env.FGA_CLIENT_SECRET,
  })) as PolicyProvider,
});

/** The project, with what its `auth.ts` gives `defineAuth`. */
const applicationWith = (verifier: Parameters<typeof defineAuth<Env>>[0]) => {
  const base = nube<Env>({
    name: 'notebook',
    namespace: 'notebook',
    title: 'Notebook',
    version: '1',
    origin: ORIGIN,
    tokens: { issuer: ISSUER, ...defineAuth<Env>(verifier) },
    errors: defineErrors({}),
    policy,
  });
  return base
    .mount(
      bindRoute(base, whoAmI, { method: 'GET', path: '/v1/me', name: 'getMe' }),
      bindRoute(base, shareProject, {
        method: 'POST',
        path: '/v1/projects/{projectId}/people',
        name: 'shareProject',
      }),
    )
    .build();
};
const createApplication = (settings: (env: Env) => Auth0AuthSettings) =>
  applicationWith(auth0Auth<Env>(settings));
const everyone = createApplication((env) => ({ sessions: { clients: [env.AUTH0_CLIENT_ID] }, connect: {} }));

/** Auth0, with a person who may read notes unless the test says otherwise. */
const startAuth0 = (options: Partial<TestAuth0Options> = {}) => {
  const auth0 = createTestAuth0({ issuer: ISSUER, origin: ORIGIN, permissions: [NOTES_READ], ...options });
  vi.stubGlobal('fetch', auth0.fetch());
  return auth0;
};
/** What the API answers a caller: its body, or its refusal. */
const call = async (
  auth0: ReturnType<typeof createTestAuth0>,
  token: string,
  { app = everyone, path = '/v1/me', body = undefined as object | undefined } = {},
) => {
  const handler = createTestHandler(app, { basePath: '/api', transports: [mcp({ scope: false })] });
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const init = body ? { method: 'POST', body: JSON.stringify(body) } : {};
  const response = await handler(new Request(`${ORIGIN}/api${path}`, { ...init, headers }), auth0.env);
  const { code, ...answer } = (await response.json()) as Record<string, unknown>;
  return code ? `${response.status} ${String(code)}` : answer;
};
/** What the MCP tool answers a caller, or the status of its refusal. */
const callTool = async (auth0: ReturnType<typeof createTestAuth0>, token: string) => {
  const handler = createTestHandler(everyone, { basePath: '/api', transports: [mcp({ scope: false })] });
  const request = new Request(`${ORIGIN}/mcp`, {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_me' } }),
  });
  const response = await handler(request, auth0.env);
  return response.ok ? await response.text() : `${response.status}`;
};

const SESSION = 'session: user auth0|TEST of org_TEST from APP';
const CONSENT = 'consent: user auth0|TEST of org_TEST from tpc_TEST';
const MACHINE = 'machine: service ROBOT of org_TEST from ROBOT';

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('who calls', () => {
  it('has a caller of each kind, whom the verifier of the project admits as who they are', async () => {
    const auth0 = startAuth0();
    const { session, consent, machine } = auth0.tokens;
    expect(await call(auth0, session)).toEqual({ caller: SESSION, scopes: NOTES_READ });
    expect(await call(auth0, consent)).toEqual({ caller: CONSENT, scopes: NOTES_READ });
    expect(await call(auth0, machine)).toEqual({ caller: MACHINE, scopes: NOTES_READ });
    expect(auth0.asked).toEqual([]);
    expect(await callTool(auth0, consent)).toBe('401');
    const assistant = startAuth0({ audience: `${ORIGIN}/mcp` });
    expect(await callTool(assistant, assistant.tokens.consent)).toContain(CONSENT);
  });

  it('leaves the decision to the verifier of the project', async () => {
    const auth0 = startAuth0({ clientId: 'tpc_OTHER', sessions: { clients: ['WEB'] } });
    const { session, consent, machine } = auth0.tokens;
    const nobody = createApplication(() => ({}));
    expect(await call(auth0, session, { app: nobody })).toBe('401 UNAUTHORIZED');
    expect(await call(auth0, consent, { app: nobody })).toBe('401 UNAUTHORIZED');
    expect(await call(auth0, machine, { app: nobody })).toMatchObject({ caller: MACHINE });
    const listed = createApplication(() => ({
      sessions: { clients: ['WEB'] },
      connect: { clients: ['tpc_TEST'] },
    }));
    expect(await call(auth0, session, { app: listed })).toMatchObject({
      caller: SESSION.replace('APP', 'WEB'),
    });
    expect(await call(auth0, consent, { app: listed })).toBe('401 UNAUTHORIZED');
  });

  it('gives everybody the scopes the test says, or one person their own', async () => {
    const auth0 = startAuth0({ permissions: [] });
    for (const token of [auth0.tokens.session, auth0.tokens.consent, auth0.tokens.machine]) {
      expect(await call(auth0, token)).toBe('403 FORBIDDEN');
    }
    const writer = auth0.createSession('auth0|EVA', { permissions: [NOTES_READ, NOTES_WRITE] });
    expect(await call(auth0, writer)).toEqual({
      caller: 'session: user auth0|EVA of org_TEST from APP',
      scopes: `${NOTES_READ} ${NOTES_WRITE}`,
    });
  });

  it('stands in for a tenant without organizations, and says which ids Auth0 writes', async () => {
    const auth0 = startAuth0({ namesOrganization: false, organizationId: 'acme' });
    const alone = createApplication((env) => ({
      sessions: { clients: [env.AUTH0_CLIENT_ID] },
      organizationId: 'acme',
    }));
    expect(await call(auth0, auth0.tokens.session, { app: alone })).toMatchObject({
      caller: SESSION.replace('org_TEST', 'acme'),
    });
    expect(await call(auth0, auth0.tokens.session)).toBe('401 UNAUTHORIZED');
    expect(() => auth0.createSession('auth0|EVA', { organizationId: 'org_OTHER' })).toThrow('no token names');
    expect(() => startAuth0({ organizationId: 'acme' }).tokens.session).toThrow('such as org_TEST');
    expect(() => startAuth0().createSession('eva')).toThrow('such as auth0|TEST');
  });

  it('answers what /auth0 asks alone, and the rest with what the test gives', async () => {
    const auth0 = startAuth0();
    await expect(auth0.fetch()('https://portal.example.test/')).rejects.toThrow('Nothing answers GET');
    const both = auth0.fetch(() => new Response('portal'));
    expect(await (await both('https://portal.example.test/')).text()).toBe('portal');
  });
});

describe('what they reach', () => {
  const roles = {
    'project-owner': ['project:read', 'project:share'],
    'project-viewer': ['project:read'],
  };
  const share = async (
    auth0: ReturnType<typeof createTestAuth0>,
    token: string,
    userId = 'auth0|LUIS',
    id = known.project(1),
  ) => await call(auth0, token, { path: `/v1/projects/${id}/people`, body: { userId } });

  it('answers the project as Auth0 FGA does, and counts what its handlers write', async () => {
    const auth0 = startAuth0({ roles });
    auth0.register('project', known.project(1));
    auth0.grant('project', known.project(1), { user: 'auth0|ANA', role: 'project-owner' });
    const [ana, luis] = [auth0.createSession('auth0|ANA'), auth0.createSession('auth0|LUIS')];
    expect(await share(auth0, luis)).toBe('403 FORBIDDEN');
    expect(await share(auth0, ana)).toEqual({
      actions: ['read', 'share'],
      people: ['auth0|ANA project-owner', 'auth0|LUIS project-viewer'],
      projects: [known.project(1)],
    });
    expect(await share(auth0, luis)).toBe('403 FORBIDDEN');
    expect(await share(auth0, ana, 'auth0|STRANGER')).toBe('400 INVALID_INPUT');
    expect(await share(auth0, ana, 'auth0|LUIS', known.project(2))).toBe('403 FORBIDDEN');
    expect(await share(auth0, auth0.createSession('auth0|ANA', { organizationId: 'org_OTHER' }))).toBe(
      '403 FORBIDDEN',
    );
  });

  it('makes a group, and stops answering when the test says so', async () => {
    const auth0 = startAuth0({ roles });
    auth0.register('project', known.project(1));
    const group = auth0.group('owners', ['auth0|ANA']);
    auth0.grant('project', known.project(1), { group, role: 'project-owner' });
    const [ana] = [auth0.createSession('auth0|ANA'), auth0.createSession('auth0|LUIS')];
    expect(await share(auth0, ana)).toMatchObject({ actions: ['read', 'share'] });
    auth0.outage.isDown = true;
    expect(await share(auth0, ana)).toBe('503 UPSTREAM_UNAVAILABLE');
    expect(await call(auth0, ana)).toMatchObject({ scopes: NOTES_READ });
  });

  it('decides about people that another service signs in', async () => {
    const auth0 = createTestAuth0({ issuer: ISSUER, origin: ORIGIN, permissions: [], roles });
    const workos = createTestWorkos({ issuer: ISSUER, origin: ORIGIN, permissions: [] });
    vi.stubGlobal('fetch', workos.fetch(auth0.fetch()));
    const app = applicationWith(
      workosAuth<Env>(() => ({
        apiKey: workos.env.WORKOS_API_KEY,
        sessions: { issuer: workos.env.WORKOS_SESSION_ISSUER, clients: [workos.env.WORKOS_CLIENT_ID] },
      })),
    );
    auth0.register('project', known.project(1));
    auth0.group('owners', ['user_ANA']);
    auth0.grant('project', known.project(1), { group: 'owners', role: 'project-owner' });
    auth0.grant('project', known.project(1), { user: 'user_LUIS', role: 'project-viewer' });
    const path = `/v1/projects/${known.project(1)}/people`;
    const answered = await call(auth0, workos.createSession('user_ANA'), {
      app,
      path,
      body: { userId: 'user_LUIS' },
    });
    expect(answered).toMatchObject({ people: ['user_ANA project-owner', 'user_LUIS project-viewer'] });
    expect(
      await call(auth0, workos.createSession('user_LUIS'), { app, path, body: { userId: 'user_ANA' } }),
    ).toBe('403 FORBIDDEN');
  });

  it('says what a test forgot, before anything is asked', () => {
    const auth0 = startAuth0({ roles });
    const role = 'project-owner';
    expect(() => auth0.grant('project', known.project(1), { user: 'auth0|ANA', role })).toThrow(
      'register it before',
    );
    auth0.register('project', known.project(1));
    expect(() => auth0.grant('project', known.project(1), { user: 'auth0|ANA', role: 'boss' })).toThrow(
      'state in roles what it lets people do',
    );
    expect(() => auth0.grant('project', known.project(1), { group: 'owners', role })).toThrow(
      'group() makes one',
    );
    const parent = { type: 'workspace', id: known.workspace(1) };
    expect(() => auth0.register('project', known.project(1), { parent })).toThrow(
      'register what holds it first',
    );
    const long = 'x'.repeat(249);
    expect(() => auth0.register('project', long)).toThrow('at most 256 characters with its type');
    expect(() => auth0.group('the owners', [])).toThrow('has no space');
    expect(() => auth0.grant('project', known.project(1), { user: '*', role })).toThrow(
      'a store holds no user:*',
    );
  });

  it('refuses a request about an id longer than a store takes', async () => {
    const auth0 = startAuth0({ roles });
    const ask = async (question: string, asked: object) => {
      const response = await fetch(`${auth0.env.FGA_API_URL}/stores/${auth0.env.FGA_STORE_ID}/${question}`, {
        method: 'POST',
        headers: { authorization: 'Bearer token_FGA' },
        body: JSON.stringify(asked),
      });
      return response.status;
    };
    const about = (length: number) => ({
      user: 'user:auth0|ANA',
      relation: 'read',
      object: `project:${'x'.repeat(length - 'project:'.length)}`,
    });
    const checking = (length: number) => ({ checks: [{ correlation_id: '0', tuple_key: about(length) }] });
    expect(await ask('batch-check', checking(256))).toBe(200);
    expect(await ask('batch-check', checking(257))).toBe(400);
    expect(await ask('read', { tuple_key: about(257) })).toBe(400);
    const user = `user:${'x'.repeat(508)}`;
    expect(await ask('list-objects', { user, relation: 'read', type: 'project' })).toBe(400);
  });
});
