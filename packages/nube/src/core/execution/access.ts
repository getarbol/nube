/**
 * Access to one resource, such as editing a project: what a token's scopes cannot say. The question and its
 * parts are those of the OpenID AuthZEN Authorization API 1.0 (a subject, an action and a resource answer a
 * decision), so any policy service can answer it. This module holds what a project states: its resources and who
 * decides, once, in `access.ts` with `defineAccess`, and the access a route needs, in its contract. What whoever
 * decides is asked is in `access-provider.ts`, and what execution and a handler ask in `access-check.ts`.
 */
import type { RegisteredEnv } from '../application/handler';
import { refuse, refuseUnknownFields } from '../internal/checks';
import type { AccessProvider } from './access-provider';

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
