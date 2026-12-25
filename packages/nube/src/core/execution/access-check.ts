/**
 * Access to one resource as execution and a handler ask it: before a route's handler runs, over HTTP and MCP alike, and
 * inside it for a resource its contract does not name. A denial is `FORBIDDEN`; no answer is never a grant. A handler also
 * says here what exists and who has a role on it, to the provider that decides by it.
 */
import { OperationError } from '../application/handler';
import { standardErrors } from '../errors/errors';
import { ProjectError, refuseMistake } from '../internal/checks';
import { inLanes } from '../internal/wait';
import { mayBeTop, statedOf } from './access';
import type {
  AccessConfig,
  AccessRule,
  ProjectProvider,
  ResourceAction,
  ResourceName,
  ResourceParent,
  ResourceRole,
  WrittenResource,
} from './access';
import type { AccessEntity, AccessGrant, AccessProvider } from './access-provider';
import { answerTo } from './ask';
import type { AskingCaller } from './ask';

/** A resource, by the project's own id. */
type Resource = Pick<AccessEntity, 'type' | 'id'>;
/** What a resource is in. One directly in the organization is said to be in nothing. */
interface AccessParent<T extends ResourceName> {
  /** The type of what it is in: one that `access.ts` states as its `parent`. */
  readonly type: T extends WrittenResource ? Exclude<ResourceParent<T>, 'organization'> : ResourceName;
  /** The project's own id of what it is in. */
  readonly id: string;
}
/** The name of a resource, which any may have. */
interface NamedResource {
  /** What an administrator reads in the policy service's own screens: the id, when it is left out. */
  readonly name?: string;
}
/** What `register` is told beside the resource, which may be left out for one directly in the organization. */
type Registration<T extends WrittenResource> =
  'organization' extends ResourceParent<T>
    ? [
        registration?: NamedResource & {
          /** What it is in: the organization itself, when it is left out. */
          readonly parent?: AccessParent<T>;
        },
      ]
    : [
        registration: NamedResource & {
          /** What it is in, now: one held already is moved there. */
          readonly parent: AccessParent<T>;
        },
      ];
/** Who has a role on a resource: a person or a group. */
export type AccessHolder =
  | {
      /** A person of the caller's organization, by the id that is `auth.userId` when they call. */
      readonly user: string;
      readonly group?: never;
    }
  | {
      /** A group of the caller's organization, by the id the policy service gave it. */
      readonly group: string;
      readonly user?: never;
    };
/** The role somebody is given. */
interface GivenRole<T extends WrittenResource> {
  /** One that `access.ts` declares for the type. They keep no other of those on the resource. */
  readonly role: ResourceRole<T>;
}

/** What a handler may ask and say. */
interface AccessVerbs {
  /**
   * Whether the caller may do something to one resource. The contract's `access` asks it for a resource the input names:
   * ask here for any other. Each question is asked once per request, until the request writes something.
   *
   * @example
   * ```ts
   * const canEdit = await access.check('edit', 'project', note.projectId);
   * ```
   * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#ask-inside-a-handler)
   */
  check: <T extends ResourceName>(
    /** One of the actions `access.ts` lists for the type. */
    action: ResourceAction<T>,
    /** The type of the resource, as `access.ts` names it. */
    resource: T,
    /** The project's own id of the resource. */
    id: string
  ) => Promise<boolean>;
  /**
   * The ids of the resources the caller may do something to, for a query to filter by: one question for a whole list, never
   * one per row. It fails rather than answer a part of them.
   *
   * @example
   * ```ts
   * const ids = await access.list('read', 'project', { type: 'workspace', id: workspaceId });
   * ```
   * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#ask-inside-a-handler)
   */
  list: <T extends ResourceName>(
    /** One of the actions `access.ts` lists for the type. */
    action: ResourceAction<T>,
    /** The type of the resources, as `access.ts` names it. */
    resource: T,
    /** What they are in. Without it, a type that is directly in the organization lists those, and any other every one. */
    parent?: AccessParent<T>
  ) => Promise<readonly string[]>;
  /**
   * Has whoever decides hold a resource, or says where one it holds has moved. Register a new one before its row exists, so
   * no row is ever without its access.
   *
   * @example
   * ```ts
   * await access.register('project', id, { parent: { type: 'workspace', id: workspaceId } });
   * ```
   * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#say-what-exists-and-who-has-a-role)
   */
  register: <T extends WrittenResource>(
    /** The type of the resource, one that `access.ts` states in full. */
    resource: T,
    /** The project's own id of it, made in the handler: one that a caller chose could be another's, which this would move. */
    id: string,
    /** What it is in, and its name. */
    ...registration: Registration<T>
  ) => Promise<void>;
  /**
   * Forgets a resource, all that is in it and every role on them, once its row is gone. One already forgotten is no error.
   *
   * @example
   * ```ts
   * await access.unregister('project', projectId);
   * ```
   * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#say-what-exists-and-who-has-a-role)
   */
  unregister: (
    /** The type of the resource, one that `access.ts` states in full. */
    resource: WrittenResource,
    /** The project's own id of the resource. */
    id: string
  ) => Promise<void>;
  /**
   * Gives a person or a group its one role on a resource, in place of any other that `access.ts` declares. Someone who is not
   * of the caller's organization is `INVALID_INPUT`.
   *
   * @example
   * ```ts
   * await access.grant('project', projectId, { user: userId, role: 'project-editor' });
   * ```
   * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#say-what-exists-and-who-has-a-role)
   */
  grant: <T extends WrittenResource>(
    /** The type of the resource, one that `access.ts` states in full. */
    resource: T,
    /** The project's own id of the resource. */
    id: string,
    /** Who is given the role, `{ user }` or `{ group }`, and which. */
    grant: AccessHolder & GivenRole<T>
  ) => Promise<void>;
  /**
   * Takes back the role a person or a group was given on a resource. What they may do by other means stays.
   *
   * @example
   * ```ts
   * await access.revoke('project', projectId, { user: userId });
   * ```
   * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#say-what-exists-and-who-has-a-role)
   */
  revoke: (
    /** The type of the resource, one that `access.ts` states in full. */
    resource: WrittenResource,
    /** The project's own id of the resource. */
    id: string,
    /** Who had it: `{ user }` or `{ group }`. */
    holder: AccessHolder
  ) => Promise<void>;
}
/** The method of a provider that each verb needs. */
interface NeededMethod {
  check: 'evaluate';
  list: 'search';
  register: 'register';
  unregister: 'unregister';
  grant: 'grant';
  revoke: 'revoke';
}
/** The verbs a provider can answer. Any other is a function nobody can call, whose parameter says what is missing. */
export type AccessCheckOf<Provider> = {
  readonly [Verb in keyof AccessVerbs]: NeededMethod[Verb] extends keyof Provider
    ? AccessVerbs[Verb]
    : (...missing: `the provider of access.ts has no ${NeededMethod[Verb]}`[]) => never;
};
/** What a handler asks, and says, of access to the resources of `access.ts`. */
export type AccessCheck = AccessCheckOf<ProjectProvider>;

/** What a method of a provider is given. */
type RequestOf<Method extends keyof AccessProvider> = Parameters<NonNullable<AccessProvider[Method]>>[0];
/** What a method of a provider answers. */
type AnswerOf<Method extends keyof AccessProvider> = Awaited<ReturnType<NonNullable<AccessProvider[Method]>>>;
/** How a method is asked for: the verb of a handler, the log line of a missing answer, and what counts as an answer. */
interface Asked<Method extends keyof AccessProvider> {
  readonly verb: keyof AccessVerbs;
  readonly event: string;
  readonly isAnswer: (answer: unknown) => answer is AnswerOf<Method>;
}
/** Whether an answer is a decision, and nothing that only looks like one. */
const isDecision = (answer: unknown): answer is boolean => typeof answer === 'boolean';
/** Whether an answer is a list of ids. */
const areIds = (answer: unknown): answer is readonly string[] =>
  Array.isArray(answer) && answer.every((id) => typeof id === 'string');
/** A write that ended is done, whatever it answers. */
const isDone = (_answer: unknown): _answer is AnswerOf<'register'> => true;
/** Each method of a provider, and how it is asked for. */
const ASKED: { readonly [Method in keyof AccessProvider]-?: Asked<Method> } = {
  evaluate: { verb: 'check', event: 'nube.access.check_failed', isAnswer: isDecision },
  search: { verb: 'list', event: 'nube.access.list_failed', isAnswer: areIds },
  register: { verb: 'register', event: 'nube.access.write_failed', isAnswer: isDone },
  unregister: { verb: 'unregister', event: 'nube.access.write_failed', isAnswer: isDone },
  grant: { verb: 'grant', event: 'nube.access.write_failed', isAnswer: isDecision },
  revoke: { verb: 'revoke', event: 'nube.access.write_failed', isAnswer: isDone },
};
/**
 * How many writes of one request run at once. A Worker waits for six answers at a time, and a write asks one thing after
 * another: with more, all of them would share the time that each one has.
 */
const WRITES_AT_ONCE = 6;

/** A person or a group, as a provider reads it. */
const subjectOf = ({ user, group }: AccessHolder): AccessGrant['subject'] =>
  user === undefined ? { type: 'group', id: group } : { type: 'user', id: user };
/** The answer to a role for someone the organization does not have. The core does not know which field named them. */
const notInOrganization = ({ type }: AccessGrant['subject']): OperationError => {
  const message = `must name ${type === 'user' ? 'an active member' : 'a group'} of the organization`;
  const issues = [{ path: '', message, code: 'NOT_IN_ORGANIZATION' }];
  return new OperationError(standardErrors.invalidInput.create({ issues }));
};

/**
 * The access of one request's caller, as `access` (what `defineAccess` returned) decides it. Each question is
 * asked once per request, whoever repeats it, until the request writes something.
 */
export const accessOf = <E>(access: AccessConfig | undefined, caller: AskingCaller<E>): AccessCheck => {
  const { principal } = caller;
  const subject: AccessEntity = {
    type: principal.actorKind,
    id: principal.actorId,
    properties: { organization_id: principal.organizationId },
  };
  const organization = { type: 'organization', id: principal.organizationId };
  const decided = new Map<string, Promise<boolean>>();
  const inTurn = inLanes(WRITES_AT_ONCE);

  /** What `access.ts` states, once the project has one. */
  const declared = (): AccessConfig => {
    if (!access) {
      throw new ProjectError(
        'access asks who may touch a resource: declare it in access.ts with defineAccess.'
      );
    }
    return access;
  };
  /** The roles it declares for a resource type. */
  const rolesOf = (type: string) => statedOf(declared().resources, type)?.roles ?? [];
  /** Asks the provider one thing, or tells it one, about a resource type and an action that `access.ts` declares. */
  const ask = async <Method extends keyof AccessProvider>(
    method: Method,
    request: RequestOf<Method>,
    { resource, action }: { resource: string; action?: string }
  ): Promise<AnswerOf<Method>> => {
    const { resources, provider } = declared();
    const actions = statedOf(resources, resource)?.actions;
    refuseMistake(
      !actions || (action !== undefined && !actions.includes(action)),
      `access.ts declares no ${action === undefined ? resource : `action ${action} of ${resource}`}.`
    );
    const { verb, event, isAnswer } = ASKED[method] as Asked<Method>;
    const answering = provider[method] as ((...asked: unknown[]) => unknown) | undefined;
    if (!answering) {
      throw new ProjectError(`The provider of access.ts has no ${method}, which access.${verb} needs.`);
    }
    return await answerTo({
      span: ['access', verb === 'check' ? '' : verb, action, resource].filter(Boolean).join(' '),
      event,
      fields: { requestId: principal.requestId, verb, resource, ...(action ? { action } : {}) },
      ask: (signal) => answering.call(provider, request, { ...caller, signal }),
      isAnswer,
    });
  };
  /** Tells the provider one thing, a few at a time. No decision made before it stands once it ends, done or not. */
  const write = async <Method extends 'register' | 'unregister' | 'grant' | 'revoke'>(
    method: Method,
    request: RequestOf<Method>,
    { type, id }: Resource
  ): Promise<AnswerOf<Method>> => {
    refuseMistake(!id, `access.${method} takes the id of a ${type}, and it was given an empty text.`);
    try {
      return await inTurn(async () => await ask(method, request, { resource: type }));
    } finally {
      decided.clear();
    }
  };

  // Here a name is any text. What the compiler holds a project to is in `AccessCheck`.
  const verbs = {
    async check(action: string, resource: string, id: string): Promise<boolean> {
      const key = JSON.stringify([action, resource, id]);
      const request = { subject, action: { name: action }, resource: { type: resource, id } };
      const decision = decided.get(key) ?? ask('evaluate', request, { action, resource });
      decided.set(key, decision);
      return await decision;
    },
    async list(action: string, resource: string, parent?: Resource): Promise<readonly string[]> {
      const within = parent ?? (mayBeTop(declared().resources, resource) ? organization : undefined);
      const searched = { type: resource, ...(within ? { parent: within } : {}) };
      const request = { subject, action: { name: action }, resource: searched };
      return await ask('search', request, { action, resource });
    },
    async register(
      type: string,
      id: string,
      { parent = organization, name }: { parent?: Resource; name?: string } = {}
    ): Promise<void> {
      const placement = { type, id, parent, ...(name ? { name } : {}) };
      await write('register', placement, placement);
    },
    async unregister(type: string, id: string): Promise<void> {
      await write('unregister', { type, id }, { type, id });
    },
    async grant(
      type: string,
      id: string,
      { role, ...holder }: AccessHolder & { role: string }
    ): Promise<void> {
      const resource = { type, id };
      const granted = subjectOf(holder);
      const roles = rolesOf(type);
      // The compiler says so first. A role that a cast let through never reaches the policy service, which may have it.
      refuseMistake(!roles.includes(role), `access.ts declares no such role of ${type}.`);
      refuseMistake(
        granted.type === 'user' && granted.id === principal.actorId && principal.actorKind === 'service',
        `access.grant gives its caller a role on a ${type}, and it is a service, which has none: declare actorKinds: ['user'].`
      );
      if (!(await write('grant', { subject: granted, resource, role, roles }, resource))) {
        throw notInOrganization(granted);
      }
    },
    async revoke(type: string, id: string, holder: AccessHolder): Promise<void> {
      const resource = { type, id };
      await write('revoke', { subject: subjectOf(holder), resource, roles: rolesOf(type) }, resource);
    },
  };
  return verbs satisfies Record<keyof AccessVerbs, unknown> as AccessCheck;
};

/** Whether the caller has the access a rule states, on the resource its admitted input names. */
export const hasAccess = async (access: AccessCheck, rule: AccessRule, input: unknown): Promise<boolean> => {
  const id = (input as Readonly<Record<string, unknown>>)[rule.id];
  if (typeof id !== 'string') {
    throw new ProjectError(`The input field ${rule.id} holds no resource id.`);
  }
  if (!id) {
    // No resource has an empty id, so nobody has access to it.
    return false;
  }
  return await access.check(rule.action, rule.resource, id);
};
