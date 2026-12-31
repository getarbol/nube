/** How one resource names another. */
import type { Reference } from './r4/index';
import type { ResourceType } from './resource';

/**
 * A resource as a FHIR `Reference`: `referenceTo('Patient', id)` is `{ reference: 'Patient/…', type:
 * 'Patient' }`.
 */
export const referenceTo = (
  /** Which resource it is. */
  type: ResourceType,
  /** Its `id`. */
  id: string,
  /** What people know it by. */
  display?: string,
): Reference => ({ reference: `${type}/${id}`, type, ...(display ? { display } : {}) });
