/**
 * What a handler says of access: that a resource exists, where it is and who has a role on it. `accessOf` is
 * what a handler holds as `access`; a provider that only takes notes stands in for the policy service.
 */
import { afterEach, beforeEach, expect, it, vi } from 'bun:test';

import type { PolicyConfig, PolicyProvider } from '../../src';
import { defineHandler, definePolicy, nube, standardErrors, t } from '../../src';
import { bindRoute } from '../../src/bind';
import type { AccessCheckOf } from '../../src/core/execution/access-check';
import { accessOf } from '../../src/core/execution/access-check';
import { delay } from '../../src/core/internal/wait';
import { createTestHandler } from '../../src/testing';
import { known } from '../ids';

type Provider = Required<PolicyProvider<unknown>>;
const provider = {
  evaluate: vi.fn<Provider['evaluate']>(),
  search: vi.fn<Provider['search']>(),
  register: vi.fn<Provider['register']>(),
  unregister: vi.fn<Provider['unregister']>(),
  grant: vi.fn<Provider['grant']>(),
  revoke: vi.fn<Provider['revoke']>(),
};
beforeEach(() => {
  provider.evaluate.mockImplementation(() => Promise.resolve(true));
  provider.search.mockImplementation(() => Promise.resolve([]));
  provider.grant.mockImplementation(() => Promise.resolve(true));
});
afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

const roles = ['project-owner', 'project-editor', 'project-viewer'];
const policy = definePolicy({
  resources: {
    workspace: { actions: ['read'], roles: ['workspace-admin'] },
    project: { parent: 'workspace', actions: ['read', 'edit'], roles },
    folder: { parent: ['organization', 'folder'], actions: ['read'] },
    note: ['read'],
  },
  provider,
});
/** The caller of one request, a person unless `actorKind` says otherwise. */
const callerOf = (actorKind: 'user' | 'service' = 'user') => ({
  env: {},
  claims: {},
  principal: { actorId: 'user_ana', actorKind, organizationId: 'org_acme', requestId: 'request_1' },
});
/** What a handler holds as `access` in a request of that caller. */
const asked = (caller = callerOf()) => accessOf(policy as PolicyConfig, caller);

const project = { type: 'project', id: known.project(1) };
const workspace = { type: 'workspace', id: known.workspace(1) };
const organization = { type: 'organization', id: 'org_acme' };
/** The first argument of each call a method of the provider received. */
const told = (method: keyof typeof provider) => provider[method].mock.calls.map(([request]) => request);

it('tells the provider what exists, where it is and who has a role on it', async () => {
  const said = asked();
  await said.register('workspace', known.workspace(1));
  await said.register('project', known.project(1), { parent: workspace, name: 'Atlas' });
  await said.grant('project', known.project(1), { user: 'user_luis', role: 'project-editor' });
  await said.grant('project', known.project(1), { group: 'group_sales', role: 'project-viewer' });
  await said.revoke('project', known.project(1), { user: 'user_luis' });
  await said.unregister('project', known.project(1));
  const parents = {
    workspace: ['organization'],
    project: ['workspace'],
    folder: ['organization', 'folder'],
    // The short form does not say.
    note: [],
  };
  expect(told('register')).toEqual([
    { ...workspace, parent: organization, parents },
    { ...project, parent: workspace, name: 'Atlas', parents },
  ]);
  expect(told('grant')).toEqual([
    { subject: { type: 'user', id: 'user_luis' }, resource: project, role: 'project-editor', roles },
    { subject: { type: 'group', id: 'group_sales' }, resource: project, role: 'project-viewer', roles },
  ]);
  expect(told('revoke')).toEqual([{ subject: { type: 'user', id: 'user_luis' }, resource: project, roles }]);
  expect(told('unregister')).toEqual([{ ...project, parents }]);
  expect(provider.grant.mock.calls[0]?.[1]).toMatchObject({
    principal: { organizationId: 'org_acme' },
    signal: expect.any(AbortSignal),
  });
});

it('lists what is directly in the organization of a type that may be, and guesses no other parent', async () => {
  const listing = asked();
  await listing.list('read', 'workspace');
  await listing.list('read', 'folder');
  await listing.list('read', 'folder', { type: 'folder', id: known.folder(1) });
  await listing.list('read', 'project');
  await listing.list('read', 'note');
  expect(provider.search.mock.calls.map(([{ resource }]) => resource.parent)).toEqual([
    organization,
    organization,
    { type: 'folder', id: known.folder(1) },
    undefined,
    undefined,
  ]);
});

it('asks again whatever it had asked before a write, done or not', async () => {
  const handler = asked();
  await handler.check('edit', 'project', known.project(1));
  await handler.check('edit', 'project', known.project(1));
  expect(provider.evaluate).toHaveBeenCalledTimes(1);
  provider.evaluate.mockImplementation(() => Promise.resolve(false));
  await handler.revoke('project', known.project(1), { user: 'user_ana' });
  expect(await handler.check('edit', 'project', known.project(1))).toBe(false);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  provider.evaluate.mockImplementation(() => Promise.resolve(true));
  provider.grant.mockImplementationOnce(() =>
    Promise.reject(new Error('no answer, which may have been done')),
  );
  const granted = handler.grant('project', known.project(1), { user: 'user_ana', role: 'project-editor' });
  await expect(granted).rejects.toThrow('was not answered');
  expect(await handler.check('edit', 'project', known.project(1))).toBe(true);
});

it('writes six at a time, however many it is told at once, and one that fails holds none', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  let running = 0;
  let most = 0;
  provider.grant.mockImplementation(async ({ subject }) => {
    running += 1;
    most = Math.max(most, running);
    await delay(1);
    running -= 1;
    if (subject.id === 'user_3') {
      throw new Error('out of reach');
    }
    return true;
  });
  const said = asked();
  const people = Array.from({ length: 20 }, (_, index) => `user_${index}`);
  const shares = await Promise.allSettled(
    people.map((user) => said.grant('project', known.project(1), { user, role: 'project-viewer' })),
  );
  expect(most).toBe(6);
  expect(people.filter((_, index) => shares[index]?.status === 'rejected')).toEqual(['user_3']);
});

it('fails the call when a write has no answer, in a log that names no id', async () => {
  const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const failures = [
    () =>
      provider.grant.mockImplementationOnce(() =>
        Promise.reject(new Error(`user_luis of ${known.project(1)}`)),
      ),
    () => provider.grant.mockResolvedValueOnce(undefined as never),
  ];
  for (const fail of failures) {
    fail();
    const granted = asked().grant('project', known.project(1), { user: 'user_luis', role: 'project-editor' });
    // oxlint-disable-next-line no-await-in-loop -- each failure belongs to one write.
    await expect(granted).rejects.toMatchObject({ failure: { code: 'UPSTREAM_UNAVAILABLE' } });
  }
  const lines = log.mock.calls.flat().map(String);
  expect(lines).toHaveLength(2);
  for (const line of lines) {
    expect(line).toContain('nube.access.write_failed');
    expect(line).toMatch(/"verb":"grant".*"resource":"project"/);
    expect(line).not.toMatch(/user_luis|project_1/);
  }
});

it('refuses, before anybody is asked, what no policy service could hold', async () => {
  const [said, machine] = [asked(), asked(callerOf('service'))];
  const undeclared = accessOf(undefined, callerOf());
  const refused: [attempt: Promise<unknown>, why: string][] = [
    [said.unregister('project', ''), 'access.unregister takes the id of a project'],
    [
      // The role came from a caller, so the message does not repeat it.
      said.grant('project', known.project(1), { user: 'user_luis', role: 'admin' }),
      'policy.ts declares no such role of project.',
    ],
    [said.grant('note', known.note(1), { user: 'user_luis', role: 'x' }), 'declares no such role of note.'],
    [said.register('visit', known.visit(1)), 'policy.ts declares no visit.'],
    [
      machine.grant('project', known.project(1), { user: 'user_ana', role: 'project-owner' }),
      "declare actorKinds: ['user']",
    ],
    [undeclared.revoke('project', known.project(1), { user: 'user_ana' }), 'declare it in policy.ts'],
  ];
  const attempts = await Promise.allSettled(refused.map(([attempt]) => attempt));
  for (const [index, [, why]] of refused.entries()) {
    expect(attempts[index]).toMatchObject({
      reason: { name: 'ProjectError', message: expect.stringContaining(why) },
    });
  }
  for (const method of Object.values(provider)) {
    expect(method).not.toHaveBeenCalled();
  }
});

it('offers only the verbs its provider can answer, for the compiler and for a call', async () => {
  const only = definePolicy({
    resources: { project: { actions: ['read'], roles } },
    provider: { evaluate: () => true },
  });
  const said: AccessCheckOf<(typeof only)['provider']> = accessOf(only as PolicyConfig, callerOf()) as never;
  expect(await said.check('read', 'project', known.project(1))).toBe(true);
  const ana = { user: 'user_ana', role: roles[0] };
  // @ts-expect-error -- the provider of policy.ts has no grant.
  const granted = async () => await said.grant('project', known.project(1), ana);
  await expect(granted()).rejects.toThrow('has no grant, which access.grant needs');
  // @ts-expect-error -- the provider of policy.ts has no search.
  await expect((async () => await said.list('read', 'project'))()).rejects.toThrow('has no search');
});

it('answers INVALID_INPUT for someone who is not of the organization, over HTTP too', async () => {
  const origin = 'https://projects.example.test';
  const base = nube({
    name: 'projects',
    namespace: 'projects',
    title: 'Projects',
    version: '1',
    origin,
    tokens: {},
    errors: standardErrors,
    policy,
  });
  const share = defineHandler({
    description: 'Give a colleague a role on a project.',
    permissions: false,
    input: {
      projectId: t.String({ description: 'The project.' }),
      userId: t.String({ description: 'The colleague.' }),
    },
    async handler({ input, access: said }) {
      await said.grant('project', input.projectId, { user: input.userId, role: 'project-viewer' });
    },
  });
  const app = base
    .mount(
      bindRoute(base, share, {
        method: 'PUT',
        path: '/v1/projects/{projectId}/people/{userId}',
        name: 'shareProject',
      }),
    )
    .build();
  const dispatch = createTestHandler(app, {
    verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app', sid: 'session_1' }),
  });
  provider.grant.mockImplementationOnce(() => Promise.resolve(false));
  const response = await dispatch(
    new Request(`${origin}/v1/projects/${known.project(1)}/people/user_nobody`, {
      method: 'PUT',
      headers: { authorization: 'Bearer token' },
    }),
    {},
  );
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({
    code: 'INVALID_INPUT',
    errors: [
      { pointer: '', detail: 'must name an active member of the organization', code: 'NOT_IN_ORGANIZATION' },
    ],
  });
  provider.grant.mockImplementationOnce(() => Promise.resolve(false));
  const toGroup = asked().grant('project', known.project(1), {
    group: 'group_other',
    role: 'project-viewer',
  });
  await expect(toGroup).rejects.toMatchObject({
    code: 'INVALID_INPUT',
    failure: { data: { issues: [{ message: 'must name a group of the organization' }] } },
  });
});
