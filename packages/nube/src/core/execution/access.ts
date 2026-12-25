/**
 * Access to one resource, such as editing a project: what a token's scopes cannot say. The question and its
 * parts are those of the OpenID AuthZEN Authorization API 1.0 (a subject, an action and a resource answer a
 * decision), so any policy service can answer it. This module holds what a project states: its resources and who
 * decides, once, in `access.ts` with `defineAccess`, and the access a route needs, in its contract. What whoever
 * decides is asked is in `access-provider.ts`, and what execution and a handler ask in `access-check.ts`.
 */
import type { RegisteredEnv } from '../application/handler';
import { isRecord, refuse, refuseUnknownFields } from '../internal/checks';
import type { AccessProvider } from './access-provider';

/** A resource type whose access the project also writes, with `access.register` and `access.grant`. */
export interface AccessResource {
  /** What may be done to one. */
  readonly actions: readonly string[];
  /** The roles a person or a group can be given on one, as the policy service names them. */
  readonly roles?: readonly string[];
  /** The type one is in, or each it may be in: `organization`, directly in it, when omitted. */
  readonly parent?: string | readonly string[];
}
/**
 * The resource types a project names, each with the actions it takes: `{ project: ['read', 'edit'] }`, or the object form
 * for one whose access the project also writes: `{ project: { parent: 'workspace', actions: ['read'], roles: ['viewer'] } }`.
 */
export type AccessResources = Readonly<Record<string, readonly string[] | AccessResource>>;
/** The resources `access.ts` names, or any when the project has none registered. */
type ProjectResources = NubeRegister extends { access: { resources: infer R extends AccessResources } }
  ? R
  : Readonly<Record<string, Required<AccessResource>>>;
/** The provider `access.ts` names, or one that can do everything when the project has none registered. */
export type ProjectProvider = NubeRegister extends { access: { provider: infer P } } ? P : AccessProvider;
/** The names one field of a type's object form holds, or `Missing` for a type without that field. */
type NamesOf<T extends ResourceName, Field extends keyof AccessResource, Missing> =
  ProjectResources[T] extends Readonly<Record<Field, infer Names>>
    ? Names extends readonly (infer Name)[]
      ? Name
      : Names
    : Missing;

/** The type of a resource the project names. */
export type ResourceName = keyof ProjectResources & string;
/** An action of one of the project's resources. */
export type ResourceAction<T extends ResourceName> = T extends ResourceName
  ? ProjectResources[T] extends readonly (infer Action extends string)[]
    ? Action
    : NamesOf<T, 'actions', never> & string
  : never;
/** The type of a resource whose access the project writes: one in the object form. */
export type WrittenResource = {
  [T in ResourceName]: ProjectResources[T] extends readonly string[] ? never : T;
}[ResourceName];
/** A role of one of them, or what the compiler says in its place when `access.ts` declares none. */
export type ResourceRole<T extends ResourceName> = NamesOf<
  T,
  'roles',
  'declare its roles in access.ts first'
>;
/** The roles `access.ts` declares for a type, or none. */
export type DeclaredRole<T extends ResourceName> = NamesOf<T, 'roles', never> & string;
/** The type of what one may be in: `organization` when `access.ts` does not say. */
export type ResourceParent<T extends ResourceName> = NamesOf<T, 'parent', 'organization'>;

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
export interface AccessConfig<
  R extends AccessResources = AccessResources,
  E = RegisteredEnv,
  P extends AccessProvider<E> = AccessProvider<E>,
> {
  /** The types access is decided on one by one, each with its actions: a rule or a question about any other does not compile. */
  resources: R;
  /** Who decides: `workosAccess`, `auth0Access`, `authzenAccess` or an object of your own with `evaluate`. */
  provider: P;
}

/** A resource type, an action or a role: a letter or digit, then up to 63 letters, digits, `_`, `.`, `:` or `-`. */
const NAME = /^[A-Za-z0-9][\w.:-]{0,63}$/;
/** Whether a value lists names, each once. */
const areNames = (names: unknown): names is readonly string[] =>
  Array.isArray(names) &&
  names.length > 0 &&
  names.every((name) => typeof name === 'string' && NAME.test(name)) &&
  new Set(names).size === names.length;

/** What `access.ts` states of a resource type, whichever its form, or undefined for one it does not name. */
export const statedOf = (resources: AccessResources, type: string): AccessResource | undefined => {
  const resource = Object.hasOwn(resources, type) ? resources[type] : undefined;
  return resource && ('actions' in resource ? resource : { actions: resource });
};
/** Whether `access.ts` says that one may be directly in the organization. The short form does not say where one is. */
export const mayBeTop = (resources: AccessResources, type: string): boolean =>
  !Array.isArray(resources[type]) &&
  [statedOf(resources, type)?.parent ?? 'organization'].flat().includes('organization');

/** Refuses a resource type that is misnamed, or whose actions, roles or parent nobody could decide by. */
const checkResource = (type: string, resource: unknown, resources: object): void => {
  const isShort = !isRecord(resource);
  const { actions, roles, parent }: Record<string, unknown> = isShort ? { actions: resource } : resource;
  refuse(
    !NAME.test(type) || !areNames(actions),
    `access.ts: ${type} lists each of its actions once, such as project: ['read', 'edit'].`
  );
  if (isShort) {
    return;
  }
  refuseUnknownFields(`access.ts: ${type}`, resource, ['parent', 'actions', 'roles']);
  refuse(
    type === 'organization',
    "access.ts: organization is the caller's own, which nobody registers. List its actions alone, such as organization: ['invite']."
  );
  refuse(
    roles !== undefined && !areNames(roles),
    `access.ts: ${type} lists each of its roles once, such as roles: ['project-editor', 'project-viewer'].`
  );
  const parents = typeof parent === 'string' ? [parent] : (parent ?? ['organization']);
  refuse(
    !areNames(parents) || !parents.every((name) => name === 'organization' || Object.hasOwn(resources, name)),
    `access.ts: the parent of ${type} is a type that resources names, or 'organization', not ${JSON.stringify(parent)}.`
  );
};

/**
 * Declares, as `access.ts`'s default export, the resources whose access is decided one by one, the actions each
 * takes, and who decides.
 *
 * @example
 * ```ts
 * export default defineAccess({
 *   resources: { project: ['read', 'edit'] },
 *   provider: workosAccess((env) => ({ apiKey: env.WORKOS_API_KEY })),
 * });
 * ```
 * @see [docs/guides/access.md](https://github.com/getarbol/nube/blob/main/docs/guides/access.md)
 */
export const defineAccess = <
  const R extends AccessResources,
  E = RegisteredEnv,
  P extends AccessProvider<E> = AccessProvider<E>,
>(
  access: AccessConfig<R, E, P>
): AccessConfig<R, E, P> => {
  refuse(typeof access !== 'object' || access === null, 'defineAccess takes { resources, provider }.');
  refuseUnknownFields('access.ts', access, ['resources', 'provider']);
  const resources = Object.entries(access.resources ?? {});
  refuse(!resources.length, "access.ts: name at least one resource, such as { project: ['read', 'edit'] }.");
  for (const [type, resource] of resources) {
    checkResource(type, resource, access.resources);
  }
  refuse(
    typeof access.provider?.evaluate !== 'function',
    'access.ts: provider says who decides: workosAccess, auth0Access, authzenAccess or an object with evaluate.'
  );
  return Object.freeze(access);
};
