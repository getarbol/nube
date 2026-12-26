/**
 * Access decided by WorkOS Fine-Grained Authorization, whose subject is a person's membership of the organization and
 * whose resources are named by the project's own ids.
 */
import { LongListError } from '../access/long-list';
import { decisionOf } from '../access/service';
import type { RegisteredEnv } from '../core/application/handler';
import type {
  AccessContext,
  AccessEntity,
  AccessGrant,
  AccessPerson,
  AccessProvider,
} from '../core/execution/access-provider';
import type { Principal } from '../core/identity/principal';
import { ProjectError, isRecord } from '../core/internal/checks';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { refuseUnknownSettings } from '../core/internal/settings';
import type { OnlySettingsOf } from '../core/internal/settings';
import { activeMembership, anyMembership, everyRecord, isMembershipId, workosClient } from './api';
import type { AskWorkos } from './api';
import { roleByMembership, rolesOn, setRole } from './roles';

/** How this Worker reaches WorkOS and names what it asks, by the WorkOS environment it runs with. */
export interface WorkosAccessSettings {
  /** The environment's API key, a Worker secret or one of a Secrets Store: `env.WORKOS_API_KEY`. */
  apiKey: Secret;
  /** The permission of WorkOS that an action is. Left out, `edit` on a `project` is `project:edit`. */
  permission?: (action: string, resource: string) => string;
  /**
   * The token claim that holds the membership's id, which a JWT template adds. WorkOS is asked for the caller's active
   * membership, once per request, when a token has none.
   *
   * @default 'organization_membership_id'
   */
  membershipClaim?: string;
}

/** A resource as a question names it, by the project's own id. */
type Resource = Pick<AccessEntity, 'type' | 'id'>;

/** The project's own id of a resource, which it was registered with: one without it could not be filtered by. */
const externalId = ({
  external_id: id,
  resource_type_slug: type,
}: Readonly<Record<string, unknown>>): string => {
  if (typeof id !== 'string' || !id) {
    throw new ProjectError(`WorkOS holds a ${String(type)} registered without an external id.`);
  }
  return id;
};

/** The most characters WorkOS takes in a resource's name, which only its own Dashboard shows. */
const MAX_NAME_LENGTH = 48;
/** A name as WorkOS takes it: its beginning, which never ends in half a character. */
const shortName = (name: string): string => name.slice(0, MAX_NAME_LENGTH).replace(/[\uD800-\uDBFF]$/, '');

/** A person as WorkOS answers one of the members, without what a person has not said. */
const personOf = ({ user_id: id, user }: Readonly<Record<string, unknown>>): AccessPerson => {
  const { name, email } = isRecord(user) ? user : {};
  return {
    id: String(id),
    ...(typeof name === 'string' && name ? { name } : {}),
    ...(typeof email === 'string' && email ? { email } : {}),
  };
};

/** Where WorkOS answers about a membership, whose id was checked or came from it. */
const memberPath = (membership: string): string => `/authorization/organization_memberships/${membership}`;
/** Where WorkOS keeps the roles of a membership. */
const rolesPathOf = (membership: string): string => `${memberPath(membership)}/role_assignments`;
/** Where WorkOS keeps a resource, named by the project's own id. */
const pathOf = ({ type, id }: Resource, { organizationId }: Principal): string =>
  `/authorization/organizations/${encodeURIComponent(organizationId)}/resources/${encodeURIComponent(type)}/${encodeURIComponent(id)}`;

/** Leaves out a list that is too long to be read whole, and no other failure. */
const refuseUnlessLong = (error: unknown): undefined => {
  if (!(error instanceof LongListError)) {
    throw error;
  }
};

/** Whether a resource is the caller's own organization. */
const isItself = ({ type, id }: Resource, { organizationId }: Principal): boolean =>
  type === 'organization' && id === organizationId;

/** Asks once per request, however many of its questions need the answer. */
const oncePerRequest = <E, T>(ask: (context: AccessContext<E>) => Promise<T>) => {
  const answers = new WeakMap<Principal, Promise<T>>();
  return async (context: AccessContext<E>): Promise<T> => {
    const answer = answers.get(context.principal) ?? ask(context);
    answers.set(context.principal, answer);
    return await answer;
  };
};

/** The permission an action is in WorkOS, unless the settings name it otherwise. */
const permissionNamed = (action: string, resource: string): string => `${resource}:${action}`;

/**
 * The provider of an `access.ts` whose decisions WorkOS makes. `settings` reads the Worker's environment, so each one names
 * its own WorkOS environment.
 *
 * @example
 * ```ts
 * export default defineAccess({
 *   resources: { workspace: ['read'], project: ['read', 'edit'] },
 *   provider: workosAccess((env) => ({ apiKey: env.WORKOS_API_KEY })),
 * });
 * ```
 * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#decide-with-workos)
 */
export const workosAccess = <E = RegisteredEnv, S extends WorkosAccessSettings = WorkosAccessSettings>(
  settings: (env: E) => S & OnlySettingsOf<WorkosAccessSettings, S>
): Required<AccessProvider<E>> => {
  /** The settings of a request's environment, which only a call has. */
  const settingsOf = ({ env }: AccessContext<E>): WorkosAccessSettings => {
    const stated: WorkosAccessSettings = settings(env);
    refuseUnknownSettings('workosAccess', stated, ['apiKey', 'permission', 'membershipClaim']);
    return stated;
  };

  /** WorkOS, asked as this environment within the request's time. */
  const asking =
    (context: AccessContext<E>): AskWorkos =>
    async (path, question) => {
      const key = await secretText('workosAccess: apiKey', settingsOf(context).apiKey);
      return await workosClient(key, context.signal)(path, question);
    };

  /** The id of the caller's active membership of its organization, or undefined when it has none. */
  const activeMembershipOf = oncePerRequest(async (context: AccessContext<E>) => {
    const { actorId: userId, organizationId } = context.principal;
    const membership = await activeMembership(asking(context), { userId, organizationId });
    return membership?.id;
  });

  /** The membership the verified token names for this very caller, or else the one WorkOS answers. */
  const membershipOf = async (context: AccessContext<E>): Promise<string | undefined> => {
    const { principal, claims } = context;
    // Only a person is a member: a service's client or an API key is no subject WorkOS decides about.
    if (principal.actorKind !== 'user') {
      return undefined;
    }
    const { membershipClaim = 'organization_membership_id' } = settingsOf(context);
    const claimed = claims[membershipClaim];
    const ownClaims = claims.sub === principal.actorId && claims.org_id === principal.organizationId;
    if (ownClaims && isMembershipId(claimed)) {
      return claimed;
    }
    return await activeMembershipOf(context);
  };

  /**
   * The id WorkOS gave the resource of the caller's organization, which it makes with the organization. It is found by its
   * type: its external id is the organization's id only while the organization has no external id of its own
   * (https://github.com/workos/emulate/blob/main/docs/behavior.md).
   */
  const organizationResourceOf = oncePerRequest(async (context: AccessContext<E>) => {
    const { organizationId } = context.principal;
    const [own] = await everyRecord(asking(context), '/authorization/resources', {
      filters: { organization_id: organizationId, resource_type_slug: 'organization' },
    });
    if (own?.organization_id !== organizationId || own.resource_type_slug !== 'organization') {
      throw new ProjectError('WorkOS answered no resource of the organization itself.');
    }
    return String(own.id);
  });

  /**
   * Whether a membership has a permission on a resource, whichever of its roles gives it. The permission may be one of what
   * the resource holds: WorkOS then answers for all of it
   * (https://workos.com/docs/reference/fga/access-check/list-effective-permissions-by-external-id).
   */
  const isAuthorized = async (
    { membership, slug, resource }: { membership: string; slug: string; resource: Resource },
    context: AccessContext<E>
  ): Promise<boolean> => {
    const answer = await asking(context)(`${memberPath(membership)}/check`, {
      mayBeAbsent: true,
      repeat: true,
      body: {
        permission_slug: slug,
        ...(isItself(resource, context.principal)
          ? { resource_id: await organizationResourceOf(context) }
          : { resource_type_slug: resource.type, resource_external_id: resource.id }),
      },
    });
    // A resource WorkOS does not know is denied like any other, so an answer never says which ids exist.
    return answer ? decisionOf(answer.authorized) : false;
  };

  /** The id WorkOS gave a resource of the caller's organization, or undefined for one it does not hold. */
  const resourceIdOf = async (named: Resource, context: AccessContext<E>): Promise<string | undefined> => {
    if (isItself(named, context.principal)) {
      return await organizationResourceOf(context);
    }
    const { type, id } = named;
    const { organizationId } = context.principal;
    const found = await everyRecord(asking(context), '/authorization/resources', {
      filters: { organization_id: organizationId, resource_type_slug: type, resource_external_id: id },
    });
    const resource = found.find(
      ({ organization_id: owner, resource_type_slug: slug, external_id: known }) =>
        owner === organizationId && slug === type && known === id
    );
    return resource && String(resource.id);
  };

  /** Where WorkOS keeps the roles of a person or a group, or undefined for one the caller's organization does not have. */
  const rolesPath = async (
    { type, id }: AccessGrant['subject'],
    context: AccessContext<E>,
    find: typeof activeMembership
  ): Promise<string | undefined> => {
    const { organizationId, actorId } = context.principal;
    const ask = asking(context);
    if (type === 'group') {
      // The path of a group's roles names no organization, so the group is first found in the caller's own.
      const path = `/organizations/${encodeURIComponent(organizationId)}/groups/${encodeURIComponent(id)}`;
      const group = await ask(path, { mayBeAbsent: true });
      const isOwn = group?.id === id && group.organization_id === organizationId;
      return isOwn ? `/authorization/groups/${encodeURIComponent(id)}/role_assignments` : undefined;
    }
    // The caller's own is in its token; anyone else's is looked up.
    const isCaller = id === actorId;
    const found = isCaller ? undefined : await find(ask, { userId: id, organizationId });
    const membership = isCaller ? await membershipOf(context) : found?.id;
    return membership && rolesPathOf(membership);
  };

  return {
    async evaluate({ action, resource }, context) {
      const { permission = permissionNamed } = settingsOf(context);
      const membership = await membershipOf(context);
      const slug = permission(action.name, resource.type);
      return membership ? await isAuthorized({ membership, slug, resource }, context) : false;
    },
    async search({ action, resource: { type, parent } }, context) {
      if (!parent) {
        throw new ProjectError(
          `WorkOS lists the ${type} resources of a parent: name it, such as its workspace, or say in access.ts that they are directly in the organization with ${type}: { actions: [...] }.`
        );
      }
      const membership = await membershipOf(context);
      if (!membership) {
        return [];
      }
      const { permission = permissionNamed } = settingsOf(context);
      const slug = permission(action.name, type);
      const [mayOnAll, parentId] = await Promise.all([
        isAuthorized({ membership, slug, resource: parent }, context),
        resourceIdOf(parent, context),
      ]);
      if (!parentId) {
        return [];
      }
      const { organizationId } = context.principal;
      const isTop = isItself(parent, context.principal);
      // What WorkOS lists for a member leaves out what a role further up than the parent gives
      // (https://workos.com/docs/fga/resource-discovery), so whoever may do it on the parent is given all that is in it.
      // What is directly in the organization may name no parent (https://workos.com/docs/fga/quick-start), which no filter
      // could ask for: its whole type is read, and what is in something else is left out below.
      const [path, filters]: [path: string, filters: Record<string, string>] = mayOnAll
        ? [
            '/authorization/resources',
            {
              organization_id: organizationId,
              resource_type_slug: type,
              ...(isTop ? {} : { parent_resource_id: parentId }),
            },
          ]
        : [`${memberPath(membership)}/resources`, { permission_slug: slug, parent_resource_id: parentId }];
      const children = await everyRecord(asking(context), path, { mayBeAbsent: true, filters });
      const parents: unknown[] = isTop ? [parentId, null] : [parentId];
      return children
        .filter(
          (child) =>
            child.organization_id === organizationId &&
            child.resource_type_slug === type &&
            parents.includes(child.parent_resource_id)
        )
        .map(externalId);
    },
    async searchActions({ resource, actions }, context) {
      const membership = await membershipOf(context);
      if (!membership) {
        return [];
      }
      const { type, id } = resource;
      const named = isItself(resource, context.principal)
        ? encodeURIComponent(await organizationResourceOf(context))
        : `${encodeURIComponent(type)}/${encodeURIComponent(id)}`;
      // Those it answers are the ones a check on the resource would allow, whichever type each one was made for.
      const permitted = await everyRecord(
        asking(context),
        `${memberPath(membership)}/resources/${named}/permissions`,
        { mayBeAbsent: true, filters: {} }
      );
      const { permission = permissionNamed } = settingsOf(context);
      const slugs = new Set(permitted.map(({ slug }) => slug));
      return actions.filter((action) => slugs.has(permission(action, type)));
    },
    async searchPeople({ action, resource, roles }, context) {
      const { principal } = context;
      const { permission = permissionNamed } = settingsOf(context);
      const ask = asking(context);
      const itself = isItself(resource, principal) ? await organizationResourceOf(context) : undefined;
      const path = itself
        ? `/authorization/resources/${encodeURIComponent(itself)}`
        : pathOf(resource, principal);
      const [members, everyRole] = await Promise.all([
        everyRecord(ask, `${path}/organization_memberships`, {
          // `direct`, which it takes when nobody says, would leave out whoever may by a role further up.
          filters: { permission_slug: permission(action.name, resource.type), assignment: 'indirect' },
        }),
        roles.length
          ? everyRecord(ask, `${path}/role_assignments`, { filters: {} }).catch(refuseUnlessLong)
          : [],
      ]);
      const people = members.filter(
        ({ status, organization_id: owner }) => status === 'active' && owner === principal.organizationId
      );
      const named = itself
        ? { resource_id: itself }
        : { resource_type_slug: resource.type, resource_external_id: resource.id };
      // Many more may have a role there than may do this. Where all those roles are too many, each person's are read.
      const roleOf = everyRole && roleByMembership(everyRole, roles);
      return await Promise.all(
        people.map(async (member) => {
          const id = String(member.id);
          const own = roleOf ?? roleByMembership(await rolesOn(ask, rolesPathOf(id), named), roles);
          return { ...personOf(member), ...own.get(id) };
        })
      );
    },
    async register({ type, id, name, parent }, context) {
      const { principal } = context;
      const ask = asking(context);
      const isTop = isItself(parent, principal);
      const within = { parent_resource_type_slug: parent.type, parent_resource_external_id: parent.id };
      const created = await ask('/authorization/resources', {
        body: {
          organization_id: principal.organizationId,
          resource_type_slug: type,
          external_id: id,
          name: shortName(name ?? id),
          // WorkOS puts one with no parent directly in the organization.
          ...(isTop ? {} : within),
        },
        mayExist: true,
        repeat: true,
      });
      if (!created) {
        // It holds one by this id, which is now where it is said to be.
        await ask(pathOf({ type, id }, principal), {
          method: 'PATCH',
          body: {
            ...(name ? { name: shortName(name) } : {}),
            ...(isTop ? { parent_resource_id: await organizationResourceOf(context) } : within),
          },
          repeat: true,
        });
      }
    },
    async unregister(resource, context) {
      await asking(context)(`${pathOf(resource, context.principal)}?cascade_delete=true`, {
        method: 'DELETE',
        mayBeAbsent: true,
        repeat: true,
      });
    },
    async grant(grant, context) {
      const path = await rolesPath(grant.subject, context, activeMembership);
      if (!path) {
        return false;
      }
      await setRole(asking(context), path, grant, grant.role);
      return true;
    },
    async revoke(grant, context) {
      // A membership that is not active keeps its roles, which would come back with it: they are taken all the same.
      const path = await rolesPath(grant.subject, context, anyMembership);
      if (path) {
        await setRole(asking(context), path, grant);
      }
    },
  };
};
