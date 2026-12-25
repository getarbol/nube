/**
 * What an Auth0 FGA store holds in a test, tuples, and what it answers about them. A test states no authorization model: what
 * each role lets people do reaches all that is in the resource it was given on, as the model of the guide has it.
 */
import type { Tuple } from '../auth0/fga';
import type { AccessHolder } from '../core/execution/access-check';
import { refuse } from '../core/internal/checks';

/** A resource, by the project's own id. */
interface Named {
  readonly type: string;
  readonly id: string;
}
/** The body of a request to a store, whichever it is. */
interface Sent {
  readonly checks?: readonly { readonly correlation_id: string; readonly tuple_key: Tuple }[];
  readonly tuple_key?: Partial<Tuple>;
  readonly page_size?: number;
  readonly continuation_token?: string;
  readonly writes?: { readonly tuple_keys: readonly Tuple[] };
  readonly deletes?: { readonly tuple_keys: readonly Tuple[] };
  readonly user?: string;
  readonly relation?: string;
  readonly type?: string;
  readonly object?: Named;
}

/** The most relations a store answers at once, and the most tuples it writes. */
const MAX_CHECKED = 50;
const MAX_WRITTEN = 40;
/** The most characters of an object and of a user, each with its type. */
const OBJECT_LENGTH = 256;
const USER_LENGTH = 512;
const ORGANIZATION = 'organization';
const MEMBER = 'member';

const nameOf = ({ type, id }: Named): string => `${type}:${id}`;
const typeOf = (name: string): string => name.slice(0, name.indexOf(':'));
const idOf = (name: string): string => name.slice(name.indexOf(':') + 1);
/** Refuses a name, `<type>:<id>`, that no store takes. */
const checkName = (name: string, length = OBJECT_LENGTH): void => {
  refuse(
    name.length > length || !/^[^\s:#]+:(?!\*$)[^\s:#]+$/.test(name),
    `createTestAuth0: a store holds no ${name}. An id has no space, colon or #, and at most ${length} characters with its type.`
  );
};
/** Whether a store takes what a request names, which may name less than a whole tuple. */
const isShort = ({ user = '', object: resource = '' }: Partial<Tuple>): boolean =>
  user.length <= USER_LENGTH && resource.length <= OBJECT_LENGTH;
const isSame = (one: Tuple, other: Tuple): boolean =>
  one.user === other.user && one.relation === other.relation && one.object === other.object;

/** Whether a tuple is about what a question names, which may be every object of a type: `project:`. */
const isAbout = (tuple: Tuple, { user, relation, object: resource = '' }: Partial<Tuple>): boolean =>
  (user === undefined || tuple.user === user) &&
  (relation === undefined || tuple.relation === relation) &&
  (resource.endsWith(':') ? tuple.object.startsWith(resource) : tuple.object === resource);

/**
 * A store, and its answers. `roles` says what each role grants, as `<type>:<relation>`, and `home` is the organization whose
 * resources, groups and roles a test states.
 */
export const createTestStore = (roles: Readonly<Record<string, readonly string[]>>, home: string) => {
  let tuples: readonly Tuple[] = [];
  const add = (added: Tuple): void => {
    tuples = [...tuples.filter((tuple) => !isSame(tuple, added)), added];
  };
  const isKnownRole = (role: string): boolean => Object.hasOwn(roles, role);

  /** Whether a tuple says what its object is in, by the type of that. A role may be named like a type. */
  const isPlacement = ({ user, relation }: Tuple): boolean =>
    typeOf(user) === relation && !user.includes('#') && !isKnownRole(relation);

  /** Whether the model would declare the relation of a tuple. */
  const isDeclared = (tuple: Tuple): boolean =>
    isPlacement(tuple) || tuple.relation === MEMBER || isKnownRole(tuple.relation);

  /** A resource and all it is in, up to its organization. */
  const lineOf = (name: string): readonly string[] => {
    const line = new Set([name]);
    // A set gives what is added to it while it is read, and each once: two may be in each other.
    for (const one of line) {
      for (const { user } of tuples.filter((tuple) => tuple.object === one && isPlacement(tuple))) {
        line.add(user);
      }
    }
    return [...line];
  };
  /** The names a role may have been given to that reach somebody: theirs, and that of each group they are in. */
  const namesOf = (user: string): readonly string[] => [
    user,
    ...tuples
      .filter((tuple) => tuple.user === user && tuple.relation === MEMBER)
      .map(({ object: group }) => `${group}#${MEMBER}`),
  ];
  /** Whether a relation holds: written as it is, by the organization of what a resource is in, or by a role on any of those. */
  const holds = ({ user, relation, object: resource }: Tuple): boolean => {
    const [names, line] = [namesOf(user), lineOf(resource)];
    if (relation === ORGANIZATION) {
      return line.includes(user);
    }
    const permission = `${typeOf(resource)}:${relation}`;
    return tuples.some(
      (tuple) =>
        names.includes(tuple.user) &&
        ((tuple.object === resource && tuple.relation === relation) ||
          (line.includes(tuple.object) && roles[tuple.relation]?.includes(permission)))
    );
  };
  const answers: Readonly<Record<string, (sent: Sent) => object | undefined>> = {
    'batch-check': ({ checks = [] }) => {
      const answered = checks.map(({ correlation_id: id, tuple_key: tuple }) => [
        id,
        { allowed: holds(tuple) },
      ]);
      return checks.length > MAX_CHECKED ? undefined : { result: Object.fromEntries(answered) };
    },
    'list-objects': ({ user = '', relation = '', type = '' }) => {
      const known = [...new Set(tuples.map(({ object: resource }) => resource))];
      return {
        objects: known.filter(
          (resource) => typeOf(resource) === type && holds({ user, relation, object: resource })
        ),
      };
    },
    'list-users': ({ object: resource = { type: '', id: '' }, relation = '' }) => {
      const known = [...new Set(tuples.map(({ user }) => user))].filter((user) => typeOf(user) === 'user');
      const found = known.filter((user) => holds({ user, relation, object: nameOf(resource) }));
      return { users: found.map((user) => ({ object: { type: 'user', id: idOf(user) } })) };
    },
    read: ({ tuple_key: about = {}, page_size: size = 50, continuation_token: from = '0' }) => {
      const found = tuples.filter((tuple) => isAbout(tuple, about));
      const end = Number(from) + size;
      return {
        tuples: found.slice(Number(from), end).map((tuple) => ({ key: tuple })),
        continuation_token: end < found.length ? String(end) : '',
      };
    },
    write: ({ writes, deletes }) => {
      const added = writes?.tuple_keys ?? [];
      const taken = deletes?.tuple_keys ?? [];
      if (!added.every(isDeclared) || added.length + taken.length > MAX_WRITTEN) {
        return undefined;
      }
      tuples = tuples.filter((tuple) => !taken.some((other) => isSame(tuple, other)));
      for (const tuple of added) {
        add(tuple);
      }
      return {};
    },
    'authorization-models': () => {
      const types = [...new Set(tuples.map(({ object: resource }) => typeOf(resource)))];
      const placed = tuples.filter(isPlacement);
      const relationsOf = (type: string) =>
        placed
          .filter(({ object: resource }) => typeOf(resource) === type)
          .map(({ relation }) => [relation, {}]);
      const definitions = types.map((type) => ({ type, relations: Object.fromEntries(relationsOf(type)) }));
      return { authorization_models: [{ id: 'model_TEST', type_definitions: definitions }] };
    },
  };

  const homeName = nameOf({ type: ORGANIZATION, id: home });
  /** Puts a person in an organization, which a store has to be told. */
  const join = (userId: string, organizationId = home): void => {
    checkName(`user:${userId}`, USER_LENGTH);
    add({ user: `user:${userId}`, relation: MEMBER, object: `${ORGANIZATION}:${organizationId}` });
  };

  return {
    /** What the store answers, or undefined for what it refuses: more than it takes, or what its model does not declare. */
    answer(asked: string, sent: Sent): object | undefined {
      const { checks = [], tuple_key: about = {}, writes, deletes, user = '' } = sent;
      const named = [
        ...checks.map(({ tuple_key: tuple }) => tuple),
        ...(writes?.tuple_keys ?? []),
        ...(deletes?.tuple_keys ?? []),
        about,
        { user, object: sent.object ? nameOf(sent.object) : '' },
      ];
      return named.every(isShort) ? answers[asked]?.(sent) : undefined;
    },
    join,
    register(resource: Named, parent: Named | undefined): void {
      const [name, within] = [nameOf(resource), parent ? nameOf(parent) : homeName];
      checkName(name);
      if (!lineOf(within).includes(homeName) || lineOf(within).includes(name)) {
        throw new TypeError(`This test cannot put ${name} in ${within}: register what holds it first.`);
      }
      tuples = tuples.filter((tuple) => tuple.object !== name || !isPlacement(tuple));
      add({ user: within, relation: typeOf(within), object: name });
    },
    group(id: string, people: readonly string[]): void {
      const group = `group:${id}`;
      checkName(group);
      add({ user: homeName, relation: ORGANIZATION, object: group });
      for (const userId of people) {
        join(userId);
        add({ user: `user:${userId}`, relation: MEMBER, object: group });
      }
    },
    grant(resource: Named, { user, group, role }: AccessHolder & { role: string }): void {
      const name = nameOf(resource);
      refuse(
        !lineOf(name).includes(homeName),
        `This test has no ${name}: register it before giving a role on it.`
      );
      refuse(
        !isKnownRole(role),
        `createTestAuth0 knows no role ${role}: state in roles what it lets people do.`
      );
      refuse(
        group !== undefined && !lineOf(`group:${group}`).includes(homeName),
        `This test has no group ${group}: group() makes one.`
      );
      if (user !== undefined) {
        join(user);
      }
      const holder = user === undefined ? `group:${group}#${MEMBER}` : `user:${user}`;
      tuples = tuples.filter(
        (tuple) => tuple.user !== holder || tuple.object !== name || !isKnownRole(tuple.relation)
      );
      add({ user: holder, relation: role, object: name });
    },
  };
};
