/**
 * The scopes a declaration requires and what a handler reads of its caller's grants. A scope is the issuer's
 * to grant: the framework keeps no list of them.
 */
import type { InvocationAuthority } from '../application/manifest';
import { refuse } from '../internal/checks';
import type { Principal } from './principal';
import { matchesScopes } from './scopes';
import type { ScopeMatch } from './scopes';

/** The caller as a handler reads it. A service call has no person to credit as author. */
export interface Auth {
  readonly userId: string | null;
  readonly organizationId: string;
  /** The scopes the caller's verified token grants. */
  readonly permissions: readonly string[];
}

/** One scope, or a combination of scopes: every one of `all`, or any one of `any`. */
export type Requirement =
  | string
  | { all: readonly string[]; any?: never }
  | { any: readonly string[]; all?: never };
/** What an operation's `permission` names. */
export type Permission = Requirement;
/** The scopes of other services the project accepts: `externalScopes` in `nube.config.ts`. */
type SharedScope = NubeRegister extends {
  application: { externalScopes: readonly (infer S extends string)[] };
}
  ? S
  : never;
/**
 * A scope an operation may require: one `auth.ts` names with `defineScopes`, or one `externalScopes` lists. Any
 * scope when the project registers none, as in a test.
 */
export type ScopeName = NubeRegister extends { scopes: infer S extends Record<string, string> }
  ? S[keyof S & string] | SharedScope
  : string;
/** What an operation's `permissions` lists: one scope, or several that `scopeMatch` combines. */
export type Permissions = readonly [ScopeName, ...ScopeName[]];
export interface Authorized extends Auth {
  readonly hasPermission: (permission: Permission) => boolean;
}

/**
 * The scopes a declaration requires, checked: `false` for none, and `undefined` when it leaves them to the
 * default its path or name gives. Several scopes are all required unless `scopeMatch` is `any`.
 */
export const declaredPermission = (
  options: { permissions?: readonly string[] | false; scopeMatch?: ScopeMatch },
  location: string
): Requirement | false | undefined => {
  const { permissions, scopeMatch } = options;
  refuse(
    scopeMatch !== undefined &&
      (!Array.isArray(permissions) ||
        permissions.length < 2 ||
        (scopeMatch !== 'all' && scopeMatch !== 'any')),
    `${location}: scopeMatch requires several permissions and must be all or any`
  );
  if (!Object.hasOwn(options, 'permissions')) {
    return undefined;
  }
  if (permissions === false) {
    return false;
  }
  if (!Array.isArray(permissions) || !permissions.length) {
    throw new TypeError(`${location}: permissions must be a nonempty array`);
  }
  for (const name of permissions) {
    refuse(typeof name !== 'string' || !name.trim(), `${location}: a permission name is missing`);
  }
  if (permissions.length === 1) {
    return permissions[0];
  }
  refuse(new Set(permissions).size !== permissions.length, `${location}: duplicate permission`);
  return scopeMatch === 'any' ? { any: permissions } : { all: permissions };
};

/** Whether granted scopes satisfy a requirement. */
const hasPermission = (grants: readonly string[], permission: Requirement): boolean => {
  if (typeof permission === 'string') {
    return matchesScopes([permission], grants);
  }
  if (permission.any) {
    return matchesScopes(permission.any, grants);
  }
  return matchesScopes(permission.all, grants, 'all');
};

/** What a handler reads of its caller: who it is and what its token grants. */
export const createAuth = (principal: Principal, authority?: InvocationAuthority): Authorized => {
  const permissions = Object.freeze([...(authority?.scopes ?? [])]);
  const auth: Authorized = Object.freeze({
    userId: principal.actorKind === 'user' ? principal.actorId : null,
    organizationId: principal.organizationId,
    permissions,
    hasPermission: (permission: Permission) => hasPermission(permissions, permission),
  });
  return auth;
};
