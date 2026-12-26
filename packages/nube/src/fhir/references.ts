/** How one record names another: a resource by its type and id, and an organization by its official code. */
import type { Reference } from './r4/index';
import type { ResourceType } from './resource';

/** A resource as a FHIR `Reference`: `referenceTo('Patient', id)` is `{ reference: 'Patient/…', type: 'Patient' }`. */
export const referenceTo = (
  /** Which resource it is. */
  type: ResourceType,
  /** Its `id`. */
  id: string,
  /** What people know it by. */
  display?: string
): Reference => ({ reference: `${type}/${id}`, type, ...(display ? { display } : {}) });

/** An organization as others know it: its name, and its official code when it is known. */
export interface KnownOrganization {
  /** Its name. */
  name: string;
  /** Its official code, in the registry of its country. */
  code?: string | undefined;
}
/** An organization as a FHIR `Reference`, by its code in a registry and its name. */
export const organizationReference = (registry: string, { name, code }: KnownOrganization): Reference => ({
  type: 'Organization',
  ...(code ? { identifier: { system: registry, value: code } } : {}),
  display: name,
});
