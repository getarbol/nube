/**
 * What `workosPolicy` sends WorkOS when a handler says what exists and who has a role, and when it asks about
 * one resource: each request by its method, path and body, against a stand-in that answers from a table.
 */
import { afterEach, beforeEach, expect, it, vi } from 'bun:test';

import type { AccessContext, AccessGrant } from '../../src';
import { workosPolicy } from '../../src/workos';
import { known } from '../ids';

/**
 * What WorkOS answers, by method and path: a JSON object, a list, or the status alone, which may depend on
 * what it was sent. Anything else is a 404.
 */
let answers: Record<string, object | number | ((body: never) => number)>;
/** What it was asked, in order. */
let asked: { request: string; query: Record<string, string>; body: unknown }[];

beforeEach(() => {
  answers = {};
  asked = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const { pathname, searchParams } = new URL(String(input));
    const request = `${init.method} ${pathname}`;
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer service-key');
    expect(headers.has('content-type')).toBe(init.body !== undefined);
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
    asked.push({ request, query: Object.fromEntries(searchParams), body });
    const stated = answers[request] ?? 404;
    const answer = typeof stated === 'function' ? stated(body as never) : stated;
    if (typeof answer === 'number') {
      return new Response(null, { status: answer });
    }
    return Response.json(Array.isArray(answer) ? { data: answer, list_metadata: { after: null } } : answer);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const provider = workosPolicy(({ KEY }: { KEY: string }) => ({ apiKey: KEY }));
/** A request of Ana, whose token names her membership. */
const context = (): AccessContext<{ KEY: string }> => ({
  env: { KEY: 'service-key' },
  principal: { actorId: 'user_ana', actorKind: 'user', organizationId: 'org_acme', requestId: 'request_1' },
  claims: { sub: 'user_ana', org_id: 'org_acme', organization_membership_id: 'om_ANA' },
  signal: new AbortController().signal,
});

const RESOURCES = '/authorization/resources';
const PROJECT = `/authorization/organizations/org_acme/resources/project/${known.project(1)}`;
const project = { type: 'project', id: known.project(1) };
const workspace = { type: 'workspace', id: known.workspace(1) };
/** What the core says of each type of `policy.ts`. */
const parents = { workspace: ['organization'], project: ['workspace'] };
const inWorkspace = {
  parent_resource_type_slug: 'workspace',
  parent_resource_external_id: known.workspace(1),
};

it('registers a resource where it is, by the project’s own id', async () => {
  answers = { [`POST ${RESOURCES}`]: {} };
  await provider.register({ ...project, parents, parent: workspace, name: 'Atlas' }, context());
  // One directly in the organization names no parent, and what WorkOS shows of it is its id.
  await provider.register(
    { ...workspace, parents, parent: { type: 'organization', id: 'org_acme' } },
    context(),
  );
  const own = { organization_id: 'org_acme' };
  expect(asked.map(({ request, body }) => [request, body])).toEqual([
    [
      `POST ${RESOURCES}`,
      { ...own, resource_type_slug: 'project', external_id: known.project(1), name: 'Atlas', ...inWorkspace },
    ],
    [
      `POST ${RESOURCES}`,
      { ...own, resource_type_slug: 'workspace', external_id: known.workspace(1), name: known.workspace(1) },
    ],
  ]);
});

it('moves the one it holds already, and names it anew only when it is told to', async () => {
  answers = {
    [`POST ${RESOURCES}`]: 409,
    [`PATCH ${PROJECT}`]: {},
    [`GET ${RESOURCES}`]: [
      { id: 'authz_resource_1', resource_type_slug: 'organization', organization_id: 'org_acme' },
    ],
  };
  await provider.register({ ...project, parents, parent: workspace }, context());
  await provider.register(
    { ...project, parents, parent: { type: 'organization', id: 'org_acme' }, name: 'Atlas' },
    context(),
  );
  const moves = asked.filter(({ request }) => request.startsWith('PATCH'));
  expect(moves.map(({ request, body }) => [request, body])).toEqual([
    [`PATCH ${PROJECT}`, inWorkspace],
    [`PATCH ${PROJECT}`, { parent_resource_id: 'authz_resource_1', name: 'Atlas' }],
  ]);
});

it('gives WorkOS the beginning of a name longer than it takes', async () => {
  answers = { [`POST ${RESOURCES}`]: {} };
  const named = async (name: string) => {
    asked = [];
    await provider.register({ ...project, parents, parent: workspace, name }, context());
    return asked.map(({ body }) => (body as { name: string }).name).join('');
  };
  expect(await named('x'.repeat(60))).toBe('x'.repeat(48));
  // Forty-seven letters and an emoji, which is two characters long: half of one is no text.
  expect(await named(`${'x'.repeat(47)}🚀`)).toBe('x'.repeat(47));
  expect(await named(`${'x'.repeat(46)}🚀`)).toBe(`${'x'.repeat(46)}🚀`);
});

it('forgets a resource with all that is in it, and one it does not hold', async () => {
  answers = { [`DELETE ${PROJECT}`]: 204 };
  await provider.unregister({ ...project, parents }, context());
  answers = {};
  await provider.unregister({ ...project, parents }, context());
  expect(asked).toEqual([
    { request: `DELETE ${PROJECT}`, query: { cascade_delete: 'true' }, body: undefined },
    { request: `DELETE ${PROJECT}`, query: { cascade_delete: 'true' }, body: undefined },
  ]);
});

const roles = ['project-owner', 'project-editor', 'project-viewer'];
const MEMBERSHIPS = '/user_management/organization_memberships';
const buildRolesPath = (membership: string) =>
  `/authorization/organization_memberships/${membership}/role_assignments`;
/** A role of a membership as WorkOS lists it, on the project unless `resource` says otherwise. */
const assignment = (role: string, source = 'direct', resource: object = project) => {
  const { type, id } = { ...project, ...resource };
  return {
    role: { slug: role },
    resource: { resource_type_slug: type, external_id: id },
    source: { type: source, group: source === 'group' ? { id: 'group_sales', name: 'Sales' } : null },
  };
};
/** A role on the project as a change of roles names it. */
const entry = (role: string) => ({
  role_slug: role,
  resource_type_slug: 'project',
  resource_external_id: known.project(1),
});
const toPerson = (id: string, role = 'project-editor'): AccessGrant => ({
  subject: { type: 'user', id },
  resource: project,
  role,
  roles,
});

it('leaves a person the one role given, without a look at what they have', async () => {
  const path = buildRolesPath('om_ANA');
  answers = { [`PATCH ${path}`]: 204 };
  expect(await provider.grant(toPerson('user_ana'), context())).toBe(true);
  await provider.revoke(toPerson('user_ana'), context());
  // Her membership is in her token, so nothing more was asked: a look would miss what another change is about to give her.
  expect(asked).toEqual([
    {
      request: `PATCH ${path}`,
      query: {},
      body: { add: [entry('project-editor')], remove: [entry('project-owner'), entry('project-viewer')] },
    },
    { request: `PATCH ${path}`, query: {}, body: { add: [], remove: roles.map(entry) } },
  ]);
});

it('leaves with a group the role that a person has through it alone, for which WorkOS rejects the change', async () => {
  const path = buildRolesPath('om_ANA');
  const rejects = (...slugs: string[]) => ({
    [`PATCH ${path}`]: (body: { remove: { role_slug: string }[] }) =>
      body.remove.some(({ role_slug: slug }) => slugs.includes(slug)) ? 422 : 204,
  });
  answers = {
    ...rejects('project-owner'),
    [`GET ${path}`]: [
      assignment('project-owner', 'group'),
      assignment('project-viewer', 'group'),
      assignment('project-viewer'),
      // Not a role policy.ts declares, nor of this project, whatever the question asked for.
      assignment('project-support', 'group'),
      assignment('project-viewer', 'group', { id: known.project(2) }),
    ],
  };
  expect(await provider.grant(toPerson('user_ana'), context())).toBe(true);
  expect(asked.map(({ request }) => request)).toEqual([`PATCH ${path}`, `GET ${path}`, `PATCH ${path}`]);
  expect(asked[1]?.query).toMatchObject({
    resource_type_slug: 'project',
    resource_external_id: known.project(1),
  });
  expect(asked[2]?.body).toEqual({ add: [entry('project-editor')], remove: [entry('project-viewer')] });

  // Somebody with nothing else to lose is left as they are.
  answers = { ...rejects(...roles), [`GET ${path}`]: roles.map((role) => assignment(role, 'group')) };
  asked = [];
  await provider.revoke(toPerson('user_ana'), context());
  expect(asked).toHaveLength(2);

  // A change that WorkOS rejects for anything else fails.
  answers = { ...rejects(...roles), [`GET ${path}`]: [assignment('project-viewer')] };
  await expect(provider.revoke(toPerson('user_ana'), context())).rejects.toThrow(
    'api.workos.com answered 422',
  );
});

it('finds another person by their membership: active to be given a role, and any to lose it', async () => {
  const path = buildRolesPath('om_LUIS');
  const membership = { id: 'om_LUIS', user_id: 'user_luis', organization_id: 'org_acme', status: 'active' };
  answers = {
    [`GET ${MEMBERSHIPS}`]: [membership],
    [`PATCH ${path}`]: 204,
  };
  expect(await provider.grant(toPerson('user_luis'), context())).toBe(true);
  answers[`GET ${MEMBERSHIPS}`] = [{ ...membership, status: 'inactive' }];
  expect(await provider.grant(toPerson('user_luis'), context())).toBe(false);
  await provider.revoke(toPerson('user_luis'), context());
  expect(asked.filter(({ request }) => request.endsWith(MEMBERSHIPS)).map(({ query }) => query)).toEqual([
    { user_id: 'user_luis', organization_id: 'org_acme', statuses: 'active' },
    { user_id: 'user_luis', organization_id: 'org_acme', statuses: 'active' },
    { user_id: 'user_luis', organization_id: 'org_acme', statuses: 'active,inactive,pending' },
  ]);
  expect(asked.at(-1)).toMatchObject({
    request: `PATCH ${path}`,
    body: { add: [], remove: roles.map(entry) },
  });
  // Someone the organization does not have, whoever WorkOS answers instead, is given nothing and loses nothing.
  const before = asked.length;
  answers[`GET ${MEMBERSHIPS}`] = [{ ...membership, organization_id: 'org_other' }];
  expect(await provider.grant(toPerson('user_luis'), context())).toBe(false);
  await provider.revoke(toPerson('user_luis'), context());
  expect(asked).toHaveLength(before + 2);
});

it('gives a group of the organization its role in one change, without reading all it has', async () => {
  const found = 'GET /organizations/org_acme/groups/group_sales';
  const path = '/authorization/groups/group_sales/role_assignments';
  const toGroup: AccessGrant = { ...toPerson('user_ana'), subject: { type: 'group', id: 'group_sales' } };
  answers = { [found]: { id: 'group_sales', organization_id: 'org_acme' }, [`PATCH ${path}`]: 204 };
  expect(await provider.grant(toGroup, context())).toBe(true);
  await provider.revoke(toGroup, context());
  expect(asked.map(({ request }) => request)).toEqual([found, `PATCH ${path}`, found, `PATCH ${path}`]);
  expect(asked[1]?.body).toEqual({
    add: [entry('project-editor')],
    remove: [entry('project-owner'), entry('project-viewer')],
  });
  expect(asked[3]?.body).toEqual({ add: [], remove: roles.map(entry) });
  // The path of a group's roles names no organization: another's group is found nowhere before it is touched.
  asked = [];
  for (const answer of [404, { id: 'group_sales', organization_id: 'org_other' }]) {
    answers[found] = answer;
    expect(await provider.grant(toGroup, context())).toBe(false);
  }
  expect(asked.map(({ request }) => request)).toEqual([found, found]);
});

it('says what to do about a resource or a role WorkOS does not know', async () => {
  answers = { [`GET ${buildRolesPath('om_ANA')}`]: [] };
  await expect(provider.grant(toPerson('user_ana'), context())).rejects.toThrow(
    'register the project before granting it, and create its roles in the WorkOS Dashboard',
  );
});

it('keeps an id inside the path it is written in', async () => {
  answers = {};
  await provider.unregister({ parents, type: 'project', id: '../../org_other/resources?x' }, context());
  expect(asked[0]?.request).toBe(
    'DELETE /authorization/organizations/org_acme/resources/project/..%2F..%2Forg_other%2Fresources%3Fx',
  );
  // One that a URL would resolve to another address names nothing, and nothing is asked.
  const toGroup = { ...toPerson('user_ana'), subject: { type: 'group' as const, id: '..' } };
  expect(await provider.grant(toGroup, context())).toBe(false);
  await provider.unregister({ parents, type: 'project', id: '..' }, context());
  expect(asked).toHaveLength(1);
});

const PERMISSIONS = '/authorization/organization_memberships/om_ANA/resources';
/** The organization's own resource, as WorkOS lists it. */
const home = { id: 'authz_resource_1', resource_type_slug: 'organization', organization_id: 'org_acme' };
const itself = { type: 'organization', id: 'org_acme' };

it('asks once for all that the caller may do to a resource', async () => {
  answers = {
    [`GET ${PERMISSIONS}/project/${known.project(1)}/permissions`]: [
      { slug: 'project:read' },
      { slug: 'project:edit' },
      // What a role further up allows of another type.
      { slug: 'workspace:read' },
    ],
    [`GET ${RESOURCES}`]: [home],
    [`GET ${PERMISSIONS}/authz_resource_1/permissions`]: [{ slug: 'organization:invite' }],
  };
  const subject = { type: 'user', id: 'user_ana' };
  const actions = ['read', 'edit', 'share'];
  const mayDo = async (resource: AccessGrant['resource'], among = actions) =>
    await provider.searchActions({ subject, resource, actions: among }, context());
  expect(await mayDo(project)).toEqual(['read', 'edit']);
  expect(asked).toHaveLength(1);
  // The organization itself is asked about by the id WorkOS gave it.
  expect(await mayDo(itself, ['invite', 'close'])).toEqual(['invite']);
  // Whoever may do nothing to it, or asks about one that WorkOS does not hold, is told the same.
  expect(await mayDo({ type: 'project', id: known.project(404) })).toEqual([]);
});

/** A member as WorkOS answers whoever may do something, with the parts of a person that nobody asked for. */
const member = (person: string, user: object | null, more: object = {}) => ({
  id: `om_${person}`,
  user_id: `user_${person}`,
  organization_id: 'org_acme',
  status: 'active',
  user: user && { id: `user_${person}`, metadata: { plan: 'gold' }, ...user },
  ...more,
});
/** A role as WorkOS lists those given on one resource. */
const createAssignment = (person: string, role: string, group?: object) => ({
  organization_membership_id: `om_${person}`,
  role: { slug: role },
  source: { type: group ? 'group' : 'direct', group: group ?? null },
});

it('answers who may do something, by whichever role, and what each one is on that resource', async () => {
  const sales = { id: 'group_sales', name: 'Sales' };
  answers = {
    [`GET ${PROJECT}/organization_memberships`]: [
      member('ana', { name: 'Ana Ruiz', email: 'ana@acme.example' }),
      member('luis', { name: null, email: 'luis@acme.example' }),
      member('eva', { name: 'Eva Sol', email: 'eva@acme.example' }),
      member('ivan', null),
      member('gone', { name: 'Gone', email: 'gone@acme.example' }, { status: 'inactive' }),
      member('else', { name: 'Else', email: 'else@other.example' }, { organization_id: 'org_other' }),
    ],
    [`GET ${PROJECT}/role_assignments`]: [
      // Her group's role comes first in the list, and her own is what a project changes.
      createAssignment('ana', 'project-viewer', sales),
      createAssignment('ana', 'project-editor'),
      createAssignment('luis', 'project-viewer', sales),
      // A role that policy.ts does not declare.
      createAssignment('eva', 'project-auditor'),
    ],
  };
  const people = await provider.searchPeople(
    { action: { name: 'read' }, resource: project, roles },
    context(),
  );
  expect(people).toEqual([
    { id: 'user_ana', name: 'Ana Ruiz', email: 'ana@acme.example', role: 'project-editor' },
    { id: 'user_luis', email: 'luis@acme.example', role: 'project-viewer', group: sales },
    { id: 'user_eva', name: 'Eva Sol', email: 'eva@acme.example' },
    { id: 'user_ivan' },
  ]);
  expect(asked.map(({ request }) => request).toSorted()).toEqual([
    `GET ${PROJECT}/organization_memberships`,
    `GET ${PROJECT}/role_assignments`,
  ]);
  const { query } = asked.find(({ request }) => request.endsWith('memberships')) ?? {};
  // `direct` would leave out whoever may by a role on what the project is in.
  expect(query).toMatchObject({ permission_slug: 'project:read', assignment: 'indirect' });
});

it('asks each person which role they have when so many have one there that the list cannot be read whole', async () => {
  const endless = { data: [createAssignment('zoe', 'project-viewer')], list_metadata: { after: 'the-next' } };
  const sharing = [member('ana', null), member('luis', null), member('gone', null, { status: 'inactive' })];
  const own = { resource: { resource_type_slug: 'project', external_id: known.project(1) } };
  answers = {
    [`GET ${PROJECT}/organization_memberships`]: sharing,
    [`GET ${PROJECT}/role_assignments`]: endless,
    [`GET ${buildRolesPath('om_ana')}`]: [{ ...createAssignment('ana', 'project-owner'), ...own }],
    [`GET ${buildRolesPath('om_luis')}`]: [],
  };
  const share = { action: { name: 'share' }, resource: project, roles };
  expect(await provider.searchPeople(share, context())).toEqual([
    { id: 'user_ana', role: 'project-owner' },
    { id: 'user_luis' },
  ]);
  expect(asked.filter(({ request }) => request.includes('/om_')).map(({ query }) => query)).toEqual([
    expect.objectContaining({ resource_type_slug: 'project', resource_external_id: known.project(1) }),
    expect.objectContaining({ resource_type_slug: 'project', resource_external_id: known.project(1) }),
  ]);

  // The organization itself is named by the id WorkOS gave it.
  const root = `${RESOURCES}/authz_resource_1`;
  answers = {
    [`GET ${RESOURCES}`]: [home],
    [`GET ${root}/organization_memberships`]: [member('ana', null)],
    [`GET ${root}/role_assignments`]: endless,
    [`GET ${buildRolesPath('om_ana')}`]: [{ ...createAssignment('ana', 'administrator'), resource: home }],
  };
  const invite = { action: { name: 'invite' }, resource: itself, roles: ['administrator'] };
  expect(await provider.searchPeople(invite, context())).toEqual([{ id: 'user_ana', role: 'administrator' }]);
  expect(asked.at(-1)?.query).toMatchObject({ resource_id: 'authz_resource_1' });

  // More people than a list reads is an error, never a part of them.
  answers = { [`GET ${PROJECT}/organization_memberships`]: endless, [`GET ${PROJECT}/role_assignments`]: [] };
  await expect(provider.searchPeople(share, context())).rejects.toThrow('narrow it by its parent');
});

it('answers who may do something to the organization itself, and fails for a resource it does not hold', async () => {
  answers = {
    [`GET ${RESOURCES}`]: [home],
    [`GET ${RESOURCES}/authz_resource_1/organization_memberships`]: [member('ana', { name: 'Ana Ruiz' })],
  };
  const invite = { action: { name: 'invite' }, resource: itself, roles: [] };
  expect(await provider.searchPeople(invite, context())).toEqual([{ id: 'user_ana', name: 'Ana Ruiz' }]);
  // With no role to say, nobody is asked who has which.
  expect(asked).toHaveLength(2);
  // Nobody is an answer about a project, and not about one that was never registered.
  await expect(
    provider.searchPeople({ action: { name: 'read' }, resource: project, roles }, context()),
  ).rejects.toThrow('404');
});
