// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { dateTime, listedCode, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Identifier, Reference } from './datatypes';

/** This resource provides enrollment and plan details from the processing of an EnrollmentRequest resource. */
export type EnrollmentResponse = R4.EnrollmentResponse;
export const EnrollmentResponse: FhirSchema<EnrollmentResponse> = domainResource("EnrollmentResponse", "This resource provides enrollment and plan details from the processing of an EnrollmentRequest resource.", () => ({
  identifier: many(Identifier, "Business Identifier."),
  status: one(listedCode("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  request: one(Reference, "Claim reference. Refers to: EnrollmentRequest."),
  outcome: one(listedCode("queued", "complete", "error", "partial"), "Processing status: error, complete."),
  disposition: one(string, "Disposition Message."),
  created: one(dateTime, "Creation date."),
  organization: one(Reference, "Insurer. Refers to: Organization."),
  requestProvider: one(Reference, "Responsible practitioner. Refers to: Practitioner, PractitionerRole, Organization."),
}));

