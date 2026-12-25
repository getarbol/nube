/**
 * Access decided by Auth0 FGA, or by OpenFGA, the open source server it runs. A store holds the resources of every
 * organization together, so nothing here is asked or told of one without its organization, by the relation of that name.
 */
import type { RegisteredEnv } from '../core/application/handler';
import type {
  AccessContext,
  AccessEntity,
  AccessGrant,
  AccessPerson,
  AccessProvider,
} from '../core/execution/access-provider';
import type { Principal } from '../core/identity/principal';
import { ProjectError, refuseMistake } from '../core/internal/checks';
import type { Secret } from '../core/internal/secrets';
import { refuseUnknownSettings } from '../core/internal/settings';
import type { OnlySettingsOf } from '../core/internal/settings';
import {
  createFgaClient,
  everyTuple,
  holds,
  objectsOf,
  pageOfTuples,
  peopleOf,
  takeInOrder,
  typesWith,
  writeTuples,
} from './fga';
import type { AskFga, Tuple } from './fga';

/** The store that decides, by the environment this Worker runs with. Its dashboard names each value as `FGA_…`. */
export interface Auth0AccessSettings {
  /** The address of the store's region, its `FGA_API_URL`: `https://api.us1.fga.dev`. Or that of an OpenFGA server of your own. */
  url: string;
  /** The store, its `FGA_STORE_ID`. */
  storeId: string;
  /** The client this Worker is to Auth0 FGA, its `FGA_CLIENT_ID`. It needs to read, to write when handlers write, and to query. */
  clientId?: string;
  /** The secret of that client, a Worker secret or one of a Secrets Store: `env.FGA_CLIENT_SECRET`. */
  clientSecret?: Secret;
  /** The key an OpenFGA server of your own asks for, in place of a client. Without either, nothing is sent, as one on your machine takes. */
  apiToken?: Secret;
  /** The authorization model to ask, so that a new one takes effect with a deployment. Left out, the latest. */
  modelId?: string;
  /** The relation an action is, such as `can_edit` for `edit`. Left out, `edit` is the relation `edit`. */
  relation?: (action: string, resource: string) => string;
}

/** A resource as a question names it, by the project's own id. */
type Resource = Pick<AccessEntity, 'type' | 'id'>;

/** The relation of each resource with its organization, and what a resource directly in one is written with. */
const ORGANIZATION = 'organization';
/** The relation of an organization with its people, and of a group with its own. */
const MEMBER = 'member';
/** An id a store can hold, never the `*` that means everyone. Nobody was ever granted, nor given, any other. */
const HELD_ID = /^(?!\*$)[^\s:#\p{Cc}]+$/u;
const isHeld = (id: string): boolean => HELD_ID.test(id);

/** A resource or a person as a tuple names them. */
const nameOf = ({ type, id }: Resource): string => `${type}:${id}`;
/** The id in such a name. */
const idIn = (name: string): string => name.slice(name.indexOf(':') + 1);
/** Who calls, as a tuple names them: `user:auth0|ana`, or `service:<client id>`. */
const callerName = ({ actorKind, actorId }: Principal): string => `${actorKind}:${actorId}`;
/** Who has a role, as a tuple names them: a person, or all who are in a group. */
const holderName = ({ type, id }: AccessGrant['subject']): string =>
  type === 'group' ? `group:${id}#${MEMBER}` : `user:${id}`;
/** What says that somebody has a role on a resource. */
const roleTuple =
  (subject: AccessGrant['subject'], resource: Resource) =>
  (role: string): Tuple => ({ user: holderName(subject), relation: role, object: nameOf(resource) });
/**
 * Whether a tuple says what its object is in: the relation is the type of that, as in `workspace:sales` is the `workspace`
 * of `project:atlas`.
 */
const isPlacement = ({ user, relation }: Tuple): boolean =>
  user.startsWith(`${relation}:`) && !user.includes('#');

/** Whether each resource is of the caller's organization. */
const areOwn = async (
  ask: AskFga,
  { organizationId }: Principal,
  resources: readonly Resource[]
): Promise<boolean[]> => {
  const user = nameOf({ type: ORGANIZATION, id: organizationId });
  const asked = resources.filter(({ type, id }) => type !== ORGANIZATION && isHeld(id)).map(nameOf);
  const answers = await holds(
    ask,
    asked.map((resource) => ({ user, relation: ORGANIZATION, object: resource }))
  );
  // An organization is asked of nobody: the caller's own is its token's.
  return resources.map((resource) =>
    resource.type === ORGANIZATION
      ? resource.id === organizationId
      : answers[asked.indexOf(nameOf(resource))] === true
  );
};

/** Whether a role was given to a group. */
const isGroups = ({ user }: Tuple): boolean => user.startsWith('group:');
/** The role of each person on a resource. One given to the person comes before one of a group of theirs, which they cannot lose alone. */
const roleByPerson = async (
  ask: AskFga,
  given: readonly Tuple[]
): Promise<ReadonlyMap<string, Pick<AccessPerson, 'role' | 'group'>>> => {
  const ofGroups = await Promise.all(
    given.filter(isGroups).map(async ({ user, relation: role }) => {
      const id = idIn(user).replace(`#${MEMBER}`, '');
      const people = await peopleOf(ask, { type: 'group', id, relation: MEMBER });
      // A store knows a group by its id alone.
      return people.map((person) => [person, { role, group: { id, name: id } }] as const);
    })
  );
  const own = given
    .filter(({ user }) => user.startsWith('user:'))
    .map(({ user, relation: role }) => [idIn(user), { role }] as const);
  return new Map<string, Pick<AccessPerson, 'role' | 'group'>>([...ofGroups.flat(), ...own]);
};

/**
 * Forgets a resource and all that is in it, from the bottom up: a resource goes once nothing is in it, and what says where
 * it is goes last, so that repeating what was cut short finds the rest. It reads a page at a time and never needs them all.
 */
const forget = async (
  ask: AskFga,
  resource: Resource,
  { typesIn, seen }: { typesIn: (type: string) => Promise<string[]>; seen: Set<string> }
): Promise<void> => {
  const name = nameOf(resource);
  seen.add(name);
  for (const type of await typesIn(resource.type)) {
    let isMore: boolean;
    do {
      const { found, next } = await pageOfTuples(ask, {
        user: name,
        relation: resource.type,
        object: `${type}:`,
      });
      const children = found.filter(({ object }) => !seen.has(object));
      await Promise.all(
        children.map(async ({ object }) => await forget(ask, { type, id: idIn(object) }, { typesIn, seen }))
      );
      // What was forgotten is in no page, so the first one holds others.
      isMore = next !== undefined && children.length > 0;
    } while (isMore);
  }
  let isWhole: boolean;
  do {
    const { found, next } = await pageOfTuples(ask, { object: name });
    isWhole = !next;
    const roles = found.filter((tuple) => !isPlacement(tuple));
    await takeInOrder(ask, isWhole ? [...roles, ...found.filter(isPlacement)] : roles);
  } while (!isWhole);
};

/**
 * The provider of an `access.ts` whose decisions Auth0 FGA makes, or an OpenFGA server of your own. The store's
 * authorization model declares each type of `access.ts`, its actions and its roles as relations, and `organization`: a
 * resource of another organization is denied whatever the model says of the person. Auth0 FGA does not speak AuthZEN,
 * OpenID's standard, which is what `authzenAccess` asks with.
 *
 * @example
 * ```ts
 * export default defineAccess({
 *   resources: { workspace: ['read'], project: ['read', 'edit'] },
 *   provider: auth0Access((env) => ({
 *     url: env.FGA_API_URL,
 *     storeId: env.FGA_STORE_ID,
 *     clientId: env.FGA_CLIENT_ID,
 *     clientSecret: env.FGA_CLIENT_SECRET,
 *   })),
 * });
 * ```
 * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#decide-with-auth0-fga)
 */
export const auth0Access = <E = RegisteredEnv, S extends Auth0AccessSettings = Auth0AccessSettings>(
  settings: (env: E) => S & OnlySettingsOf<Auth0AccessSettings, S>
): Required<AccessProvider<E>> => {
  const clientOf = createFgaClient();

  /** The store of a request's environment, asked within the request's time, and the relation each action is there. */
  const storeOf = ({ env, signal }: AccessContext<E>) => {
    const stated: Auth0AccessSettings = settings(env);
    refuseUnknownSettings('auth0Access', stated, [
      'url',
      'storeId',
      'clientId',
      'clientSecret',
      'apiToken',
      'modelId',
      'relation',
    ]);
    const { relation = (action: string) => action } = stated;
    return { ask: clientOf(stated, signal), relation };
  };

  /** Which of these actions the caller may do to a resource, which is of its organization or allows none. */
  const permitted = async (
    resource: Resource,
    actions: readonly string[],
    context: AccessContext<E>
  ): Promise<string[]> => {
    const { principal } = context;
    const isItself = resource.type === ORGANIZATION;
    if (
      !isHeld(resource.id) ||
      !isHeld(principal.actorId) ||
      (isItself && resource.id !== principal.organizationId)
    ) {
      return [];
    }
    const { ask, relation } = storeOf(context);
    const named = { object: nameOf(resource) };
    const own = {
      ...named,
      user: nameOf({ type: ORGANIZATION, id: principal.organizationId }),
      relation: ORGANIZATION,
    };
    const asked = actions.map((action) => ({
      ...named,
      user: callerName(principal),
      relation: relation(action, resource.type),
    }));
    const answers = await holds(ask, isItself ? asked : [...asked, own]);
    const isOwn = isItself || answers.at(-1) === true;
    return isOwn ? actions.filter((_, index) => answers[index]) : [];
  };

  return {
    async evaluate({ action, resource }, context) {
      const [allowed] = await permitted(resource, [action.name], context);
      return allowed !== undefined;
    },
    async searchActions({ resource, actions }, context) {
      return await permitted(resource, actions, context);
    },
    async search({ action, resource: { type, parent } }, context) {
      const { principal } = context;
      if (!isHeld(principal.actorId) || (parent && !isHeld(parent.id))) {
        return [];
      }
      const { ask, relation } = storeOf(context);
      const organization = nameOf({ type: ORGANIZATION, id: principal.organizationId });
      /** What is in the parent, and nothing further down; without one, all that the organization has. */
      const inside = async (): Promise<string[]> => {
        if (!parent) {
          return await objectsOf(ask, { user: organization, relation: ORGANIZATION, type });
        }
        const [placed, [isOwn]] = await Promise.all([
          everyTuple(ask, { user: nameOf(parent), relation: parent.type, object: `${type}:` }),
          areOwn(ask, principal, [parent]),
        ]);
        return isOwn ? placed.map(({ object }) => idIn(object)) : [];
      };
      const [reached, own] = await Promise.all([
        objectsOf(ask, { user: callerName(principal), relation: relation(action.name, type), type }),
        inside(),
      ]);
      const held = new Set(own);
      return reached.filter((id) => held.has(id));
    },
    async searchPeople({ action, resource, roles }, context) {
      const { ask, relation } = storeOf(context);
      const [isOwn] = await areOwn(ask, context.principal, [resource]);
      if (!isOwn) {
        return [];
      }
      const [people, written] = await Promise.all([
        peopleOf(ask, { ...resource, relation: relation(action.name, resource.type) }),
        roles.length ? everyTuple(ask, { object: nameOf(resource) }) : [],
      ]);
      const given = await roleByPerson(
        ask,
        written.filter((tuple) => roles.includes(tuple.relation))
      );
      return people.map((id) => ({ id, ...given.get(id) }));
    },
    async register({ type, id, parent }, context) {
      refuseMistake(
        !isHeld(id) || !isHeld(parent.id),
        `Auth0 FGA holds no id with a space, a colon or a #, and this ${type} or its parent has one.`
      );
      const { ask } = storeOf(context);
      const named = { object: nameOf({ type, id }) };
      const [written, [isOwn, isParentOwn]] = await Promise.all([
        everyTuple(ask, named),
        areOwn(ask, context.principal, [{ type, id }, parent]),
      ]);
      const before = written.filter(isPlacement);
      if (!isParentOwn || (before.length && !isOwn)) {
        const other = isParentOwn ? type : parent.type;
        throw new ProjectError(
          `Auth0 FGA holds no such ${other} of this organization: register what a resource is in before it, and make each id with defineId.`
        );
      }
      const placed: Tuple = { user: nameOf(parent), relation: parent.type, ...named };
      await writeTuples(ask, { added: [placed], taken: before.filter(({ user }) => user !== placed.user) });
    },
    async unregister(resource, context) {
      const { ask } = storeOf(context);
      const [isOwn] = await areOwn(ask, context.principal, [resource]);
      if (!isOwn) {
        return;
      }
      const known = new Map<string, Promise<string[]>>();
      const typesIn = async (type: string): Promise<string[]> => {
        const types = known.get(type) ?? typesWith(ask, type);
        known.set(type, types);
        return await types;
      };
      await forget(ask, resource, { typesIn, seen: new Set() });
    },
    async grant({ subject, resource, role, roles }, context) {
      const { principal } = context;
      if (!isHeld(subject.id)) {
        return false;
      }
      const { ask } = storeOf(context);
      const organization = { type: ORGANIZATION, id: principal.organizationId };
      const isCaller = subject.type === 'user' && subject.id === principal.actorId;
      /** Whether whoever is given the role is of the organization. The caller's token says that they are. */
      const isOfOrganization = async (): Promise<boolean | undefined> => {
        if (isCaller) {
          return true;
        }
        const [is] =
          subject.type === 'group'
            ? await areOwn(ask, principal, [subject])
            : await holds(ask, [
                { user: holderName(subject), relation: MEMBER, object: nameOf(organization) },
              ]);
        return is;
      };
      const [[isOwn], isMember] = await Promise.all([areOwn(ask, principal, [resource]), isOfOrganization()]);
      if (!isOwn) {
        throw new ProjectError(
          `Auth0 FGA holds no such ${resource.type} of this organization: register it before granting it.`
        );
      }
      if (!isMember) {
        return false;
      }
      const tupleOf = roleTuple(subject, resource);
      await writeTuples(ask, {
        added: [tupleOf(role)],
        taken: roles.filter((other) => other !== role).map(tupleOf),
      });
      return true;
    },
    async revoke({ subject, resource, roles }, context) {
      const { ask } = storeOf(context);
      const [isOwn] = await areOwn(ask, context.principal, [resource]);
      // Somebody who is no longer of the organization keeps their roles, which are taken all the same.
      if (isOwn && isHeld(subject.id) && roles.length) {
        await writeTuples(ask, { taken: roles.map(roleTuple(subject, resource)) });
      }
    },
  };
};
