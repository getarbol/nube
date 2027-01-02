// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { dateTime, listedCode, many, one } from '../fields';
import { domainResource } from '../resource';
import { Identifier, Reference } from './datatypes';

/** This resource provides the insurance enrollment details to the insurer regarding a specified coverage. */
export type EnrollmentRequest = R4.EnrollmentRequest;
export const EnrollmentRequest: FhirSchema<EnrollmentRequest> = domainResource("EnrollmentRequest", "This resource provides the insurance enrollment details to the insurer regarding a specified coverage.", () => ({
  identifier: many(Identifier, "Business Identifier."),
  status: one(listedCode("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  created: one(dateTime, "Creation date."),
  insurer: one(Reference, "Target. Refers to: Organization."),
  provider: one(Reference, "Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization."),
  candidate: one(Reference, "The subject to be enrolled. Refers to: Patient."),
  coverage: one(Reference, "Insurance information. Refers to: Coverage."),
}));

