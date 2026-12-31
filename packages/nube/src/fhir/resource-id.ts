/** The ids of a service's own FHIR resources. */
import { idKind } from '../core/schemas/ids';
import type { IdKind } from '../core/schemas/ids';
import type { ResourceType } from './resource';

/** `ServiceRequest` as `service-request`. */
type KebabCase<Text extends string> = Text extends `${infer First}${infer Rest}`
  ? `${Lowercase<First>}${Rest extends Uncapitalize<Rest> ? '' : '-'}${KebabCase<Rest>}`
  : Text;

/** The kind of the ids of one type of resource. */
export type ResourceIdKind<Type extends string> = IdKind<
  Uncapitalize<KebabCase<Type>>,
  `${Uncapitalize<KebabCase<Type>>}-${string}`
>;

/**
 * The ids of one type of resource, as `defineId` makes them, with the `-` that FHIR takes in an `id` where it
 * takes no `_`. What a resource says in `id` is what a route takes.
 *
 * @example
 *   export const PatientId = defineResourceId('Patient');
 *   const ana: Patient = { resourceType: 'Patient', id: PatientId.create() }; // 'patient-01jfw8c3zqe5s9t0hbg2mz8x4k'
 *
 * @see [docs/guides/ids.md](https://github.com/getarbol/nube/blob/main/docs/guides/ids.md)
 */
export const defineResourceId = <const Type extends ResourceType>(type: Type): ResourceIdKind<Type> => {
  const prefix = type.replaceAll(/\B[A-Z]/gv, '-$&').toLowerCase() as ResourceIdKind<Type>['prefix'];
  return idKind(prefix, `${prefix}-`);
};
