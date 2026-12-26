/**
 * Scope names and matching: the namespaced form every scope takes, and whether granted scopes admit a
 * request.
 */
import { refuse } from '../internal/checks';
import type { Mistake } from '../internal/checks';

/** Whether a caller needs any one of several scopes (`any`, the default) or all of them. */
export type ScopeMatch = 'any' | 'all';

/** `<namespace>:<resource>:<action>`, or deeper, in lowercase kebab-case segments. */
const SCOPE_NAME = /^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*){2,}$/;

/** Whether a scope has the required namespaced format. */
export const isScopeName = (scope: unknown): scope is string =>
  typeof scope === 'string' && SCOPE_NAME.test(scope);

/** `<namespace>:*` or `<namespace>:<resource>:*`: a grant of every scope under what it names. */
const SCOPE_WILDCARD = /^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*)*:\*$/;

/** Whether a value is what a caller may be granted: a scope, or a wildcard over some. */
export const isScopeGrant = (grant: unknown): grant is string =>
  isScopeName(grant) || (typeof grant === 'string' && SCOPE_WILDCARD.test(grant));

/** Whether a grant is `scope` itself or a wildcard over it. The colon is part of what a wildcard matches. */
const covers = (grant: string, scope: string): boolean =>
  grant === scope || (SCOPE_WILDCARD.test(grant) && scope.startsWith(grant.slice(0, -1)));

/** Whether `scope` is a well-formed scope of the service whose namespace is `namespace`. */
export const isNamespacedScope = (scope: string, namespace: string): boolean =>
  scope.startsWith(`${namespace}:`) && isScopeName(scope);

/**
 * Whether granted scopes admit a requirement: any one of the required scopes, or all of them with `all`.
 * A grant may be a wildcard, `notebook:*` or `notebook:notes:*`. An empty requirement admits nobody.
 */
export const matchesScopes = (
  /** What an operation asks. None is never met. */
  required: readonly string[],
  /** What a token holds, wildcards included. */
  granted: readonly string[],
  /** Whether one of `required` is enough, or all are needed. */
  match: ScopeMatch = 'any'
): boolean => {
  if (!required.length) {
    return false;
  }
  const has = (scope: string) => granted.some((grant) => covers(grant, scope));
  if (match === 'all') {
    return required.every(has);
  }
  return match === 'any' && required.some(has);
};

/** The scopes two lists of grants share. Where one holds a wildcard, the narrower grant of the two remains. */
export const sharedGrants = (left: readonly string[], right: readonly string[]): string[] => [
  ...new Set(
    left.flatMap((grant) =>
      right.flatMap((other) => {
        if (covers(grant, other)) {
          return [other];
        }
        return covers(other, grant) ? [grant] : [];
      })
    )
  ),
];

/** What one grant also gives through the group of a `<group>:<namespace>` pair. */
const groupGrants = (grant: string, pair: string): string[] => {
  const [group = '', namespace = ''] = pair.split(':');
  if (grant === `${group}:*`) {
    return [`${namespace}:*`];
  }
  return grant.startsWith(`${pair}:`) ? [grant.slice(group.length + 1)] : [];
};

/**
 * The grants with those of a group of namespaces resolved to the namespaces it holds. With the pair
 * `integrations:notebook`, `integrations:*` also grants `notebook:*`, and `integrations:notebook:notes:read`
 * also grants `notebook:notes:read`.
 */
export const resolveScopeGroups = (
  /** What a token holds, wildcards included. */
  granted: readonly string[],
  /** The `<group>:<namespace>` pairs, such as `integrations:notebook`. */
  groups: readonly string[]
): string[] => [
  ...new Set(granted.flatMap((grant) => [grant, ...groups.flatMap((pair) => groupGrants(grant, pair))])),
];

/** A scope's name in code: UPPER_SNAKE_CASE, such as `NOTES_READ`. */
const SCOPE_KEY = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/;
/** A resource that lists its actions: lowercase kebab-case segments, such as `care-plans` or `notes:comments`. */
const RESOURCE = /^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*)*$/;
/** One action of a resource: one lowercase kebab-case segment, such as `read` or `send-reminder`. */
const ACTION = /^[a-z][a-z0-9-]*$/;

/**
 * An entry of `defineScopes` when it is right, or the sentence that says what to write. Each condition is on a tuple: on
 * the types themselves it would be asked for every name with every entry, which a long list of scopes feels.
 */
type CheckedEntry<Name extends string, Entry> = [Entry] extends [readonly string[]]
  ? [Name] extends [Lowercase<Name>]
    ? [Entry] extends [readonly Lowercase<string>[]]
      ? Entry
      : Mistake<'Name each action in lowercase, such as read'>
    : Mistake<'Name the resource in lowercase kebab-case, such as care-plans'>
  : [Entry] extends [`${Lowercase<string>}:${Lowercase<string>}`]
    ? [Name] extends [Uppercase<Name>]
      ? Entry
      : Mistake<'Name the scope in UPPER_SNAKE_CASE, such as NOTES_READ'>
    : [Name] extends [Uppercase<Name>]
      ? Mistake<'Write the scope as <resource>:<action> in lowercase, such as notes:read'>
      : Mistake<`List what a caller may do: ${Name}: ['read', 'write']`>;

/**
 * What `defineScopes` asks of its scopes: nothing more when they are all lists in lowercase, which is asked of all of them
 * at once, so that two hundred resources cost what two do. Else, what to write in each entry.
 */
type CheckedScopes<T> = [keyof T, T[keyof T]] extends [Lowercase<string>, readonly Lowercase<string>[]]
  ? unknown
  : { readonly [K in keyof T]: CheckedEntry<K & string, T[K]> };

/** One entry of `defineScopes`: `notes: ['read', 'write']` for a resource, or `NOTES_READ: 'notes:read'`. */
export type ScopeEntry = `${Lowercase<string>}:${Lowercase<string>}` | readonly Lowercase<string>[];

/** A name with every `From` in it as an underscore. */
type Underscored<S extends string, From extends string> = S extends `${infer Head}${From}${infer Tail}`
  ? `${Head}_${Underscored<Tail, From>}`
  : S;
/** The name in code of a resource's action: `care-plans` and `read` make `CARE_PLANS_READ`. */
export type ScopeKey<Resource extends string, Action extends string> = Uppercase<
  Underscored<Underscored<`${Resource}_${Action}`, '-'>, ':'>
>;

/** The scopes one entry names: one per action of a resource, or the one an UPPER_SNAKE_CASE name maps. */
type EntryScopes<N extends string, K extends string, V> = V extends readonly (infer Action extends string)[]
  ? { readonly [A in Action as ScopeKey<K, A>]: `${N}:${K}:${A}` }
  : Readonly<Record<K, `${N}:${V & string}`>>;
/** The one object that has the fields of every member of a union. */
type Intersection<U> = (U extends unknown ? (value: U) => void : never) extends (value: infer I) => void
  ? I
  : never;
/** An object type as the editor shows it: its fields, not how they were computed. */
type Flat<T> = { readonly [K in keyof T]: T[K] };

/** The scopes `defineScopes` returns: each name maps to its full `<namespace>:<resource>:<action>` scope. */
export type Scopes<N extends string, T extends Record<string, string | readonly string[]>> = Flat<
  Intersection<{ [K in keyof T & string]: EntryScopes<N, K, T[K]> }[keyof T & string]>
>;

/** The UPPER_SNAKE_CASE name of a resource's action, as `ScopeKey` types it. */
const scopeKey = (resource: string, action: string): string =>
  `${resource}_${action}`.toUpperCase().replaceAll(/[-:]/g, '_');

/** The name and the `<resource>:<action>` of every scope one entry of `defineScopes` declares. */
const entryScopes = (name: string, value: unknown): (readonly [string, string])[] => {
  if (!Array.isArray(value)) {
    const scope = String(value);
    refuse(
      !SCOPE_KEY.test(name) && !scope.includes(':'),
      `defineScopes: ${name} is "${scope}"; list what a caller may do, ${name}: ['read', 'write'].`
    );
    refuse(!SCOPE_KEY.test(name), `defineScopes: ${name} is not UPPER_SNAKE_CASE; name it like NOTES_READ.`);
    return [[name, scope]];
  }
  refuse(
    !RESOURCE.test(name),
    `defineScopes: ${name} lists actions, so it names a resource in lowercase kebab-case, such as care-plans.`
  );
  refuse(!value.length, `defineScopes: ${name} lists no action; list one at least, such as ['read'].`);
  const scopes = value.map((action: unknown) => {
    if (typeof action !== 'string' || !ACTION.test(action)) {
      throw new TypeError(
        `defineScopes: ${name} lists "${String(action)}"; an action is one lowercase word, such as read.`
      );
    }
    const key = scopeKey(name, action);
    return [key, `${name}:${action}`] as const;
  });
  return scopes;
};

/**
 * Names a service's scopes once, as an enum: `Scope.NOTES_READ` is `'notebook:notes:read'`, typed as that
 * literal. A resource lists its actions, `notes: ['read', 'write']`, and names `NOTES_READ` and
 * `NOTES_WRITE`; `care-plans: ['approve']` names `CARE_PLANS_APPROVE`. An UPPER_SNAKE_CASE name maps one
 * scope of its own, `NOTES_READ_OWN: 'notes:read:own'`. Values are lowercase kebab-case and the namespace is
 * added in front. The issuer grants the full scope; the framework keeps no list of them.
 *
 * @see [docs/guides/scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/scopes.md)
 * @example
 * export const Scope = defineScopes('notebook', {
 *   notes: ['read', 'write', 'delete'],
 *   'care-plans': ['read', 'write', 'approve'],
 *   NOTES_READ_OWN: 'notes:read:own',
 * });
 */
export const defineScopes = <
  const N extends string,
  const T extends Record<string, string | readonly string[]>,
>(
  /** What every scope starts with: the service's name, or its `namespace`. */
  namespace: N,
  /** The actions of each resource: `{ notes: ['read', 'write'] }`. */
  scopes: T & CheckedScopes<T>
): Scopes<N, T> => {
  refuse(
    !/^[a-z][a-z0-9-]{1,63}$/.test(namespace),
    `defineScopes: "${namespace}" is not a namespace; use the service's, such as notebook.`
  );
  const names = new Set<string>();
  const named = new Set<string>();
  const entries = Object.entries(scopes)
    .flatMap(([name, value]) => entryScopes(name, value))
    .map(([name, value]) => {
      const scope = `${namespace}:${value}`;
      refuse(
        !isNamespacedScope(scope, namespace),
        `defineScopes: ${name} is "${value}"; a scope is <resource>:<action> in lowercase, such as notes:read.`
      );
      refuse(names.has(name), `defineScopes: ${name} is named twice; name each scope once.`);
      refuse(named.has(scope), `defineScopes: ${name} repeats ${scope}; name each scope once.`);
      names.add(name);
      named.add(scope);
      return [name, scope] as const;
    });
  refuse(!entries.length, 'defineScopes: name at least one scope.');
  return Object.freeze(Object.fromEntries(entries)) as Scopes<N, T>;
};
