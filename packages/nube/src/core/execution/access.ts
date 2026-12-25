/**
 * Access to one resource, such as editing a project: what a token's scopes cannot say. The question and its
 * parts are those of the OpenID AuthZEN Authorization API 1.0 (a subject, an action and a resource answer a
 * decision), so any policy service can answer it. A project names its resources and who decides once, in
 * `access.ts` with `defineAccess`; a route states the access it needs in its contract, and execution asks
 * before the handler runs, over HTTP and MCP alike. A denial is `FORBIDDEN`; no answer is never a grant.
 */
import type { RegisteredEnv } from '../application/handler';
import type { Principal } from '../identity/admission';
import type { Claims } from '../identity/principal';
import { ProjectError, refuse, refuseMistake, refuseUnknownFields } from '../internal/checks';
import { answerTo } from './ask';
import type { AskingCaller } from './ask';

/** The resource types a project names, each with the actions it takes: `{ project: ['read', 'edit'] }`. */
export type AccessResources = Readonly<Record<string, readonly string[]>>;
/** The resources `access.ts` names, or any when the project has none registered. */
type ProjectResources = NubeRegister extends { access: { resources: infer R extends AccessResources } }
  ? R
  : AccessResources;
/** The type of a resource the project names. */
export type ResourceName = keyof ProjectResources & string;
/** An action of one of the project's resources. */
export type ResourceAction<T extends ResourceName> = ProjectResources[T][number];

/** The access a route needs: an action on the resource one of its input fields identifies. */
export type AccessRule = {
  [T in ResourceName]: {
    /** What the caller would do: one of the actions `access.ts` lists for the resource. */
    readonly action: ResourceAction<T>;
    /** The type of the resource, as `access.ts` names it. */
    readonly resource: T;
    /** The input field that holds the resource's id, such as `projectId`. */
    readonly id: string;
  };
}[ResourceName];

/** A subject or a resource, as AuthZEN names both. */
export interface AccessEntity {
  readonly type: string;
  /** Its id, unique within its type: the caller's actor id, or the project's own id of the resource. */
  readonly id: string;
  readonly properties?: Readonly<Record<string, unknown>>;
}
/** One question: may this subject do this to this resource? */
export interface AccessRequest {
  /** The verified caller, `user` or `service`, with its `organization_id` among the properties. */
  readonly subject: AccessEntity;
  readonly action: { readonly name: string };
  readonly resource: AccessEntity;
}
/** Which resources of a type may this subject do this to? */
export interface AccessSearch {
  readonly subject: AccessEntity;
  readonly action: { readonly name: string };
  readonly resource: {
    readonly type: string;
    /** The resource the ones searched are in, such as their workspace. */
    readonly parent?: Pick<AccessEntity, 'type' | 'id'>;
  };
}
/** What a provider may read of the request besides the question. */
export interface AccessContext<E = RegisteredEnv> {
  readonly env: E;
  readonly principal: Principal;
  /** The claims of the caller's token, as its issuer signed them; empty when admission kept none. */
  readonly claims: Claims;
  /** Aborts at the deadline: pass it to `fetch`. */
  readonly signal: AbortSignal;
}
/**
 * Who decides: a policy service, through `/access/authzen` or `/workos`, or the project's own code. A
 * throw means it could not decide, which fails the call with `UPSTREAM_UNAVAILABLE` and is never a denial.
 */
export interface AccessProvider<E = RegisteredEnv> {
  evaluate: (request: AccessRequest, context: AccessContext<E>) => boolean | Promise<boolean>;
  /** The ids a subject may act on, all of them: one that cannot answer them all throws. */
  search?: (
    request: AccessSearch,
    context: AccessContext<E>
  ) => readonly string[] | Promise<readonly string[]>;
}
/** What `access.ts` states. */
export interface AccessConfig<R extends AccessResources = AccessResources, E = RegisteredEnv> {
  resources: R;
  provider: AccessProvider<E>;
}

/** A resource type or an action: a letter or digit, then up to 63 letters, digits, `_`, `.`, `:` or `-`. */
const NAME = /^[A-Za-z0-9][\w.:-]{0,63}$/;

/**
 * Declares, as `access.ts`'s default export, the resources whose access is decided one by one, the actions each
 * takes, and who decides.
 *
 * ```ts
 * export default defineAccess({
 *   resources: { project: ['read', 'edit'] },
 *   provider: workosAccess({ apiKey: (env) => env.WORKOS_API_KEY }),
 * });
 * ```
 */
export const defineAccess = <const R extends AccessResources, E = RegisteredEnv>(
  access: AccessConfig<R, E>
): AccessConfig<R, E> => {
  refuse(typeof access !== 'object' || access === null, 'defineAccess takes { resources, provider }.');
  refuseUnknownFields('access.ts', access, ['resources', 'provider']);
  const resources = Object.entries(access.resources ?? {});
  refuse(!resources.length, "access.ts: name at least one resource, such as { project: ['read', 'edit'] }.");
  for (const [type, actions] of resources) {
    refuse(
      !NAME.test(type) ||
        !Array.isArray(actions) ||
        !actions.length ||
        !actions.every((action) => typeof action === 'string' && NAME.test(action)) ||
        new Set(actions).size !== actions.length,
      `access.ts: ${type} lists each of its actions once, such as project: ['read', 'edit'].`
    );
  }
  refuse(
    typeof access.provider?.evaluate !== 'function',
    'access.ts: provider says who decides: workosAccess, authzenAccess or an object with evaluate.'
  );
  return Object.freeze(access);
};

/** What a handler asks about resources its contract does not name. */
export interface AccessCheck {
  /** Whether the caller may do `action` to one resource: `await access.check('read', 'note', noteId)`. */
  check: <T extends ResourceName>(action: ResourceAction<T>, resource: T, id: string) => Promise<boolean>;
  /**
   * The ids of the resources the caller may do `action` to, for a query to filter by: one question for a whole
   * list, never one per row. `parent` is the resource they are in, which some providers require.
   */
  list: <T extends ResourceName>(
    action: ResourceAction<T>,
    resource: T,
    parent?: { type: ResourceName; id: string }
  ) => Promise<readonly string[]>;
}

/** Whether a provider's answer to a search is a list of ids. */
const areIds = (answer: unknown): answer is readonly string[] =>
  Array.isArray(answer) && answer.every((id) => typeof id === 'string');
/** Whether a provider's answer to a question is a decision, and nothing that only looks like one. */
const isDecision = (answer: unknown): answer is boolean => typeof answer === 'boolean';

/**
 * The access of one request's caller, as `access` (what `defineAccess` returned) decides it. Each question is
 * asked once per request, whoever repeats it.
 */
export const accessOf = <E>(access: AccessConfig | undefined, caller: AskingCaller<E>): AccessCheck => {
  const { principal } = caller;
  const subject: AccessEntity = {
    type: principal.actorKind,
    id: principal.actorId,
    properties: { organization_id: principal.organizationId },
  };
  const decided = new Map<string, Promise<boolean>>();
  /** The provider, once the question names a resource and an action `access.ts` declares. */
  const providerOf = (action: string, resource: string): AccessProvider<never> => {
    if (!access) {
      throw new ProjectError(
        'access asks who may touch a resource: declare it in access.ts with defineAccess.'
      );
    }
    refuseMistake(
      !Object.hasOwn(access.resources, resource) || !access.resources[resource]?.includes(action),
      `access.ts declares no action ${action} of ${resource}.`
    );
    return access.provider as AccessProvider<never>;
  };
  const evaluate = (action: string, resource: string, id: string): Promise<boolean> => {
    const provider = providerOf(action, resource);
    const request: AccessRequest = { subject, action: { name: action }, resource: { type: resource, id } };
    const decision = answerTo({
      span: `access ${action} ${resource}`,
      event: 'nube.access.check_failed',
      fields: { requestId: principal.requestId, action, resource },
      ask: (signal) => provider.evaluate(request, { ...caller, signal } as never),
      isAnswer: isDecision,
    });
    return decision;
  };
  return {
    async check(action, resource, id) {
      const key = JSON.stringify([action, resource, id]);
      const pending = decided.get(key) ?? evaluate(action, resource, id);
      decided.set(key, pending);
      return await pending;
    },
    async list(action, resource, parent) {
      const { search } = providerOf(action, resource);
      if (!search) {
        throw new ProjectError('The provider of access.ts has no search, which access.list asks.');
      }
      const request: AccessSearch = {
        subject,
        action: { name: action },
        resource: { type: resource, ...(parent ? { parent } : {}) },
      };
      const ids = await answerTo({
        span: `access list ${action} ${resource}`,
        event: 'nube.access.list_failed',
        fields: { requestId: principal.requestId, action, resource },
        ask: (signal) => search(request, { ...caller, signal } as never),
        isAnswer: areIds,
      });
      return ids;
    },
  };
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
