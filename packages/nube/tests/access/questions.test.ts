/**
 * What a handler asks about one resource for a page to show: what the caller may do to it, and who else may. A provider that
 * only takes notes stands in for the policy service.
 */
import { afterEach, expect, it, vi } from 'vite-plus/test';

import type { AccessConfig, AccessPerson, AccessProvider } from '../../src';
import { defineAccess } from '../../src';
import type { AccessCheckOf } from '../../src/core/execution/access-check';
import { accessOf } from '../../src/core/execution/access-check';

type Provider = Required<AccessProvider<unknown>>;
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
const askedOf = (provider: AccessProvider<unknown>) =>
  accessOf(defineAccess({ resources, provider }) as AccessConfig, {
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
const project = { type: 'project', id: 'project_1' };

it('lists what the caller may do in one question, in the order of access.ts', async () => {
  // A provider may answer whatever else it knows of the caller, which access.ts has no name for.
  searchActions.mockResolvedValue(['share', 'archive', 'read']);
  expect(await askedOf({ evaluate, searchActions }).listActions('project', 'project_1')).toEqual([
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
  expect(await asked.check('read', 'project', 'project_1')).toBe(true);
  expect(await asked.listActions('project', 'project_1')).toEqual(['read', 'share']);
  expect(evaluate.mock.calls.map(([{ action }]) => action.name)).toEqual(['read', 'edit', 'share']);
});

it('lists who may do something, with the roles access.ts declares and no other', async () => {
  const sales = { id: 'group_sales', name: 'Sales' };
  searchPeople.mockResolvedValue([
    { id: 'user_ana', role: 'project-editor', name: 'Ana Ruiz', email: 'ana@acme.example' },
    { id: 'user_luis', role: 'project-viewer', group: sales },
    { id: 'user_eva', role: 'project-auditor', group: sales, name: 'Eva Sol' },
    { id: 'user_ivan' },
  ]);
  expect(await askedOf({ evaluate, searchPeople }).listPeople('project', 'project_1', 'read')).toEqual([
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
    await expect(asked.listActions('project', 'project_1')).rejects.toMatchObject({
      failure: { code: 'UPSTREAM_UNAVAILABLE' },
    });
  }
  for (const unread of [undefined, ['user_luis'], [{ email: 'luis@acme.example' }]]) {
    searchPeople.mockResolvedValueOnce(unread as never);
    // oxlint-disable-next-line no-await-in-loop -- each answer belongs to one question.
    await expect(asked.listPeople('project', 'project_1', 'read')).rejects.toMatchObject({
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
  evaluate.mockResolvedValue(false);
  const only = defineAccess({ resources, provider: { evaluate } });
  const asked: AccessCheckOf<(typeof only)['provider']> = askedOf(only.provider) as never;
  expect(await asked.listActions('note', 'note_1')).toEqual([]);
  // @ts-expect-error -- the provider of access.ts has no searchPeople.
  const people = async () => await asked.listPeople('project', 'project_1', 'read');
  await expect(people()).rejects.toThrow('has no searchPeople, which access.listPeople needs');
  await expect(asked.listActions('invoice', 'invoice_1')).rejects.toThrow('access.ts declares no invoice.');
  await expect(askedOf({ evaluate, searchPeople }).listPeople('note', 'note_1', 'edit')).rejects.toThrow(
    'access.ts declares no action edit of note.'
  );
});
