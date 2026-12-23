/**
 * Access decided by WorkOS Fine-Grained Authorization, whose subject is a person's membership of the organization and
 * whose resources are named by the project's own ids.
 */
import { decisionOf, everyId, recordsOf } from '../access/service';
import type { RegisteredEnv } from '../core/application/handler';
import type { AccessContext, AccessProvider } from '../core/execution/access';
import type { Principal } from '../core/identity/principal';
import { isRecord } from '../core/internal/checks';
import { activeMembership, isMembershipId, secretText, workosClient } from './api';
import type { AskWorkos, Secret } from './api';

/** How many resources one page of a search holds, the most WorkOS answers. */
const PAGE_SIZE = '100';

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

/** The project's own id of a resource, which it was registered with: one without it could not be filtered by. */
const externalId = ({
  external_id: id,
  resource_type_slug: type,
}: Readonly<Record<string, unknown>>): string => {
  if (typeof id !== 'string' || !id) {
    throw new TypeError(`WorkOS holds a ${String(type)} registered without an external id.`);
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

  return {
    async evaluate({ action, resource }, context) {
      const membership = await membershipOf(context);
      if (!membership) {
        return false;
      }
      const answer = await asking(context)(
        `/authorization/organization_memberships/${encodeURIComponent(membership)}/check`,
        {
          mayBeAbsent: true,
          body: {
            permission_slug: permission(action.name, resource.type),
            resource_type_slug: resource.type,
            resource_external_id: resource.id,
          },
        }
      );
      // A resource WorkOS does not know is denied like any other, so an answer never says which ids exist.
      return answer ? decisionOf(answer.authorized) : false;
    },
    async search({ action, resource: { type, parent } }, context) {
      if (!parent) {
        throw new TypeError(
          `WorkOS lists the ${type} resources of a parent: name it, such as its workspace.`
        );
      }
      const membership = await membershipOf(context);
      if (!membership) {
        return [];
      }
      const query = new URLSearchParams({
        permission_slug: permission(action.name, type),
        parent_resource_type_slug: parent.type,
        parent_resource_external_id: parent.id,
        limit: PAGE_SIZE,
      });
      const ids = await everyId(async (after) => {
        if (after) {
          query.set('after', after);
        }
        const path = `/authorization/organization_memberships/${encodeURIComponent(membership)}/resources`;
        const answer = await asking(context)(`${path}?${query}`, { mayBeAbsent: true });
        if (!answer && after) {
          throw new Error('WorkOS lost the list between two of its pages.');
        }
        const children = answer ? recordsOf(answer.data) : [];
        const page = answer?.list_metadata;
        return {
          ids: children.filter((child) => child.resource_type_slug === type).map(externalId),
          next: isRecord(page) && typeof page.after === 'string' ? page.after : undefined,
        };
      });
      return ids;
    },
  };
};
