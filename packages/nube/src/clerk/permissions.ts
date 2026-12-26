/** What a Clerk role grants: the permissions a session names in its claims, and the scopes that permissions are. */
import type { Claims } from '../core/identity/principal';
import { ProjectError, isRecord, refuseMistake } from '../core/internal/checks';

/** The names a claim lists between commas, none when it is absent. */
const listOf = (claim: unknown): string[] => (typeof claim === 'string' && claim ? claim.split(',') : []);

/**
 * The slugs of the features a session gives its organization, for `resolve` in `features.ts`: with Clerk Billing, those of
 * the organization's plan. None for any other credential, whose claims name no feature.
 *
 * @see [docs/guides/features.md](https://github.com/getarbol/nube/blob/main/docs/guides/features.md)
 */
export const organizationFeatures = ({ fea }: Claims): string[] =>
  listOf(fea).flatMap((entry) => {
    // Each says whose it is: `o:` the organization's, `u:` the person's, and `ou:` or `uo:` both.
    const [owners = '', slug = ''] = entry.split(':');
    return owners.includes('o') && slug ? [slug] : [];
  });

/**
 * The permissions of a session, as `org:<feature>:<action>`. `o.per` names the actions once, and `o.fpm` holds a number for
 * each of the organization's features, whose bits say which of those actions its role may do: the lowest is the first.
 */
export const sessionPermissions = (claims: Claims): string[] => {
  const { per, fpm } = isRecord(claims.o) ? claims.o : {};
  const actions = listOf(per);
  const masks = listOf(fpm);
  const features = organizationFeatures(claims);
  if (masks.length > features.length || !masks.every((mask) => /^\d+$/.test(mask))) {
    throw new ProjectError('A Clerk session lists its permissions in a way clerkAuth cannot read.');
  }
  return masks.flatMap((mask, index) =>
    // A role may have more actions than a 32-bit shift can count.
    actions
      .filter((_, bit) => (BigInt(mask) >> BigInt(bit)) % 2n === 1n)
      .map((action) => `org:${features[index]}:${action}`)
  );
};

/** A permission as it is compared: Clerk writes `_` between words where a scope has `-`. */
const comparable = (permission: string): string => permission.replaceAll('-', '_');

/**
 * The permission a scope is. Clerk's name a feature and an action, and no service: `notebook:care-plans:read` is
 * `org:care_plans:read`, and `notebook:tasks:read:own` is `org:tasks:read_own`.
 */
export const permissionOf = (scope: string): string => {
  const [, feature = '', ...action] = scope.split(':');
  return comparable(`org:${feature}:${action.join('_')}`);
};

/** The scope that each permission is. Two scopes that are one permission could not be told apart. */
const scopesByPermission = (applicationScopes: readonly string[]): ReadonlyMap<string, string> => {
  const scopes = new Map<string, string>();
  for (const scope of applicationScopes) {
    const permission = permissionOf(scope);
    refuseMistake(
      scopes.has(permission),
      `clerkAuth: ${scopes.get(permission)} and ${scope} are one Clerk permission, ${permission}. Name the resource of one otherwise.`
    );
    scopes.set(permission, scope);
  }
  return scopes;
};

/** Refuses the scopes of an application when two of them are one permission. */
export const checkScopes = (applicationScopes: readonly string[]): void => {
  scopesByPermission(applicationScopes);
};

/** Those of an application's scopes that permissions are. */
export const scopesOf = (permissions: readonly string[], applicationScopes: readonly string[]): string[] => {
  const scopes = scopesByPermission(applicationScopes);
  return permissions.flatMap((permission) => scopes.get(comparable(permission)) ?? []);
};
