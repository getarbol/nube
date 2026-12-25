/**
 * Access to one resource as execution and a handler ask it: before a route's handler runs, over HTTP and MCP alike, and
 * inside it for a resource its contract does not name. A denial is `FORBIDDEN`; no answer is never a grant.
 */
import { ProjectError, refuseMistake } from '../internal/checks';
import type { AccessConfig, AccessRule, ResourceAction, ResourceName } from './access';
import type { AccessEntity, AccessProvider, AccessRequest, AccessSearch } from './access-provider';
import { answerTo } from './ask';
import type { AskingCaller } from './ask';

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
