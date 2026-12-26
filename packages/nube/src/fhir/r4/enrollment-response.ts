// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Identifier, Reference } from './datatypes';

/** This resource provides enrollment and plan details from the processing of an EnrollmentRequest resource. */
export interface EnrollmentResponse extends DomainResource {
  /** Which resource it is. */
  resourceType: 'EnrollmentResponse';
  /** Business Identifier. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status?: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Claim reference. Refers to: EnrollmentRequest. */
  request?: Reference;
  /** Processing status: error, complete. */
  outcome?: 'queued' | 'complete' | 'error' | 'partial';
  /** The id and the extensions of outcome. */
  _outcome?: Element;
  /** Disposition Message. */
  disposition?: string;
  /** The id and the extensions of disposition. */
  _disposition?: Element;
  /** Creation date. */
  created?: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Insurer. Refers to: Organization. */
  organization?: Reference;
  /** Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization. */
  requestProvider?: Reference;
}
/** This resource provides enrollment and plan details from the processing of an EnrollmentRequest resource. */
export const EnrollmentResponse: FhirSchema<EnrollmentResponse> = domainResource(
  'EnrollmentResponse',
  'This resource provides enrollment and plan details from the processing of an EnrollmentRequest resource.',
  () => ({
    identifier: many(Identifier, 'Business Identifier.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    request: one(Reference, 'Claim reference. Refers to: EnrollmentRequest.'),
    outcome: one(oneOf('queued', 'complete', 'error', 'partial'), 'Processing status: error, complete.'),
    disposition: one(string, 'Disposition Message.'),
    created: one(dateTime, 'Creation date.'),
    organization: one(Reference, 'Insurer. Refers to: Organization.'),
    requestProvider: one(
      Reference,
      'Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
  })
);
