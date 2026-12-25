/**
 * The roles WorkOS holds, each of a person's membership or of a group on one resource, changed so that the one a project
 * says is left in place of the others it declares.
 */
import type { AccessGrant, AccessPerson } from '../core/execution/access-provider';
import { ProjectError, isRecord } from '../core/internal/checks';
import { everyRecord } from './api';
import type { AskWorkos } from './api';

/** How a change of roles names the resource, by the project's own id. */
interface NamedResource {
  readonly resource_type_slug: string;
  readonly resource_external_id: string;
}

/** The roles given to a membership itself on a resource, without those a group of the person gives them there. */
const ownRoles = async (ask: AskWorkos, path: string, named: NamedResource): Promise<unknown[]> => {
  const assignments = await everyRecord(ask, path, { mayBeAbsent: true, filters: { ...named } });
  return assignments
    .filter(
      ({ resource, source }) =>
        isRecord(resource) &&
        resource.resource_type_slug === named.resource_type_slug &&
        resource.external_id === named.resource_external_id &&
        !(isRecord(source) && source.type === 'group')
    )
    .map(({ role }) => (isRecord(role) ? role.slug : undefined));
};

/**
 * The one of `roles` each membership has on a resource, of all that were given there. One given to the person comes before
 * one of a group of theirs, since it is the one a project changes.
 */
export const roleByMembership = (
  assignments: readonly Readonly<Record<string, unknown>>[],
  roles: readonly string[]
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
 * Leaves someone with `role` alone of the `roles` a project declares, or with none of them when it is left out, on one
 * resource and in a single change. `path` is where WorkOS keeps the roles of that membership or group.
 */
export const setRole = async (
  ask: AskWorkos,
  path: string,
  { subject, resource, roles }: Omit<AccessGrant, 'role'>,
  role?: string
): Promise<void> => {
  const named = { resource_type_slug: resource.type, resource_external_id: resource.id };
  // WorkOS refuses to take from a person a role that only a group gives them, so theirs are read first. A group has no such
  // case, and the list of its roles takes no filter: the others are taken from it, and WorkOS skips those it does not have
  // (https://workos.com/docs/reference/groups/role-assignment/patch-group-role-assignments).
  const held = subject.type === 'user' ? await ownRoles(ask, path, named) : undefined;
  const add = role === undefined || held?.includes(role) ? [] : [role];
  const remove = roles.filter((other) => other !== role && (held?.includes(other) ?? true));
  if (!add.length && !remove.length) {
    return;
  }
  const entryOf = (slug: string) => ({ role_slug: slug, ...named });
  const changed = await ask(path, {
    method: 'PATCH',
    body: { add: add.map(entryOf), remove: remove.map(entryOf) },
    mayBeAbsent: true,
    repeat: true,
  });
  if (!changed) {
    throw new ProjectError(
      `WorkOS does not know this ${resource.type}, or a role access.ts declares for it: register the ${resource.type} before granting it, and create its roles in the WorkOS Dashboard.`
    );
  }
};
