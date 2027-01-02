/**
 * The roles WorkOS holds, each of a person's membership or of a group on one resource, changed so that the
 * one a project says is left in place of the others it declares.
 */
import type { AccessEntity, AccessGrant, AccessPerson } from '../core/execution/policy-provider';
import { isRecord, ProjectError } from '../core/internal/checks';
import { everyRecord } from './api';
import type { AskWorkos } from './api';

/** A resource as WorkOS is told which: by its type and the project's own id, or by the id WorkOS gave it. */
export type NamedResource =
  | { readonly resource_type_slug: string; readonly resource_external_id: string }
  | { readonly resource_id: string };
/** A resource by the project's own id. */
export const nameResource = ({ type, id }: Pick<AccessEntity, 'type' | 'id'>) => ({
  resource_type_slug: type,
  resource_external_id: id,
});
/** A role as WorkOS lists it: whose it is, on what, and whether a group of theirs gives it. */
type Assignment = Readonly<Record<string, unknown>>;

/**
 * The roles of one membership on one resource, those that a group gives it too. `path` is where WorkOS keeps
 * all it has.
 */
export const listRoles = async (
  ask: AskWorkos,
  path: string,
  named: NamedResource,
): Promise<Assignment[]> => {
  const assignments = await everyRecord(ask, path, { filters: { ...named } });
  return assignments.filter(
    ({ resource }) =>
      isRecord(resource) &&
      ('resource_id' in named
        ? resource.id === named.resource_id
        : resource.resource_type_slug === named.resource_type_slug &&
          resource.external_id === named.resource_external_id),
  );
};

/** Those of `roles` that a person has through a group and was not given themselves. */
const onlyOfGroups = (assignments: readonly Assignment[], roles: readonly string[]): string[] =>
  roles.filter((slug) => {
    const sources = assignments.flatMap(({ role, source }) =>
      isRecord(role) && role.slug === slug && isRecord(source) ? [source.type] : [],
    );
    return sources.length > 0 && sources.every((type) => type === 'group');
  });

/**
 * The one of `roles` each membership has on a resource, of all that were given there. One given to the person
 * comes before one of a group of theirs, since it is the one a project changes.
 */
export const roleByMembership = (
  assignments: readonly Readonly<Record<string, unknown>>[],
  roles: readonly string[],
): ReadonlyMap<unknown, Pick<AccessPerson, 'role' | 'group'>> => {
  const given = new Map<unknown, Pick<AccessPerson, 'role' | 'group'>>();
  for (const { organization_membership_id: membership, role, source } of assignments) {
    const slug = isRecord(role) ? role.slug : undefined;
    const group = isRecord(source) && isRecord(source.group) ? source.group : undefined;
    if (typeof slug === 'string' && roles.includes(slug) && (!group || !given.has(membership))) {
      given.set(membership, {
        role: slug,
        ...(group ? { group: { id: String(group.id), name: String(group.name) } } : {}),
      });
    }
  }
  return given;
};

/**
 * Leaves someone with `role` alone of the `roles` a project declares, or with none when it is left out, on
 * one resource and in one change.
 */
export const setRole = async (
  ask: AskWorkos,
  path: string,
  { subject, resource, roles }: Omit<AccessGrant, 'role'>,
  role?: string,
): Promise<void> => {
  const named = nameResource(resource);
  const createEntry = (slug: string) => ({ role_slug: slug, ...named });
  const add = role === undefined ? [] : [createEntry(role)];
  const change = async (remove: readonly string[]): Promise<void> => {
    if (add.length === 0 && remove.length === 0) {
      return;
    }
    const changed = await ask(path, {
      method: 'PATCH',
      body: { add, remove: remove.map(createEntry) },
      mayBeAbsent: true,
      repeat: true,
    });
    if (!changed) {
      throw new ProjectError(
        `WorkOS does not know this ${resource.type}, or a role policy.ts declares for it: register the ${resource.type} before granting it, and create its roles in the WorkOS Dashboard.`,
      );
    }
  };
  // Every other role is taken, whatever they have: a look first would miss what another change is about to add. WorkOS
  // skips those they lack (https://workos.com/docs/reference/fga/role-assignment/patch-role-assignments).
  const others = roles.filter((other) => other !== role);
  try {
    await change(others);
  } catch (error) {
    // It rejects all of the change for a role that a person has through a group alone, which only the group can lose.
    const ofGroups = subject.type === 'user' ? onlyOfGroups(await listRoles(ask, path, named), others) : [];
    if (ofGroups.length === 0) {
      throw error;
    }
    await change(others.filter((other) => !ofGroups.includes(other)));
  }
};
