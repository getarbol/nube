/**
 * The scopes a declaration requires and what a handler reads of its caller's grants. A scope is the issuer's
 * to grant: the framework keeps no list of them.
 */
import type { InvocationAuthority, OperationScope } from '../application/manifest';
import { refuse } from '../internal/checks';
import type { Principal } from './principal';
import { matchesScopes } from './scopes';
import type { ScopeMatch } from './scopes';

/** The caller as a handler reads it. A service call has no person to credit as author. */
export interface Auth {
  /** The person's id at the identity provider, or null when a service calls. */
  readonly userId: string | null;
  /** The organization the verified credential acts in: scope every query by it, never by one the input names. */
  readonly organizationId: string;
  /** The scopes the caller's verified token grants. */
  readonly permissions: readonly string[];
}

/** One scope, or a combination of scopes: every one of `all`, or any one of `any`. */
export type Requirement =
  | string
  | {
      /** The caller needs every one of them. */
      all: readonly string[];
      any?: never;
    }
  | {
      /** The caller needs one of them, whichever. */
      any: readonly string[];
      all?: never;
    };
/** What an operation's `permission` names. */
export type Permission = Requirement;
/** The scopes of other services the project accepts: `externalScopes` in `nube.config.ts`. */
type SharedScope = NubeRegister extends {
  application: { externalScopes: readonly (infer S extends string)[] };
}
  ? S
  : never;
/**
 * A scope an operation may require: one `auth.ts` names with `defineScopes`, or one `externalScopes` lists.
 * Any scope when the project registers none, as in a test.
 */
export type ScopeName = NubeRegister extends { scopes: infer S extends Record<string, string> }
  ? S[keyof S & string] | SharedScope
  : string;
/** What an operation's `permissions` lists: one scope, or several that `scopeMatch` combines. */
export type Permissions = readonly [ScopeName, ...ScopeName[]];
/** The caller as a handler sees it. */
export interface Authorized extends Auth {
  /**
   * Whether the caller also holds a scope the operation does not require, such as one of its
   * `conditionalScopes`.
   */
  readonly hasPermission: (permission: Permission) => boolean;
}

/** Whether a contract's `permissions` lists scopes, each once. */
const listsScopes = (permissions: unknown): permissions is readonly [string, ...string[]] =>
  Array.isArray(permissions) &&
  permissions.length > 0 &&
  permissions.every((scope) => typeof scope === 'string' && scope.trim()) &&
  new Set(permissions).size === permissions.length;

/**
 * The scopes a contract requires, as its operation holds them: none with `false`, and `fallback`, the one its
 * path or its file names, when it states none. Several are all required unless `scopeMatch` is `any`.
 */
export const requiredScope = (
  operation: string,
  contract: { permissions?: readonly string[] | false; scopeMatch?: ScopeMatch },
  fallback: string | undefined,
): { scope: OperationScope; scopeMatch?: ScopeMatch } => {
  const { scopeMatch } = contract;
  const states = Object.hasOwn(contract, 'permissions');
  refuse(
    !states && fallback === undefined,
    `Operation "${operation}": its path names no resource to take a scope from, so its contract states permissions.`,
  );
  // Stated as undefined, as a name that auth.ts lacks is, it never falls back to the default.
  const permissions = states ? contract.permissions : [fallback];
  if (permissions !== false && !listsScopes(permissions)) {
    throw new TypeError(
      `Operation "${operation}": permissions takes a list of scopes, each once, such as [Scope.NOTES_READ], or false when a verified token is enough. A scope auth.ts does not name is undefined.`,
    );
  }
  const isSeveral = permissions !== false && permissions.length > 1;
  refuse(
    scopeMatch !== undefined && (!isSeveral || (scopeMatch !== 'any' && scopeMatch !== 'all')),
    `Operation "${operation}": scopeMatch takes 'any' or 'all', when permissions lists several scopes.`,
  );
  if (permissions === false) {
    return { scope: false };
  }
  return isSeveral ? { scope: permissions, scopeMatch: scopeMatch ?? 'all' } : { scope: permissions[0] };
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
