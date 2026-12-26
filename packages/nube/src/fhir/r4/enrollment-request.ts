// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Identifier, Reference } from './datatypes';

/** This resource provides the insurance enrollment details to the insurer regarding a specified coverage. */
export interface EnrollmentRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'EnrollmentRequest';
  /** Business Identifier. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status?: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Creation date. */
  created?: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Target. Refers to: Organization. */
  insurer?: Reference;
  /** Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization. */
  provider?: Reference;
  /** The subject to be enrolled. Refers to: Patient. */
  candidate?: Reference;
  /** Insurance information. Refers to: Coverage. */
  coverage?: Reference;
}
/** This resource provides the insurance enrollment details to the insurer regarding a specified coverage. */
export const EnrollmentRequest: FhirSchema<EnrollmentRequest> = domainResource(
  'EnrollmentRequest',
  'This resource provides the insurance enrollment details to the insurer regarding a specified coverage.',
  () => ({
    identifier: many(Identifier, 'Business Identifier.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    created: one(dateTime, 'Creation date.'),
    insurer: one(Reference, 'Target. Refers to: Organization.'),
    provider: one(
      Reference,
      'Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    candidate: one(Reference, 'The subject to be enrolled. Refers to: Patient.'),
    coverage: one(Reference, 'Insurance information. Refers to: Coverage.'),
  })
);
