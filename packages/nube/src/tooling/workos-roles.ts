/**
 * `nube roles --workos`: what a WorkOS environment lacks of the scopes and roles of `auth.ts`, and with
 * `--push`, what creates it. It deletes nothing.
 */
import { readRecords } from '../access/service';
import { refuse } from '../core/internal/checks';
import { everyRecord, workosClient } from '../workos/api';
import type { AskWorkos } from '../workos/api';
import type { DeclaredAccess } from './roles';

/**
 * The most characters WorkOS takes for a slug or a name
 * (https://workos.com/docs/reference/roles/permission/create).
 */
const MAX_LENGTH = 48;
/** The time all of it may take. */
const TIMEOUT_MS = 60_000;
/** Where WorkOS keeps an environment's permissions. */
const PERMISSIONS = '/authorization/permissions';
/** Where it keeps its roles. */
const ROLES = '/authorization/roles';

/** A role whose permissions change. */
interface ChangedRole {
  role: string;
  /** Whether WorkOS has no such role yet. */
  isNew: boolean;
  adds: string[];
  removes: string[];
  /** All it holds after the change, those of other services included. */
  permissions: string[];
}

/** What would leave a WorkOS environment as `auth.ts` says. */
export interface WorkosChanges {
  /** The permissions to create. */
  permissions: string[];
  roles: ChangedRole[];
  /**
   * The permissions of this service there that nothing in `auth.ts` names. They stay: a customer's role may
   * hold them.
   */
  unknown: string[];
}

/** `care-plans:read:own` as a person reads it in the Dashboard: `Care plans: read own`. */
const permissionName = (scope: string): string => {
  const [, resource = '', ...action] = scope.split(':');
  const words = `${resource}: ${action.join(' ')}`.replaceAll('-', ' ').replace(': *', ': everything');
  return (words[0] ?? '').toUpperCase() + words.slice(1, MAX_LENGTH);
};
/** `care-team` as a person reads it in the Dashboard: `Care team`. */
const roleName = (role: string): string =>
  (role[0] ?? '').toUpperCase() + role.slice(1).replaceAll(/[\-_]/gv, ' ');

/** Compares what `auth.ts` declares with what an environment has. It only reads. */
export const compareWorkos = async (
  ask: AskWorkos,
  { namespace, scopes, roles }: DeclaredAccess,
): Promise<WorkosChanges> => {
  const isOwn = (slug: string) => slug.startsWith(`${namespace}:`);
  const held = Object.values(roles).flat();
  // A wildcard is a permission of WorkOS like any other, which Nube reads as every scope under it.
  const wanted = [...new Set([...scopes, ...held.filter(isOwn)])];
  const long = [...wanted, ...Object.keys(roles)].find((slug) => slug.length > MAX_LENGTH);
  if (long !== undefined) {
    throw new TypeError(`auth.ts: WorkOS takes ${MAX_LENGTH} characters, and ${long} has ${long.length}.`);
  }
  const [listed, environment] = await Promise.all([
    everyRecord(ask, PERMISSIONS, { filters: {} }),
    ask(ROLES),
  ]);
  const existing = new Set(listed.map(({ slug }) => String(slug)));
  const foreign = held.find((scope) => !isOwn(scope) && !existing.has(scope));
  refuse(
    foreign !== undefined,
    `WorkOS has no permission ${foreign}, which a role of auth.ts holds. The service it belongs to creates it.`,
  );
  const present = new Map(
    readRecords(environment?.data).map(({ slug, permissions }) => [
      String(slug),
      Array.isArray(permissions) ? permissions.map(String) : [],
    ]),
  );
  const changed = Object.entries(roles).flatMap(([role, declared]) => {
    const current = present.get(role);
    const now = current ?? [];
    const adds = declared.filter((scope) => !now.includes(scope));
    const removes = now.filter((slug) => isOwn(slug) && !declared.includes(slug));
    const permissions = [...now.filter((slug) => !removes.includes(slug)), ...adds];
    return current && adds.length === 0 && removes.length === 0
      ? []
      : [{ role, isNew: !current, adds, removes, permissions }];
  });
  return {
    permissions: wanted.filter((slug) => !existing.has(slug)),
    roles: changed,
    unknown: [...existing].filter((slug) => isOwn(slug) && !wanted.includes(slug)),
  };
};

/** Makes the changes, in an order that a run that broke off can repeat: a role needs its permissions to exist. */
export const pushWorkos = async (ask: AskWorkos, { permissions, roles }: WorkosChanges): Promise<void> => {
  for (const slug of permissions) {
    await ask(PERMISSIONS, { body: { slug, name: permissionName(slug) }, mayExist: true });
  }
  for (const { role, isNew, permissions: held } of roles) {
    if (isNew) {
      await ask(ROLES, { body: { slug: role, name: roleName(role) }, mayExist: true });
    }
    await ask(`${ROLES}/${role}/permissions`, { method: 'PUT', body: { permissions: held }, repeat: true });
  }
};

/** Whether the environment already is as `auth.ts` says. */
export const isCurrent = ({ permissions, roles }: WorkosChanges): boolean =>
  permissions.length === 0 && roles.length === 0;

/** The changes as a person reads them, one a line. */
export const changesText = ({ permissions, roles, unknown }: WorkosChanges): string =>
  [
    ...permissions.map((slug) => `+ permission ${slug}`),
    ...roles.flatMap(({ role, isNew, adds, removes }) => [
      `${isNew ? '+' : '~'} role ${role}`,
      ...adds.map((slug) => `    + ${slug}`),
      ...removes.map((slug) => `    - ${slug}`),
    ]),
    ...unknown.map(
      (slug) => `  ${slug} is there and not in auth.ts: delete it in the Dashboard if nobody holds it.`,
    ),
  ].join('\n');

/** Asks the WorkOS environment that an API key belongs to. */
export const connectEnvironment = (key: string): AskWorkos =>
  workosClient(key, AbortSignal.timeout(TIMEOUT_MS));
