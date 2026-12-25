/**
 * Access decided by WorkOS Fine-Grained Authorization, whose subject is a person's membership of the organization and
 * whose resources are named by the project's own ids.
 */
import { decisionOf } from '../access/service';
import type { RegisteredEnv } from '../core/application/handler';
import type { AccessContext, AccessEntity, AccessProvider } from '../core/execution/access-provider';
import type { Principal } from '../core/identity/principal';
import { ProjectError } from '../core/internal/checks';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { activeMembership, everyRecord, isMembershipId, workosClient } from './api';
import type { AskWorkos } from './api';

/** How this Worker reaches WorkOS and names what it asks. */
export interface WorkosAccessOptions<E> {
  /** The WorkOS API key, a Worker secret or one of a Secrets Store: `(env) => env.WORKOS_API_KEY`. */
  apiKey: (env: E) => Secret | Promise<Secret>;
  /** The permission an action is, `project:edit` for `edit` on a `project` by default. */
  permission?: (action: string, resource: string) => string;
  /**
   * The token claim that holds the membership's id, which a JWT template adds: `organization_membership_id` by
   * default. Without it, WorkOS is asked for the active membership once per request.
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

/** The provider of an `access.ts` whose decisions WorkOS makes. */
export const workosAccess = <E = RegisteredEnv>(
  options: WorkosAccessOptions<E>
): Required<AccessProvider<E>> => {
  const { permission = (action, resource) => `${resource}:${action}` } = options;
  const membershipClaim = options.membershipClaim ?? 'organization_membership_id';
  /** The membership of each request's caller, looked up once however many questions the request asks. */
  const memberships = new WeakMap<Principal, Promise<string | undefined>>();

  /** WorkOS, asked as this environment within the request's time. */
  const asking =
    ({ env, signal }: AccessContext<E>): AskWorkos =>
    async (path, question) => {
      const key = await secretText('access.ts: apiKey', await options.apiKey(env));
      return await workosClient(key, signal)(path, question);
    };

  /** The id of the caller's active membership of its organization, or undefined when it has none. */
  const lookUpMembership = async (context: AccessContext<E>): Promise<string | undefined> => {
    const { actorId: userId, organizationId } = context.principal;
    const membership = await activeMembership(asking(context), { userId, organizationId });
    return membership?.id;
  };

  /** The membership the verified token names for this very caller, or else the one WorkOS answers. */
  const membershipOf = async (context: AccessContext<E>): Promise<string | undefined> => {
    const { principal, claims } = context;
    // Only a person is a member: a service's client or an API key is no subject WorkOS decides about.
    if (principal.actorKind !== 'user') {
      return undefined;
    }
    const claimed = claims[membershipClaim];
    const ownClaims = claims.sub === principal.actorId && claims.org_id === principal.organizationId;
    if (ownClaims && isMembershipId(claimed)) {
      return claimed;
    }
    const pending = memberships.get(principal) ?? lookUpMembership(context);
    memberships.set(principal, pending);
    return await pending;
  };

  /**
   * Whether a membership has a permission on a resource, whichever of its roles gives it. The permission may be one of what
   * the resource holds: WorkOS then answers for all of it
   * (https://workos.com/docs/reference/fga/access-check/list-effective-permissions-by-external-id).
   */
  const isAuthorized = async (
    { membership, slug, resource }: { membership: string; slug: string; resource: Resource },
    context: AccessContext<E>
  ): Promise<boolean> => {
    const answer = await asking(context)(
      `/authorization/organization_memberships/${encodeURIComponent(membership)}/check`,
      {
        mayBeAbsent: true,
        repeat: true,
        body: {
          permission_slug: slug,
          resource_type_slug: resource.type,
          resource_external_id: resource.id,
        },
      }
    );
    // A resource WorkOS does not know is denied like any other, so an answer never says which ids exist.
    return answer ? decisionOf(answer.authorized) : false;
  };

  /** The id WorkOS gave a resource of the caller's organization, or undefined for one it does not hold. */
  const resourceIdOf = async (
    { type, id }: Resource,
    context: AccessContext<E>
  ): Promise<string | undefined> => {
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

  return {
    async evaluate({ action, resource }, context) {
      const membership = await membershipOf(context);
      const slug = permission(action.name, resource.type);
      return membership ? await isAuthorized({ membership, slug, resource }, context) : false;
    },
    async search({ action, resource: { type, parent } }, context) {
      if (!parent) {
        throw new ProjectError(
          `WorkOS lists the ${type} resources of a parent: name it, such as its workspace.`
        );
      }
      const membership = await membershipOf(context);
      if (!membership) {
        return [];
      }
      const slug = permission(action.name, type);
      const [mayOnAll, parentId] = await Promise.all([
        isAuthorized({ membership, slug, resource: parent }, context),
        resourceIdOf(parent, context),
      ]);
      if (!parentId) {
        return [];
      }
      // What WorkOS lists for a member leaves out what a role further up than the parent gives
      // (https://workos.com/docs/fga/resource-discovery), so whoever may do it on the parent is given all that is in it.
      const [path, asked] = mayOnAll
        ? [
            '/authorization/resources',
            { organization_id: context.principal.organizationId, resource_type_slug: type },
          ]
        : [
            `/authorization/organization_memberships/${encodeURIComponent(membership)}/resources`,
            { permission_slug: slug },
          ];
      const children = await everyRecord(asking(context), path, {
        mayBeAbsent: true,
        filters: { ...asked, parent_resource_id: parentId },
      });
      return children
        .filter((child) => child.resource_type_slug === type && child.parent_resource_id === parentId)
        .map(externalId);
    },
  };
};
