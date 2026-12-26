/**
 * The projects of the access guide, from the request of a person to WorkOS and back: created, shared, moved and deleted
 * through the API, with the project's own `verifier.ts` and `policy.ts`. Only WorkOS and the table are invented.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import type { PolicyProvider } from '../../src';
import { definePolicy, defineHandler, nube, standardErrors, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { createTestHandler, createTestWorkos } from '../../src/testing';
import { workosPolicy, workosAuth } from '../../src/workos';
import { known, ProjectId, WorkspaceId } from '../ids';

const ORIGIN = 'https://projects.example.test';
const ISSUER = 'https://auth.example.test';
type Env = ReturnType<typeof createTestWorkos>['env'];

/** The table of the projects, whose next write fails when a test says so. */
let rows: Map<string, { organizationId: string; workspaceId: string; name: string }>;
let isTableDown: boolean;
const written = (write: () => void): void => {
  if (isTableDown) {
    throw new Error('The database is out of reach.');
  }
  write();
};

const policy = definePolicy({
  resources: {
    workspace: { actions: ['read', 'create-project'], roles: ['workspace-admin'] },
    project: {
      parent: 'workspace',
      actions: ['read', 'edit', 'share', 'delete'],
      roles: ['project-owner', 'project-editor', 'project-viewer'],
    },
  },
  provider: workosPolicy<Env>((env) => ({ apiKey: env.WORKOS_API_KEY })) as PolicyProvider,
});
const base = nube({
  name: 'projects',
  namespace: 'projects',
  title: 'Projects',
  version: '1',
  origin: ORIGIN,
  tokens: {
    issuer: ISSUER,
    ...workosAuth<Env>((env) => ({
      apiKey: env.WORKOS_API_KEY,
      sessions: { issuer: env.WORKOS_SESSION_ISSUER, clients: [env.WORKOS_CLIENT_ID] },
    })),
  },
  errors: standardErrors,
  policy,
});
const Role = t.Enum(['project-editor', 'project-viewer']);

const createProject = defineHandler({
  description: 'Create a project in a workspace.',
  permissions: false,
  access: { action: 'create-project', resource: 'workspace', id: 'workspaceId' },
  actorKinds: ['user'],
  input: { workspaceId: WorkspaceId.schema, name: t.String() },
  output: { id: ProjectId.schema },
  async handler({ input: { workspaceId, name }, principal, access: asked }) {
    const id = ProjectId.create();
    await asked.register('project', id, { parent: { type: 'workspace', id: workspaceId }, name });
    await asked.grant('project', id, { user: principal.actorId, role: 'project-owner' });
    written(() => rows.set(id, { organizationId: principal.organizationId, workspaceId, name }));
    return { id };
  },
});
const listProjects = defineHandler({
  description: 'List the projects of a workspace the caller can read.',
  permissions: false,
  input: { workspaceId: WorkspaceId.schema },
  output: { names: t.Array(t.String()) },
  async handler({ input: { workspaceId }, principal, access: asked }) {
    const ids = await asked.list('read', 'project', { type: 'workspace', id: workspaceId });
    const own = [...rows].filter(
      ([id, row]) => row.organizationId === principal.organizationId && ids.includes(id)
    );
    return { names: own.map(([, { name }]) => name) };
  },
});
const getProject = defineHandler({
  description: 'Read a project, what the caller may do to it and who else can read it.',
  permissions: false,
  access: { action: 'read', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema },
  output: { workspaceId: t.String(), actions: t.Array(t.String()), people: t.Array(t.String()) },
  async handler({ input: { projectId }, access: asked }) {
    const people = await asked.listPeople('project', projectId, 'read');
    return {
      workspaceId: rows.get(projectId)?.workspaceId ?? '',
      actions: await asked.listActions('project', projectId),
      people: people
        .map(({ id, role = 'by another', group }) => `${id} ${role}${group ? ` in ${group.name}` : ''}`)
        .toSorted(),
    };
  },
});
const shareProject = defineHandler({
  description: 'Give a colleague or a group a role on a project, or take it back.',
  permissions: false,
  access: { action: 'share', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema, holderId: t.String(), role: t.Optional(Role) },
  async handler({ input: { projectId, holderId, role }, access: asked }) {
    const holder = holderId.startsWith('group_') ? { group: holderId } : { user: holderId };
    await (role
      ? asked.grant('project', projectId, { ...holder, role })
      : asked.revoke('project', projectId, holder));
  },
});
const moveProject = defineHandler({
  description: 'Move a project to another workspace.',
  permissions: false,
  access: { action: 'edit', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema, workspaceId: WorkspaceId.schema },
  async handler({ input: { projectId, workspaceId }, access: asked, errors }) {
    if (!(await asked.check('create-project', 'workspace', workspaceId))) {
      throw errors.FORBIDDEN();
    }
    const row = rows.get(projectId);
    written(() => row && rows.set(projectId, { ...row, workspaceId }));
    await asked.register('project', projectId, { parent: { type: 'workspace', id: workspaceId } });
  },
});
const deleteProject = defineHandler({
  description: 'Delete a project.',
  permissions: false,
  access: { action: 'delete', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema },
  async handler({ input: { projectId }, access: asked }) {
    written(() => rows.delete(projectId));
    await asked.unregister('project', projectId);
  },
});
const IN_WORKSPACE = '/v1/workspaces/{workspaceId}/projects';
const app = base
  .mount(
    bindRoute(base, createProject, { method: 'POST', path: IN_WORKSPACE, name: 'createProject' }),
    bindRoute(base, listProjects, { method: 'GET', path: IN_WORKSPACE, name: 'listProjects' }),
    bindRoute(base, getProject, { method: 'GET', path: '/v1/projects/{projectId}', name: 'getProject' }),
    bindRoute(base, shareProject, {
      method: 'PUT',
      path: '/v1/projects/{projectId}/people/{holderId}',
      name: 'shareProject',
    }),
    bindRoute(base, moveProject, {
      method: 'PUT',
      path: '/v1/projects/{projectId}/workspace',
      name: 'moveProject',
    }),
    bindRoute(base, deleteProject, {
      method: 'DELETE',
      path: '/v1/projects/{projectId}',
      name: 'deleteProject',
    })
  )
  .build();
const handler = createTestHandler(app);

const everything = ['project:read', 'project:edit', 'project:share', 'project:delete'];
const roles = {
  'workspace-admin': ['workspace:read', 'workspace:create-project', ...everything],
  'project-owner': everything,
  'project-editor': ['project:read', 'project:edit'],
  'project-viewer': ['project:read'],
};
let workos: ReturnType<typeof createTestWorkos>;
/** The request to WorkOS that fails, by its method, path and query, however often it is sent. */
let failing: RegExp | undefined;

/** What the API answers a person: its body, or its status and the code of its refusal. */
const call = async (person: string, method: string, path: string, body?: object) => {
  const authorization = `Bearer ${workos.sessionOf(person)}`;
  const sent = body
    ? { headers: { authorization, 'content-type': 'application/json' }, body: JSON.stringify(body) }
    : { headers: { authorization } };
  const response = await handler(new Request(`${ORIGIN}${path}`, { method, ...sent }), workos.env as never);
  const text = await response.text();
  const answer = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  return response.ok ? answer : `${response.status} ${String(answer.code)}`;
};
const [ANA, LUIS, EVA] = ['user_ANA', 'user_LUIS', 'user_EVA'];
const create = async (name: string, workspaceId = known.workspace(1)) =>
  await call(ANA, 'POST', `/v1/workspaces/${workspaceId}/projects`, { name });
const listed = async (person: string, workspaceId = known.workspace(1)) =>
  await call(person, 'GET', `/v1/workspaces/${workspaceId}/projects`);
const open = async (person: string, id: string) => await call(person, 'GET', `/v1/projects/${id}`);
const share = async (person: string, id: string, holderId: string, role?: string) =>
  await call(person, 'PUT', `/v1/projects/${id}/people/${holderId}`, { role });
const move = async (person: string, id: string, workspaceId: string) =>
  await call(person, 'PUT', `/v1/projects/${id}/workspace`, { workspaceId });
/** A project of Ana in her first workspace. */
const project = async (): Promise<string> => ((await create('Atlas')) as { id: string }).id;

/** Three people of an organization. Ana administers both workspaces, Eva the second, and Luis neither. */
beforeEach(() => {
  rows = new Map();
  isTableDown = false;
  failing = undefined;
  workos = createTestWorkos({ issuer: ISSUER, origin: ORIGIN, permissions: [], roles });
  for (const id of [known.workspace(1), known.workspace(2)]) {
    workos.register('workspace', id);
    workos.grant('workspace', id, { user: ANA, role: 'workspace-admin' });
  }
  workos.grant('workspace', known.workspace(2), { user: EVA, role: 'workspace-admin' });
  workos.sessionOf(LUIS);
  const answering = workos.fetch();
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const { pathname, search } = new URL(request.url);
    const isFailing = failing?.test(`${request.method} ${pathname}${search}`);
    return isFailing ? new Response(null, { status: 500 }) : await answering(request);
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a project that people share', () => {
  it('is of whoever creates it, and nobody else sees it until they are given a role', async () => {
    const id = await project();
    expect(await open(ANA, id)).toEqual({
      workspaceId: known.workspace(1),
      actions: ['read', 'edit', 'share', 'delete'],
      people: ['user_ANA project-owner'],
    });
    expect(await open(LUIS, id)).toBe('403 FORBIDDEN');
    expect(await listed(ANA)).toEqual({ names: ['Atlas'] });
    expect(await listed(LUIS)).toEqual({ names: [] });
    expect(await call(LUIS, 'POST', `/v1/workspaces/${known.workspace(1)}/projects`, { name: 'Mine' })).toBe(
      '403 FORBIDDEN'
    );

    expect(await share(ANA, id, LUIS, 'project-editor')).toEqual({});
    expect(await open(LUIS, id)).toMatchObject({ actions: ['read', 'edit'] });
    expect(await listed(LUIS)).toEqual({ names: ['Atlas'] });
    expect(await share(LUIS, id, EVA, 'project-viewer')).toBe('403 FORBIDDEN');
  });

  it('leaves a person one role on it, and none when it is taken back, however often it is said', async () => {
    const id = await project();
    for (const role of ['project-editor', 'project-viewer', 'project-viewer']) {
      // oxlint-disable-next-line no-await-in-loop -- each role takes the place of the one before it
      expect(await share(ANA, id, LUIS, role)).toEqual({});
    }
    expect(await open(LUIS, id)).toMatchObject({
      actions: ['read'],
      people: ['user_ANA project-owner', 'user_LUIS project-viewer'],
    });
    for (const _again of [1, 2]) {
      // oxlint-disable-next-line no-await-in-loop -- the second time finds nothing to take
      expect(await share(ANA, id, LUIS)).toEqual({});
    }
    expect(await open(LUIS, id)).toBe('403 FORBIDDEN');
  });

  it('leaves a person one role when two changes of theirs overlap', async () => {
    const id = await project();
    await Promise.all([share(ANA, id, LUIS, 'project-editor'), share(ANA, id, LUIS, 'project-viewer')]);
    const { actions, people } = (await open(LUIS, id)) as { actions: string[]; people: string[] };
    // Whichever came last, what they may do is what the page says they are.
    expect(actions.includes('edit')).toBe(people.includes('user_LUIS project-editor'));
    await share(ANA, id, LUIS);
    expect(await open(LUIS, id)).toBe('403 FORBIDDEN');
  });

  it('is shared with a group, whose people keep what they were given themselves', async () => {
    const id = await project();
    const sales = workos.group('Sales', [LUIS, EVA]);
    await share(ANA, id, EVA, 'project-editor');
    expect(await share(ANA, id, sales, 'project-viewer')).toEqual({});
    expect(await open(LUIS, id)).toMatchObject({
      people: ['user_ANA project-owner', 'user_EVA project-editor', 'user_LUIS project-viewer in Sales'],
    });
    // Luis has a role of his own beside that of his group, and loses his own alone.
    await share(ANA, id, LUIS, 'project-editor');
    expect(await open(LUIS, id)).toMatchObject({ actions: ['read', 'edit'] });
    await share(ANA, id, LUIS);
    expect(await open(LUIS, id)).toMatchObject({ actions: ['read'] });
    await share(ANA, id, sales);
    expect(await open(LUIS, id)).toBe('403 FORBIDDEN');
    expect(await open(EVA, id)).toMatchObject({ actions: ['read', 'edit'] });
  });

  it('is given to nobody outside the organization, whatever id they are named by', async () => {
    const id = await project();
    workos.sessionOf('user_ZOE', { organizationId: 'org_OTHER' });
    for (const stranger of ['user_ZOE', 'user_NOBODY', 'group_none']) {
      // oxlint-disable-next-line no-await-in-loop -- one stranger at a time, so a failure says which
      expect(await share(ANA, id, stranger, 'project-viewer')).toBe('400 INVALID_INPUT');
    }
    expect(await open(ANA, id)).toMatchObject({ people: ['user_ANA project-owner'] });
  });

  it('moves with the roles people have on it, to whoever administers where it goes', async () => {
    const id = await project();
    await share(ANA, id, LUIS, 'project-editor');
    expect(await open(EVA, id)).toBe('403 FORBIDDEN');
    // Luis may edit it, and may put nothing in the other workspace.
    expect(await move(LUIS, id, known.workspace(2))).toBe('403 FORBIDDEN');
    expect(await move(ANA, id, known.workspace(2))).toEqual({});
    expect(await open(EVA, id)).toMatchObject({
      workspaceId: known.workspace(2),
      people: ['user_ANA project-owner', 'user_EVA by another', 'user_LUIS project-editor'],
    });
    expect([
      await listed(EVA, known.workspace(2)),
      await listed(LUIS, known.workspace(2)),
      await listed(ANA),
    ]).toEqual([{ names: ['Atlas'] }, { names: ['Atlas'] }, { names: [] }]);
  });

  it('is gone for everybody once it is deleted', async () => {
    const id = await project();
    await share(ANA, id, LUIS, 'project-editor');
    expect(await call(LUIS, 'DELETE', `/v1/projects/${id}`)).toBe('403 FORBIDDEN');
    expect(await call(ANA, 'DELETE', `/v1/projects/${id}`)).toEqual({});
    expect([await open(ANA, id), await open(LUIS, id)]).toEqual(['403 FORBIDDEN', '403 FORBIDDEN']);
    expect(await listed(ANA)).toEqual({ names: [] });
  });
});

describe('a call that fails half way', () => {
  it.each([
    ['WorkOS takes no resource', /^POST \/authorization\/resources$/],
    ['WorkOS gives no role', /^PATCH .*role_assignments$/],
    ['the table takes no row', undefined],
  ])('creates nothing that anybody sees when %s, and another project the next time', async (_what, step) => {
    failing = step;
    isTableDown = !step;
    expect(await create('Atlas')).toBe(step ? '503 UPSTREAM_UNAVAILABLE' : '500 INTERNAL_ERROR');
    [failing, isTableDown] = [undefined, false];
    expect(rows.size).toBe(0);
    expect(await listed(ANA)).toEqual({ names: [] });
    await create('Atlas');
    expect(await listed(ANA)).toEqual({ names: ['Atlas'] });
  });

  it.each([
    ['who it is for', /organization_memberships\?user_id=user_LUIS/],
    ['whether it took the change', /^PATCH .*role_assignments$/],
  ])('changes no role when WorkOS does not answer %s, and changes it the next time', async (_what, step) => {
    const id = await project();
    await share(ANA, id, LUIS, 'project-viewer');
    failing = step;
    expect(await share(ANA, id, LUIS, 'project-editor')).toBe('503 UPSTREAM_UNAVAILABLE');
    failing = undefined;
    expect(await open(LUIS, id)).toMatchObject({ actions: ['read'] });
    expect(await share(ANA, id, LUIS, 'project-editor')).toEqual({});
    expect(await open(LUIS, id)).toMatchObject({ actions: ['read', 'edit'] });
  });

  it('lets whoever was moving a project finish, with its row in the new place and its access in the old', async () => {
    const id = await project();
    failing = /^PATCH \/authorization\/organizations\//;
    expect(await move(ANA, id, known.workspace(2))).toBe('503 UPSTREAM_UNAVAILABLE');
    failing = undefined;
    expect(await open(ANA, id)).toMatchObject({ workspaceId: known.workspace(2) });
    expect(await open(EVA, id)).toBe('403 FORBIDDEN');
    expect(await move(ANA, id, known.workspace(2))).toEqual({});
    expect(await open(EVA, id)).toMatchObject({ workspaceId: known.workspace(2) });
  });

  it.each([
    ['the table keeps the row', undefined, 1],
    ['WorkOS keeps the resource', /^DELETE /, 0],
  ])('lets whoever was deleting a project finish when %s', async (_what, step, left) => {
    const id = await project();
    failing = step;
    isTableDown = !step;
    expect(await call(ANA, 'DELETE', `/v1/projects/${id}`)).toBe(
      step ? '503 UPSTREAM_UNAVAILABLE' : '500 INTERNAL_ERROR'
    );
    [failing, isTableDown] = [undefined, false];
    expect(rows.size).toBe(left);
    expect(await call(ANA, 'DELETE', `/v1/projects/${id}`)).toEqual({});
    expect(rows.size).toBe(0);
    expect(await open(ANA, id)).toBe('403 FORBIDDEN');
  });
});
