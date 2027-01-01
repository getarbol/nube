/**
 * What WorkOS Fine-Grained Authorization holds in a test and answers about it: who is in each organization,
 * the resources a project registers and the roles given on each, which reach all that the resource holds.
 */
import type { AccessHolder } from '../core/execution/access-check';
import { refuse } from '../core/internal/checks';

/**
 * What a request says: the parts of its address that a route names, its query, and the texts of its JSON or
 * its form.
 */
export type Asked = Readonly<Record<string, string | undefined>>;
/**
 * What WorkOS answers: a list, which goes in pages, another object, a status alone, or undefined for what it
 * does not hold.
 */
type Answer = readonly { readonly id: string }[] | object | number | undefined;
/** Its addresses, such as `GET /organizations/{organization_id}/groups/{group}`, and what it answers at each. */
export type TestRoutes = Readonly<Record<string, (asked: Asked, sent: unknown) => Answer>>;

/** A resource as WorkOS answers it. `external_id` is the project's own id of it. */
interface TestResource {
  readonly id: string;
  readonly external_id: string;
  readonly name: string;
  readonly resource_type_slug: string;
  readonly organization_id: string;
  readonly parent_resource_id: string | null;
  readonly updated_at: string;
}
/** A person in an organization. */
interface TestMember {
  readonly id: string;
  readonly user_id: string;
  readonly organization_id: string;
}
/** A group of an organization, with the ids of its memberships. */
interface TestGroup {
  readonly id: string;
  readonly name: string;
  readonly organization_id: string;
  readonly members: readonly string[];
}
/** A role that a membership or a group was given on a resource, each by its id. */
interface TestGrant {
  readonly id: string;
  readonly holder: string;
  readonly role: string;
  readonly on: string;
}

/** The role in the organization of a person of whom the test says no other. */
export const MEMBER = 'member';
/** Where WorkOS answers about a membership, a group, and a resource by the project's own id. */
const MEMBERSHIP = '/authorization/organization_memberships/{member}';
const GROUP = '/authorization/groups/{group}';
const RESOURCES = '/authorization/resources';
const OWN =
  '/authorization/organizations/{organization_id}/resources/{resource_type_slug}/{resource_external_id}';

/** Whether a list with this filter, which may be left out, holds what has this value. */
const isListed = (filter: string | undefined, held: string | null): boolean =>
  filter === undefined || filter === held;
/** Refuses an id that WorkOS would not write, of a caller whom `workosAuth` never admits. */
const refuseForeignId = (kind: 'user' | 'org', id: string): void => {
  refuse(
    !new RegExp(`^${kind}_[A-Za-z0-9]+$`, 'v').test(id),
    `createTestWorkos: ${id} is no id of WorkOS, which writes ${kind}_ and then letters or digits, such as ${kind}_TEST.`,
  );
};
/** An id as WorkOS writes one, which nothing else in any test has. */
const newId = (prefix: string): string => `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`;

/**
 * What WorkOS decides access by, and its answers. `roles` says what each role grants, by its slug, and `home`
 * is the organization whose resources, groups and roles a test states.
 */
export const createTestAuthorization = (roles: Readonly<Record<string, readonly string[]>>, home: string) => {
  const resources = new Map<string, TestResource>();
  const members = new Map<string, TestMember>();
  const groups = new Map<string, TestGroup>();
  let grants: readonly TestGrant[] = [];
  /** The type of resource each role is for, which is that of the first one it was given on. */
  const typeOfRole = new Map([[MEMBER, 'organization']]);

  /**
   * The resource a request names, by WorkOS's id or by the project's own. `parent_` reads the one it says
   * that is in.
   */
  const findResource = (asked: Asked, prefix: '' | 'parent_' = ''): TestResource | undefined => {
    const id = asked[`${prefix}resource_id`];
    if (id !== undefined) {
      return resources.get(id);
    }
    const asking = members.get(asked.member ?? '') ?? groups.get(asked.group ?? '');
    const { organization_id: organizationId = asking?.organization_id } = asked;
    return [...resources.values()].find(
      (resource) =>
        resource.organization_id === organizationId &&
        resource.resource_type_slug === asked[`${prefix}resource_type_slug`] &&
        resource.external_id === asked[`${prefix}resource_external_id`],
    );
  };
  /** A resource of the test's organization, by the project's own id. */
  const findOwnResource = (type: string, id: string): TestResource | undefined =>
    findResource({ organization_id: home, resource_type_slug: type, resource_external_id: id });
  /** The resource and all it is in, up to the organization. */
  const listLineage = (resource: TestResource | undefined): readonly TestResource[] =>
    resource ? [resource, ...listLineage(resources.get(resource.parent_resource_id ?? ''))] : [];
  const listChildren = ({ id }: TestResource): TestResource[] =>
    [...resources.values()].filter(({ parent_resource_id: parent }) => parent === id);

  const hold = (resource: Omit<TestResource, 'updated_at'>): TestResource => {
    const held = { ...resource, updated_at: '2026-01-01T00:00:00.000Z' };
    resources.set(held.id, held);
    return held;
  };
  /** The resource of an organization itself, which WorkOS makes with it. */
  const getRoot = (organizationId: string): TestResource => {
    const own = { organization_id: organizationId, resource_type_slug: 'organization' };
    return (
      findResource({ ...own, resource_external_id: organizationId }) ??
      hold({
        ...own,
        id: newId('authz_resource'),
        external_id: organizationId,
        name: organizationId,
        parent_resource_id: null,
      })
    );
  };
  /**
   * Puts a resource in `parent`, a new one or one it holds: undefined when there is no such parent, or it is
   * in the resource.
   */
  const place = (asked: Asked, parent: TestResource | undefined): TestResource | undefined => {
    const held = findResource(asked);
    if (!parent || (held && listLineage(parent).includes(held))) {
      return undefined;
    }
    const { organization_id = '', resource_type_slug = '', resource_external_id: external_id = '' } = asked;
    return hold({
      id: held?.id ?? newId('authz_resource'),
      external_id,
      name: asked.name ?? held?.name ?? external_id,
      resource_type_slug,
      organization_id,
      parent_resource_id: parent.id,
    });
  };
  /** What a request says that a resource is in, or `current` when it says nothing of it. */
  const findParent = (asked: Asked, current: TestResource | undefined): TestResource | undefined =>
    (asked.parent_resource_id ?? asked.parent_resource_type_slug) === undefined
      ? current
      : findResource(asked, 'parent_');
  /** Removes a resource, all that is in it and every role on them. */
  const remove = (resource: TestResource): 204 => {
    for (const child of listChildren(resource)) {
      remove(child);
    }
    resources.delete(resource.id);
    grants = grants.filter(({ on }) => on !== resource.id);
    return 204;
  };

  /** Whether a role is for resources of this type, the only one WorkOS lets it be given on. */
  const isFor = (role: string, type: string): boolean => (typeOfRole.get(role) ?? type) === type;
  /** Leaves a membership or a group with one role on a resource. */
  const give = (holder: string, { id: on, resource_type_slug: type }: TestResource, role: string): void => {
    refuse(
      !isFor(role, type),
      `createTestWorkos: ${role} is for resources of the type ${typeOfRole.get(role)}, so WorkOS gives it on no ${type}: each role is for one type.`,
    );
    typeOfRole.set(role, type);
    const others = grants.filter((grant) => grant.holder !== holder || grant.on !== on);
    grants = [...others, { id: newId('role_assignment'), holder, role, on }];
  };
  /**
   * Gives and takes back roles in one change, or in none: when a resource or a role is not there, and when it
   * takes from a person what only a group gives them.
   */
  const change = (holder: string, asked: Asked, sent: unknown): number | undefined => {
    const { add = [], remove: taken = [] } = sent as Partial<Record<'add' | 'remove', readonly Asked[]>>;
    const named = (entries: readonly Asked[]) =>
      entries.map((entry) => ({
        role: entry.role_slug ?? '',
        type: entry.resource_type_slug ?? '',
        on: findResource({ ...asked, ...entry })?.id ?? '',
      }));
    const given = named(add);
    const changed = [...given, ...named(taken)];
    if (
      changed.some(({ on }) => !on) ||
      given.some(({ role, type }) => !Object.hasOwn(roles, role) || !isFor(role, type))
    ) {
      return undefined;
    }
    for (const { role, type } of given) {
      typeOfRole.set(role, type);
    }
    const held = assignments().filter(({ organization_membership_id: owner }) => owner === holder);
    const isOfGroups = named(taken).some(({ role, on }) => {
      const sources = held.filter(({ role: { slug }, resource }) => slug === role && resource.id === on);
      return sources.length > 0 && sources.every(({ source }) => source.type === 'group');
    });
    if (isOfGroups) {
      return 422;
    }
    const isChanged = (grant: TestGrant): boolean =>
      grant.holder === holder && changed.some(({ role, on }) => grant.role === role && grant.on === on);
    const others = grants.filter((grant) => !isChanged(grant));
    grants = [
      ...others,
      ...given.map(({ role, on }) => ({ id: newId('role_assignment'), holder, role, on })),
    ];
    return 204;
  };
  /** Every role as WorkOS lists them: one for each member who has it, given to them or to a group of theirs. */
  const assignments = () =>
    grants.flatMap(({ id, holder, role, on }) => {
      const group = groups.get(holder);
      const resource = resources.get(on);
      const record = (member: string, held: TestResource) => ({
        id: `${id}_${member}`,
        organization_membership_id: member,
        role: { slug: role },
        resource: held,
        source: { type: group ? 'group' : 'direct', group: group ?? null },
      });
      return resource ? (group?.members ?? [holder]).map((member) => record(member, resource)) : [];
    });
  /** What the roles a member has on any of these resources let them do. */
  const permissionsOn = (member: string | undefined, places: readonly TestResource[]): string[] => {
    const own = assignments().filter(
      ({ organization_membership_id: owner, resource }) => owner === member && places.includes(resource),
    );
    return [...new Set(own.flatMap(({ role }) => roles[role.slug] ?? []))];
  };

  /** The memberships of a person, of an organization or of both. */
  const membersIn = ({ user_id: user, organization_id: organization }: Asked): TestMember[] =>
    [...members.values()].filter(
      (member) => isListed(user, member.user_id) && isListed(organization, member.organization_id),
    );
  /** A membership as WorkOS answers it, with the role it has in the organization itself. */
  const describeMembership = (member: TestMember) => {
    const { id: root } = getRoot(member.organization_id);
    const role = grants.find(({ holder, on }) => holder === member.id && on === root)?.role;
    const user = { name: member.user_id, email: `${member.user_id}@example.test` };
    return { ...member, status: 'active', role: { slug: role }, user };
  };

  /** A question about one resource, which WorkOS answers at two addresses. */
  const about = (question: string, answer: (resource: TestResource, asked: Asked) => Answer): TestRoutes => {
    const answered = (asked: Asked): Answer => {
      const resource = findResource(asked);
      return resource && answer(resource, asked);
    };
    return {
      [`GET ${RESOURCES}/{resource_id}/${question}`]: answered,
      [`GET ${OWN}/${question}`]: answered,
    };
  };
  const permissions = (asked: Asked): Answer => {
    const resource = findResource(asked);
    return resource && permissionsOn(asked.member, listLineage(resource)).map((slug) => ({ id: slug, slug }));
  };
  const routes: TestRoutes = {
    'GET /user_management/organization_memberships': (asked) => membersIn(asked).map(describeMembership),
    // WorkOS answers this list whole, and keeps each role for one type of resource. Here it counts wherever it was given.
    'GET /authorization/organizations/{organization_id}/roles': () => ({
      data: Object.entries(roles).map(([slug, granted]) => ({
        slug,
        resource_type_slug: 'organization',
        permissions: granted,
      })),
    }),
    'GET /organizations/{organization_id}/groups/{group}': (asked) => {
      const group = groups.get(asked.group ?? '');
      return group?.organization_id === asked.organization_id ? group : undefined;
    },
    [`GET ${RESOURCES}`]: (asked) =>
      [...resources.values()].filter(
        (resource) =>
          isListed(asked.organization_id, resource.organization_id) &&
          isListed(asked.resource_type_slug, resource.resource_type_slug) &&
          isListed(asked.resource_external_id, resource.external_id) &&
          isListed(asked.parent_resource_id, resource.parent_resource_id),
      ),
    [`POST ${RESOURCES}`]: ({ external_id: externalId, ...asked }) => {
      const stated = { ...asked, resource_external_id: externalId };
      return findResource(stated)
        ? 409
        : place(stated, findParent(asked, getRoot(asked.organization_id ?? '')));
    },
    [`PATCH ${OWN}`]: (asked) => {
      const held = findResource(asked);
      return held && place(asked, findParent(asked, resources.get(held.parent_resource_id ?? '')));
    },
    [`DELETE ${OWN}`]: (asked) => {
      const held = findResource(asked);
      return held && remove(held);
    },
    ...about('role_assignments', ({ id }) => assignments().filter(({ resource }) => resource.id === id)),
    ...about('organization_memberships', (resource, { permission_slug: permission = '', assignment }) => {
      // `direct`, which WorkOS takes when nobody says, leaves out whoever may by a role further up.
      const places = assignment === 'indirect' ? listLineage(resource) : [resource];
      return [...members.values()]
        .filter(({ id }) => permissionsOn(id, places).includes(permission))
        .map(describeMembership);
    }),
    [`POST ${MEMBERSHIP}/check`]: (asked) => {
      const { member, permission_slug: permission = '' } = asked;
      const resource = findResource(asked);
      return resource && { authorized: permissionsOn(member, listLineage(resource)).includes(permission) };
    },
    [`GET ${MEMBERSHIP}/resources`]: (asked) => {
      const { member, permission_slug: permission = '' } = asked;
      const parent = findResource(asked, 'parent_');
      // It counts a role on the parent or on the one listed, and none further up
      // (https://workos.com/docs/fga/resource-discovery).
      return (
        parent &&
        listChildren(parent).filter((child) => permissionsOn(member, [child, parent]).includes(permission))
      );
    },
    [`GET ${MEMBERSHIP}/resources/{resource_id}/permissions`]: permissions,
    [`GET ${MEMBERSHIP}/resources/{resource_type_slug}/{resource_external_id}/permissions`]: permissions,
    [`GET ${MEMBERSHIP}/role_assignments`]: (asked) =>
      assignments().filter(
        ({ organization_membership_id: owner, resource }) =>
          owner === asked.member &&
          isListed(asked.resource_type_slug, resource.resource_type_slug) &&
          isListed(asked.resource_external_id, resource.external_id),
      ),
    [`PATCH ${MEMBERSHIP}/role_assignments`]: (asked, sent) => change(asked.member ?? '', asked, sent),
    [`PATCH ${GROUP}/role_assignments`]: (asked, sent) => change(asked.group ?? '', asked, sent),
  };

  /** Refuses a role the test did not state, which would let nobody do anything. */
  const refuseUnknownRole = (role: string): void => {
    refuse(
      !Object.hasOwn(roles, role),
      `createTestWorkos knows no role ${role}: state in roles what it lets people do.`,
    );
  };
  /**
   * The id of a person's membership. They are a member from then on, with the role the test says, if it says
   * one.
   */
  const join = (userId: string, organizationId = home, role?: string): string => {
    refuseForeignId('user', userId);
    refuseForeignId('org', organizationId);
    const [known] = membersIn({ user_id: userId, organization_id: organizationId });
    const member = known ?? { id: newId('om'), user_id: userId, organization_id: organizationId };
    members.set(member.id, member);
    if (role !== undefined || !known) {
      refuseUnknownRole(role ?? MEMBER);
      give(member.id, getRoot(organizationId), role ?? MEMBER);
    }
    return member.id;
  };

  return {
    routes,
    /**
     * What the session of a person says of their membership: their roles in the organization, and what those
     * grant there.
     */
    signIn: (userId: string, organizationId?: string, role?: string) => {
      const member = join(userId, organizationId, role);
      const root = getRoot(organizationId ?? home);
      const held = assignments()
        .filter(({ organization_membership_id: owner, resource }) => owner === member && resource === root)
        .map((assignment) => assignment.role.slug);
      return { role: held[0], roles: held, permissions: permissionsOn(member, [root]) };
    },
    register(
      type: string,
      id: string,
      { parent, name }: { parent?: { type: string; id: string }; name?: string } = {},
    ): string {
      const within = parent ? findOwnResource(parent.type, parent.id) : getRoot(home);
      const stated = { organization_id: home, resource_type_slug: type, resource_external_id: id, name };
      const placed = place(stated, within);
      if (!placed) {
        const where = parent ? `${parent.type} ${parent.id}` : 'the organization';
        throw new TypeError(`This test cannot put ${type} ${id} in ${where}: register what holds it first.`);
      }
      return placed.id;
    },
    /** Removes a resource by the id WorkOS gave it, and says whether it held one. */
    forget: (id: string): boolean => {
      const resource = resources.get(id);
      return resource !== undefined && remove(resource) === 204;
    },
    group(name: string, people: readonly string[]): string {
      const id = newId('group');
      groups.set(id, { id, name, organization_id: home, members: people.map((userId) => join(userId)) });
      return id;
    },
    grant(type: string, id: string, { user, group, role }: AccessHolder & { role: string }): void {
      const resource = findOwnResource(type, id);
      if (!resource) {
        throw new TypeError(`This test has no ${type} ${id}: register it before giving a role on it.`);
      }
      refuseUnknownRole(role);
      refuse(
        group !== undefined && !groups.has(group),
        `This test has no group ${group}: group() answers its id.`,
      );
      give(user === undefined ? group : join(user), resource, role);
    },
  };
};
