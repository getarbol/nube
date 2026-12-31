/**
 * `nube roles`: what each role of `auth.ts` may call, read from the contracts, and what no role or no
 * operation reaches.
 */
import { prepareConfiguredProject } from '../config/project';
import { declaredScopes, operationMatchesScopes, operationScopes } from '../core/application/manifest';
import type { OperationShape } from '../core/application/manifest';
import type { Roles } from '../core/identity/roles';
import { matchesScopes } from '../core/identity/scopes';
import { isRecord } from '../core/internal/checks';
import { loadModule } from './contract';

/** What `auth.ts` declares: every scope of the service, and its roles, when it exports them. */
export interface DeclaredAccess {
  /** The namespace of the service, which each of its scopes starts with. */
  namespace: string;
  scopes: readonly string[];
  roles: Roles;
}

/** What a role may do. */
export interface DescribedRole {
  name: string;
  scopes: readonly string[];
  /** The operations its scopes admit it to. */
  operations: string[];
}

/** Every role, and what they leave out. */
export interface DescribedAccess {
  /** How many operations the application has. */
  operations: number;
  roles: DescribedRole[];
  /** The operations that no role may call, with the scopes each asks for. */
  unreachable: { operation: string; permissions: readonly string[] }[];
  /** The scopes of `auth.ts` that no operation asks for. */
  unused: string[];
}

/**
 * What each role may call of `operations`, and what the roles leave out. Without a role, nothing is said to
 * be left out.
 */
export const describeRoles = (
  operations: Readonly<Record<string, OperationShape>>,
  { scopes, roles }: DeclaredAccess,
): DescribedAccess => {
  const named = Object.entries(operations);
  const described = Object.entries(roles).map(([name, held]) => ({
    name,
    scopes: held,
    operations: named.flatMap(([operation, shape]) =>
      operationMatchesScopes(shape, held) ? [operation] : [],
    ),
  }));
  const reached = new Set(described.flatMap((role) => role.operations));
  const asked = declaredScopes(named.map(([, shape]) => shape));
  return {
    operations: named.length,
    roles: described,
    unreachable:
      described.length > 0
        ? named.flatMap(([operation, shape]) =>
            reached.has(operation) ? [] : [{ operation, permissions: operationScopes(shape) }],
          )
        : [],
    unused: scopes.filter((scope) => !asked.includes(scope)),
  };
};

/** Reads `auth.ts` of a project, and the application its operations are in. */
export const readAccess = async (directory: string, mode?: string) => {
  const { project, app } = await prepareConfiguredProject(directory, mode);
  const { directory: root, scopes: file } = project;
  const { Scope, roles = {} } = file ? await loadModule(root, file) : {};
  if (!isRecord(Scope)) {
    throw new TypeError(
      'auth.ts names the scopes that roles hold: export const Scope = defineScopes(…), and export const roles = defineRoles(…).',
    );
  }
  const scopes = Object.values(Scope).map(String);
  const [namespace = ''] = scopes[0]?.split(':') ?? [];
  const declared: DeclaredAccess = { namespace, scopes, roles: roles as Roles };
  // A role may hold a scope of another service, never one of this service that `auth.ts` does not name.
  for (const [name, held] of Object.entries(declared.roles)) {
    const stray = held.find(
      (grant) =>
        grant.startsWith(`${namespace}:`) && !scopes.some((scope) => matchesScopes([scope], [grant])),
    );
    if (stray !== undefined) {
      throw new TypeError(`auth.ts: the role ${name} holds ${stray}, which Scope does not name.`);
    }
  }
  return { root, operations: app.operations, declared };
};

/** The roles as a person reads them. */
export const rolesText = ({ operations, roles, unreachable, unused }: DescribedAccess): string => {
  const total = `${operations} operation${operations === 1 ? '' : 's'}`;
  const lines = roles.flatMap((role) => [
    `${role.name} may call ${role.operations.length} of ${total}`,
    ...(role.operations.length > 0 ? [`  ${role.operations.join(', ')}`] : []),
  ]);
  const left = unreachable.map(
    ({ operation, permissions }) =>
      `No role may call ${operation}, which asks for ${permissions.join(', ')}.`,
  );
  return [
    ...(roles.length > 0 ? lines : ['auth.ts exports no roles: export const roles = defineRoles({ … }).']),
    ...left,
    ...unused.map((scope) => `No operation asks for ${scope}.`),
  ].join('\n');
};
