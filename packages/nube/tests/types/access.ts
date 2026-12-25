/**
 * What the compiler says in a project whose `access.ts` names its resources. A name is registered for a whole program, so
 * this file is one of its own, which `bun run typecheck` checks: each `@ts-expect-error` fails it once the mistake below
 * it compiles.
 */
import type { AccessCheck } from '../../src';
import { defineAccess, defineHandler, t } from '../../src';
import { authzenAccess } from '../../src/access/authzen';
import { auth0Access, auth0Auth } from '../../src/auth0';
import { workosAccess } from '../../src/workos';

const access = defineAccess({
  resources: {
    workspace: { actions: ['read', 'create-project'], roles: ['workspace-admin'] },
    project: {
      parent: 'workspace',
      actions: ['read', 'edit', 'share'],
      roles: ['project-editor', 'project-viewer'],
    },
    folder: { parent: ['organization', 'folder'], actions: ['read'] },
    organization: ['invite'],
    note: ['read'],
  },
  provider: workosAccess((env) => ({ apiKey: env.WORKOS_API_KEY })),
});
declare global {
  interface NubeRegister {
    env: { WORKOS_API_KEY: string };
    access: typeof access;
  }
}

const inWorkspace = { type: 'workspace', id: 'workspace_1' } as const;
const inFolder = { type: 'folder', id: 'folder_1' } as const;

// @ts-expect-error -- no setting has the name `permissions`.
export const misspelled = workosAccess((env) => ({ apiKey: env.WORKOS_API_KEY, permissions: () => 'edit' }));
/** The address and the credential of another service, which may wait for a secret. */
export const authzen = [
  authzenAccess((env) => ({ url: 'https://pdp.example.test', headers: { 'x-key': env.WORKOS_API_KEY } })),
  authzenAccess(async () => ({ url: 'https://pdp.example.test', endpoints: { evaluation: '/evaluate' } })),
  // @ts-expect-error -- no setting has the name `header`.
  authzenAccess(async () => ({ url: 'https://pdp.example.test', header: {} })),
  // @ts-expect-error -- no endpoint has the name `search`.
  authzenAccess(() => ({ url: 'https://pdp.example.test', endpoints: { search: '/search' } })),
];

/** The store of Auth0 FGA, or an OpenFGA server, whose key may be in a Secrets Store. */
export const auth0 = [
  auth0Access(() => ({
    url: 'https://fga.example.test',
    storeId: 'store_1',
    apiToken: { get: async () => 'key' },
  })),
  // @ts-expect-error -- no setting has the name `store`.
  auth0Access(() => ({ url: 'https://fga.example.test', storeId: 'store_1', store: 'notes' })),
  // @ts-expect-error -- a store has an id.
  auth0Access(() => ({ url: 'https://fga.example.test' })),
];
/** Whom Auth0 signs in. */
export const callers = [
  auth0Auth(() => ({})),
  auth0Auth(() => ({
    sessions: { clients: ['APP'] },
    connect: { clients: ['tpc_1'] },
    organizationId: 'acme',
  })),
  // @ts-expect-error -- the environment has no binding of this name.
  auth0Auth((env) => ({ sessions: { clients: [env.AUTH0_CLIENT] } })),
  // @ts-expect-error -- `clients` is a list.
  auth0Auth(() => ({ sessions: { clients: 'APP' } })),
  // @ts-expect-error -- no setting has the name `organisationId`.
  auth0Auth(() => ({ organisationId: 'acme' })),
  // @ts-expect-error -- `sessions` of Auth0 names clients, and no origins.
  auth0Auth(() => ({ sessions: { clients: ['APP'], origins: [] } })),
];

/** What a handler may write. */
export const taken = async (asked: AccessCheck) => {
  await asked.register('workspace', 'workspace_1');
  await asked.register('workspace', 'workspace_1', { name: 'Sales' });
  await asked.register('project', 'project_1', { parent: inWorkspace, name: 'Atlas' });
  await asked.register('folder', 'folder_1');
  await asked.register('folder', 'folder_2', { parent: inFolder });
  await asked.grant('project', 'project_1', { user: 'user_ana', role: 'project-editor' });
  await asked.grant('workspace', 'workspace_1', { group: 'group_sales', role: 'workspace-admin' });
  await asked.revoke('project', 'project_1', { user: 'user_ana' });
  await asked.unregister('project', 'project_1');
  const may: boolean = await asked.check('invite', 'organization', 'org_acme');
  const ids: readonly string[] = [
    ...(await asked.list('read', 'project', inWorkspace)),
    ...(await asked.list('read', 'workspace')),
    // The short form does not say what a note is in.
    ...(await asked.list('read', 'note', { type: 'project', id: 'project_1' })),
  ];
  const offered: ('read' | 'edit' | 'share')[] = await asked.listActions('project', 'project_1');
  const people = await asked.listPeople('project', 'project_1', 'read');
  // A role it answers is one that `grant` takes.
  const given: ('project-editor' | 'project-viewer' | undefined)[] = people.map(({ role }) => role);
  const names: (string | undefined)[] = people.map(({ name, group }) => name ?? group?.name);
  return { may, ids, offered, given, names };
};

/** What it may not. */
export const refused = async (asked: AccessCheck) => {
  // @ts-expect-error -- a project is always in a workspace.
  await asked.register('project', 'project_1');
  // @ts-expect-error -- a project is in a workspace, never in a folder.
  await asked.register('project', 'project_1', { parent: inFolder });
  // @ts-expect-error -- a workspace is in no other resource.
  await asked.register('workspace', 'workspace_1', { parent: inFolder });
  // @ts-expect-error -- the short form names no access to write.
  await asked.register('note', 'note_1');
  // @ts-expect-error -- the caller's own organization is nobody's to forget.
  await asked.unregister('organization', 'org_acme');
  // @ts-expect-error -- a role of a workspace.
  await asked.grant('project', 'project_1', { user: 'user_ana', role: 'workspace-admin' });
  // @ts-expect-error -- a folder declares no roles.
  await asked.grant('folder', 'folder_1', { user: 'user_ana', role: 'folder-editor' });
  // @ts-expect-error -- to a person or to a group.
  await asked.grant('project', 'project_1', { user: 'user_ana', group: 'group_1', role: 'project-editor' });
  // @ts-expect-error -- a caller that is no person has no user id.
  await asked.grant('project', 'project_1', { user: null, role: 'project-editor' });
  // @ts-expect-error -- `create-project` is an action of a workspace.
  await asked.check('create-project', 'project', 'project_1');
  // @ts-expect-error -- a project is in a workspace.
  await asked.list('read', 'project', inFolder);
  // @ts-expect-error -- `share` is an action of a project.
  await asked.listPeople('workspace', 'workspace_1', 'share');
  const [reader] = await asked.listPeople('note', 'note_1', 'read');
  // @ts-expect-error -- the short form declares no roles, so nobody has one.
  const role: string = reader?.role;
  // @ts-expect-error -- access.ts names no invoice.
  await asked.unregister('invoice', 'invoice_1');
  return role;
};

const projectId = t.String({ description: 'The project.' });

/** A role the contract lists is one of the resource's. */
export const share = defineHandler({
  description: 'Give a colleague a role on a project.',
  access: { action: 'share', resource: 'project', id: 'projectId' },
  input: {
    projectId,
    userId: t.String({ description: 'The colleague.' }),
    role: t.Enum(['project-editor', 'project-viewer'], { description: 'What they may do.' }),
  },
  async handler({ input, access: asked }) {
    await asked.grant('project', input.projectId, { user: input.userId, role: input.role });
  },
});
export const misshare = defineHandler({
  description: 'Give a colleague a role on a project.',
  // @ts-expect-error -- `create-project` is an action of a workspace.
  access: { action: 'create-project', resource: 'project', id: 'projectId' },
  input: { projectId, role: t.Enum(['project-editor', 'admin'], { description: 'What they may do.' }) },
  async handler({ input, access: asked, principal }) {
    // @ts-expect-error -- `admin` is no role of a project.
    await asked.grant('project', input.projectId, { user: principal.actorId, role: input.role });
  },
});
