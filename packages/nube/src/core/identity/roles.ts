/**
 * The roles a project starts with: a name for the scopes a kind of person needs. They are for whoever grants scopes, the
 * identity provider. No operation asks for a role, so a customer can have one of their own with no change of code.
 */
import { refuse } from '../internal/checks';
import { isScopeGrant } from './scopes';

/** A role's name, as WorkOS, Auth0 and Clerk all take it. */
const ROLE_NAME = /^[a-z][a-z0-9]*(?:[-_][a-z0-9]+)*$/;

/** What a role holds: scopes, wildcards such as `notebook:*`, and the names of roles whose scopes it has too. */
type RoleEntries<Name extends string> = readonly (`${string}:${string}` | Name)[];
/** What `defineRoles` asks of its roles: that a name which is no scope is another of them. */
type CheckedRoles<T> = { readonly [K in keyof T]: RoleEntries<Exclude<keyof T & string, K>> };

/** The roles `defineRoles` returns: the scopes of each, those of the roles it names included. */
export type Roles<Name extends string = string> = Readonly<Record<Name, readonly string[]>>;

/**
 * Names the roles a project starts with, in `auth.ts`, by the scopes each one holds. A role takes those of another by its
 * name, once that one is declared. `nube roles` shows what each may call, and creates them in WorkOS.
 *
 * @see [docs/guides/scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/scopes.md)
 * @example
 * export const roles = defineRoles({
 *   viewer: ['notebook:notes:read'],
 *   editor: ['viewer', 'notebook:notes:write'],
 *   admin: ['notebook:*'],
 * });
 */
export const defineRoles = <const T extends Record<string, readonly string[]>>(
  /** What each role holds: `{ viewer: [Scope.NOTES_READ] }`. */
  roles: T & CheckedRoles<T>
): Roles<keyof T & string> => {
  const defined = new Map<string, readonly string[]>();
  for (const [name, entries] of Object.entries<readonly string[]>(roles)) {
    refuse(!ROLE_NAME.test(name), `defineRoles: name "${name}" in lowercase, such as editor or care-team.`);
    refuse(!Array.isArray(entries) || !entries.length, `defineRoles: ${name} lists the scopes it holds.`);
    const scopes = entries.flatMap((entry: unknown) => {
      if (isScopeGrant(entry)) {
        return [entry];
      }
      const included = typeof entry === 'string' ? defined.get(entry) : undefined;
      if (!included) {
        throw new TypeError(
          `defineRoles: ${name} lists ${String(entry)}, which is neither a scope, such as Scope.NOTES_READ, nor a role declared before it.`
        );
      }
      return included;
    });
    defined.set(name, Object.freeze([...new Set(scopes)]));
  }
  refuse(!defined.size, 'defineRoles: name at least one role.');
  return Object.freeze(Object.fromEntries(defined)) as Roles<keyof T & string>;
};
