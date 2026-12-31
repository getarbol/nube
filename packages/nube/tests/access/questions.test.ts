/**
 * What a handler asks about one resource for a page to show: what the caller may do to it, and who else may.
 * A provider that only takes notes stands in for the policy service.
 */
import { afterEach, expect, it, vi } from 'bun:test';

import type { AccessPerson, PolicyConfig, PolicyProvider } from '../../src';
import { definePolicy } from '../../src';
import type { AccessCheckOf } from '../../src/core/execution/access-check';
import { accessOf } from '../../src/core/execution/access-check';
import { known } from '../ids';

type Provider = Required<PolicyProvider<unknown>>;
const evaluate = vi.fn<Provider['evaluate']>();
const searchActions = vi.fn<Provider['searchActions']>();
const searchPeople = vi.fn<Provider['searchPeople']>();
afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

const roles = ['project-editor', 'project-viewer'];
const resources = { project: { actions: ['read', 'edit', 'share'], roles }, note: ['read'] } as const;
/** What a handler of Ana's holds as `access`, over a provider that has these methods. */
const askedOf = (provider: PolicyProvider<unknown>) =>
  accessOf(definePolicy({ resources, provider }) as PolicyConfig, {
    env: {},
    claims: {},
    principal: {
      actorId: 'user_ana',
      actorKind: 'user',
      organizationId: 'org_acme',
      requestId: 'request_1',
    },
  });

const subject = { type: 'user', id: 'user_ana', properties: { organization_id: 'org_acme' } };
const project = { type: 'project', id: known.project(1) };

it('lists what the caller may do in one question, in the order of policy.ts', async () => {
  // A provider may answer whatever else it knows of the caller, which policy.ts has no name for.
  searchActions.mockImplementation(() => Promise.resolve(['share', 'archive', 'read']));
  expect(await askedOf({ evaluate, searchActions }).listActions('project', known.project(1))).toEqual([
    'read',
    'share',
  ]);
  expect(searchActions.mock.calls.map(([request]) => request)).toEqual([
    { subject, resource: project, actions: ['read', 'edit', 'share'] },
  ]);
  expect(evaluate).not.toHaveBeenCalled();
});

it('asks about each action a provider that answers one at a time, and none of them twice', async () => {
  evaluate.mockImplementation(({ action }) => action.name !== 'edit');
  const asked = askedOf({ evaluate });
  expect(await asked.check('read', 'project', known.project(1))).toBe(true);
  expect(await asked.listActions('project', known.project(1))).toEqual(['read', 'share']);
  expect(evaluate.mock.calls.map(([{ action }]) => action.name)).toEqual(['read', 'edit', 'share']);
});

it('lists who may do something, with the roles policy.ts declares and no other', async () => {
  const sales = { id: 'group_sales', name: 'Sales' };
  searchPeople.mockImplementation(() =>
    Promise.resolve([
      { id: 'user_ana', role: 'project-editor', name: 'Ana Ruiz', email: 'ana@acme.example' },
      { id: 'user_luis', role: 'project-viewer', group: sales },
      { id: 'user_eva', role: 'project-auditor', group: sales, name: 'Eva Sol' },
      { id: 'user_ivan' },
    ]),
  );
  expect(await askedOf({ evaluate, searchPeople }).listPeople('project', known.project(1), 'read')).toEqual([
    { id: 'user_ana', role: 'project-editor', name: 'Ana Ruiz', email: 'ana@acme.example' },
    { id: 'user_luis', role: 'project-viewer', group: sales },
    { id: 'user_eva', name: 'Eva Sol' },
    { id: 'user_ivan' },
  ] satisfies AccessPerson[]);
  expect(searchPeople.mock.calls.map(([request]) => request)).toEqual([
    { action: { name: 'read' }, resource: project, roles },
  ]);
});

it('answers nothing about an empty id, without asking', async () => {
  const [one, many] = [askedOf({ evaluate }), askedOf({ evaluate, searchActions, searchPeople })];
  expect(await one.check('read', 'project', '')).toBe(false);
  expect(await one.listActions('project', '')).toEqual([]);
  expect(await many.listActions('project', '')).toEqual([]);
  expect(await many.listPeople('project', '', 'read')).toEqual([]);
  for (const method of [evaluate, searchActions, searchPeople]) {
    expect(method).not.toHaveBeenCalled();
  }
});

it('takes nothing else for an answer, in a log that names nobody', async () => {
  const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const asked = askedOf({ evaluate, searchActions, searchPeople });
  for (const unread of [undefined, 'read', [{ name: 'read' }]]) {
    searchActions.mockResolvedValueOnce(unread as never);
    // oxlint-disable-next-line no-await-in-loop -- each answer belongs to one question.
    await expect(asked.listActions('project', known.project(1))).rejects.toMatchObject({
      failure: { code: 'UPSTREAM_UNAVAILABLE' },
    });
  }
  for (const unread of [undefined, ['user_luis'], [{ email: 'luis@acme.example' }]]) {
    searchPeople.mockResolvedValueOnce(unread as never);
    // oxlint-disable-next-line no-await-in-loop -- each answer belongs to one question.
    await expect(asked.listPeople('project', known.project(1), 'read')).rejects.toMatchObject({
      failure: { code: 'UPSTREAM_UNAVAILABLE' },
    });
  }
  const lines = log.mock.calls.flat().map(String);
  expect(lines).toHaveLength(6);
  for (const line of lines) {
    expect(line).toContain('nube.access.list_failed');
    expect(line).toMatch(/"verb":"list(Actions|People)"/);
    expect(line).not.toMatch(/luis|acme\.example|project_1/);
  }
});

it('refuses a type, an action or a provider that cannot answer', async () => {
  evaluate.mockImplementation(() => Promise.resolve(false));
  const only = definePolicy({ resources, provider: { evaluate } });
  const asked: AccessCheckOf<(typeof only)['provider']> = askedOf(only.provider) as never;
  expect(await asked.listActions('note', known.note(1))).toEqual([]);
  // @ts-expect-error -- the provider of policy.ts has no searchPeople.
  const people = async () => await asked.listPeople('project', known.project(1), 'read');
  await expect(people()).rejects.toThrow('has no searchPeople, which access.listPeople needs');
  await expect(asked.listActions('visit', known.visit(1))).rejects.toThrow('policy.ts declares no visit.');
  await expect(askedOf({ evaluate, searchPeople }).listPeople('note', known.note(1), 'edit')).rejects.toThrow(
    'policy.ts declares no action edit of note.',
  );
});
