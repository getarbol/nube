// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { canonical, choice, dateTime, listedCode, many, one, required, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, DataRequirement, Identifier, Reference } from './datatypes';

/** A guidance response is the formal response to a guidance request, including any output parameters returned by the evaluation, as well as the description of any proposed actions to be taken. */
export type GuidanceResponse = R4.GuidanceResponse;
export const GuidanceResponse: FhirSchema<GuidanceResponse> = domainResource("GuidanceResponse", "A guidance response is the formal response to a guidance request, including any output parameters returned by the evaluation, as well as the description of any proposed actions to be taken.", () => ({
  requestIdentifier: one(Identifier, "The identifier of the request associated with this response, if any."),
  identifier: many(Identifier, "Business identifier."),
  module: required(choice({ uri, canonical, CodeableConcept }, "What guidance was requested.")),
  status: required(one(listedCode("success", "data-requested", "data-required", "in-progress", "failure", "entered-in-error"), "The status of the response.")),
  subject: one(Reference, "Patient the request was performed for. Refers to: Patient, Group."),
  encounter: one(Reference, "Encounter during which the response was returned. Refers to: Encounter."),
  occurrenceDateTime: one(dateTime, "When the guidance response was processed."),
  performer: one(Reference, "Device returning the guidance. Refers to: Device."),
  reasonCode: many(CodeableConcept, "Why guidance is needed."),
  reasonReference: many(Reference, "Why guidance is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference."),
  note: many(Annotation, "Additional notes about the response."),
  evaluationMessage: many(Reference, "Messages resulting from the evaluation of the artifact or artifacts. Refers to: OperationOutcome."),
  outputParameters: one(Reference, "The output parameters of the evaluation, if any. Refers to: Parameters."),
  result: one(Reference, "Proposed actions, if any. Refers to: CarePlan, RequestGroup."),
  dataRequirement: many(DataRequirement, "Additional required data."),
}));

