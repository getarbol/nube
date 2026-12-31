/**
 * Access to one resource: a route states it in its contract, and execution asks the project's provider before
 * the handler runs, the same way over HTTP and MCP. A denial is FORBIDDEN, and no answer is never a grant.
 */
import { afterEach, expect, it, vi } from 'bun:test';

import type { AccessRequest, PolicyConfig, PolicyProvider, TSchema } from '../../src';
import { defineHandler, definePolicy, nube, standardErrors, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';
import { known } from '../ids';

const origin = 'https://projects.example.test';
const evaluate = vi.fn<PolicyProvider<unknown>['evaluate']>();
const search = vi.fn<NonNullable<PolicyProvider<unknown>['search']>>();
const handled = vi.fn();

afterEach(() => {
  vi.resetAllMocks();
});

/** A projects service whose rename needs `edit` on the project its path names, and also asks about notes. */
const application = (
  rule: object = { action: 'edit', resource: 'project', id: 'projectId' },
  projectId: TSchema = t.String({ description: 'The project.' }),
) => {
  const policy = definePolicy({
    resources: { project: { actions: ['read', 'edit'], roles: ['project-editor'] }, note: ['read'] },
    provider: { evaluate, search },
  });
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
  const rename = defineHandler({
    description: 'Rename a project.',
    permissions: false,
    access: rule as never,
    input: {
      projectId: projectId as ReturnType<typeof t.String>,
      name: t.String({ description: 'Its name.' }),
    },
    output: { readable: t.Array(t.String(), { maxItems: 10 }) },
    openapi: true,
    mcp: 'rename_project',
    async handler({ input, access: asked }) {
      handled(input.projectId);
      await asked.check('read', 'note', known.note(1));
      const again = await asked.check('edit', 'project', input.projectId);
      const readable = again
        ? await asked.list('read', 'note', { type: 'project', id: input.projectId })
        : [];
      return { readable: [...readable] };
    },
  });
  const app = base
    .mount(
      bindRoute(base, rename, { method: 'PUT', path: '/v1/projects/{projectId}', name: 'renameProject' }),
    )
    .build();
  return app;
};

/** A dispatcher that admits one person of an organization. */
const dispatcherOf = (app = application()) =>
  createTestHandler(app, {
    transports: [mcp({ scope: false })],
    verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app', sid: 'session_1' }),
  });

const headers = { authorization: 'Bearer token', 'content-type': 'application/json' };
/** The rename as its route takes it. */
const rename = () =>
  new Request(`${origin}/v1/projects/${known.project(7)}`, {
    method: 'PUT',
    headers,
    body: '{"name":"Atlas"}',
  });
/** The rename as an agent calls it. */
const renameTool = (projectId: string = known.project(7)) =>
  new Request(`${origin}/mcp`, {
    method: 'POST',
    headers: { ...headers, accept: 'application/json, text/event-stream' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'rename_project', arguments: { projectId, name: 'Atlas' } },
    }),
  });

it('asks who may touch the resource the input names, once per question, before the handler', async () => {
  evaluate.mockImplementation(() => Promise.resolve(true));
  search.mockImplementation(() => Promise.resolve([known.note(1), known.note(2)]));
  const response = await dispatcherOf()(rename(), { KEY: 'secret' });
  expect(await response.json()).toEqual({ readable: [known.note(1), known.note(2)] });
  const subject = { type: 'user', id: 'user_ana', properties: { organization_id: 'org_acme' } };
  const [asked, context] = evaluate.mock.calls[0] ?? [];
  expect(asked).toEqual({
    subject,
    action: { name: 'edit' },
    resource: { type: 'project', id: known.project(7) },
  } satisfies AccessRequest);
  expect(context).toMatchObject({
    env: { KEY: 'secret' },
    claims: { sid: 'session_1' },
    principal: { actorId: 'user_ana', organizationId: 'org_acme' },
    signal: expect.any(AbortSignal),
  });
  // The handler asked about a note and, again, about the project: one more question, not two.
  expect(evaluate).toHaveBeenCalledTimes(2);
  expect(search.mock.calls[0]?.[0]).toEqual({
    subject,
    action: { name: 'read' },
    resource: { type: 'note', parent: { type: 'project', id: known.project(7) } },
  });
});

it('refuses a denied caller over HTTP and MCP without running the handler', async () => {
  evaluate.mockImplementation(() => Promise.resolve(false));
  const dispatch = dispatcherOf();
  const response = await dispatch(rename(), {});
  expect(response.status).toBe(403);
  expect(await response.json()).toMatchObject({ code: 'FORBIDDEN' });
  const answered = await (await dispatch(renameTool(), {})).text();
  expect(answered).toContain('FORBIDDEN');
  expect(answered).toContain('"isError":true');
  expect(handled).not.toHaveBeenCalled();
});

it('never takes a missing or malformed answer for a decision', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const dispatch = dispatcherOf();
  evaluate.mockImplementationOnce(() => Promise.reject(new Error('the service is down: secret detail')));
  for (const unread of ['true', 1, undefined, { decision: true }]) {
    evaluate.mockResolvedValueOnce(unread as never);
  }
  for (let attempt = 0; attempt < 5; attempt += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each answer belongs to the call before the next one.
    const response = await dispatch(rename(), {});
    expect(response.status).toBe(503);
  }
  expect(handled).not.toHaveBeenCalled();
  const lines = log.mock.calls.flat().join('\n');
  expect(lines).toContain('nube.access.check_failed');
  expect(lines).not.toContain('secret detail');
  expect(lines).not.toContain(known.project(7));
});

it('denies an empty id without asking anyone', async () => {
  const response = await dispatcherOf()(renameTool(''), {});
  expect(await response.text()).toContain('FORBIDDEN');
  expect(evaluate).not.toHaveBeenCalled();
});

it('says in OpenAPI which access a route needs', async () => {
  const document = (await (await dispatcherOf()(new Request(`${origin}/openapi.json`), {})).json()) as {
    paths: Record<string, { put: Record<string, unknown> }>;
  };
  expect(document.paths['/v1/projects/{projectId}']?.put['x-access']).toEqual({
    action: 'edit',
    resource: 'project',
    id: 'projectId',
  });
});

it('refuses at build a rule that policy.ts or the input does not back', () => {
  expect(() => application({ action: 'archive', resource: 'project', id: 'projectId' })).toThrow(
    'asks to archive a project, which policy.ts does not declare',
  );
  expect(() => application({ action: 'edit', resource: 'project', id: 'project' })).toThrow(
    'which must be a required text field of the input',
  );
  expect(() => application({ action: 'edit', resource: 'project' })).toThrow(
    'access.id takes the input field that identifies the resource',
  );
  // Neither null nor what a codec decodes to is the id the caller sent.
  const wrapped = t.Decode(t.String({ description: 'The project.' }), (id) => ({ id }));
  const nullable = t.Union([t.String(), t.Null()], { description: 'The project.' });
  for (const unfit of [nullable, wrapped, t.Integer({ description: 'The project.' })]) {
    expect(() => application(undefined, unfit)).toThrow('never null and with no codec of its own');
  }
});

it('refuses a definition nobody could decide by', () => {
  const provider = { evaluate };
  expect(() => definePolicy({ resources: {}, provider })).toThrow('name at least one resource');
  expect(() => definePolicy({ resources: { project: [] }, provider })).toThrow(
    'lists each of its actions once',
  );
  expect(() => definePolicy({ resources: { project: ['read'] }, provider: {} as never })).toThrow(
    'provider says who decides',
  );
  expect(() => definePolicy({ resources: { project: ['read'] }, provider, cache: 1 } as never)).toThrow(
    'does not take cache',
  );
});

it('takes a resource in the object form, and says which of its fields holds a mistake', () => {
  const project = { parent: 'workspace', actions: ['read', 'edit'], roles: ['project-editor'] };
  const workspace = { actions: ['read'] };
  const stating = (stated: unknown, others: object = { workspace }) =>
    definePolicy({
      resources: { ...others, project: stated } as PolicyConfig['resources'],
      provider: { evaluate },
    });
  expect(stating(project).resources.project).toEqual(project);
  expect(stating({ ...project, parent: ['organization', 'project'] }, {}).resources).toHaveProperty(
    'project',
  );
  const wrong: [stated: unknown, why: string][] = [
    [
      { ...project, action: ['read'] },
      'policy.ts: project does not take action. It takes parent, actions, roles.',
    ],
    [{ ...project, actions: undefined }, 'policy.ts: project lists each of its actions once'],
    [null, 'policy.ts: project lists each of its actions once'],
    ['read', 'policy.ts: project lists each of its actions once'],
    [{ ...project, roles: [] }, 'policy.ts: project lists each of its roles once'],
    [{ ...project, roles: ['editor', 'editor'] }, 'policy.ts: project lists each of its roles once'],
    [
      { ...project, parent: 'workspce' },
      `policy.ts: the parent of project is a type that resources names, or 'organization', not "workspce".`,
    ],
    [{ ...project, parent: [] }, 'policy.ts: the parent of project is a type that resources names'],
    [{ ...project, parent: { type: 'workspace' } }, 'not {"type":"workspace"}.'],
  ];
  for (const [stated, why] of wrong) {
    expect(() => stating(stated)).toThrow(why);
  }
  expect(() => stating(project, { workspace, organization: { actions: ['invite'] } })).toThrow(
    "List its actions alone, such as organization: ['invite']",
  );
  expect(stating(project, { workspace, organization: ['invite'] }).resources).toHaveProperty('organization');
});
