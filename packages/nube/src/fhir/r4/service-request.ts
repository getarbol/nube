// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Ratio, Reference, Timing } from './datatypes';

/** A record of a request for service such as diagnostic investigations, treatments, or operations to be performed. */
export type ServiceRequest = R4.ServiceRequest;
export const ServiceRequest: FhirSchema<ServiceRequest> = domainResource("ServiceRequest", "A record of a request for service such as diagnostic investigations, treatments, or operations to be performed.", () => ({
  identifier: many(Identifier, "Identifiers assigned to this order."),
  instantiatesCanonical: many(canonical, "Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition."),
  instantiatesUri: many(uri, "Instantiates external protocol or definition."),
  basedOn: many(Reference, "What request fulfills. Refers to: CarePlan, ServiceRequest, MedicationRequest."),
  replaces: many(Reference, "What request replaces. Refers to: ServiceRequest."),
  requisition: one(Identifier, "Composite Request ID."),
  status: one(oneOf("draft", "active", "on-hold", "revoked", "completed", "entered-in-error", "unknown"), "The status of the order."),
  intent: one(oneOf("proposal", "plan", "directive", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"), "Whether the request is a proposal, plan, an original order or a reflex order."),
  category: many(CodeableConcept, "Classification of service."),
  priority: one(oneOf("routine", "urgent", "asap", "stat"), "Indicates how quickly the ServiceRequest should be addressed with respect to other requests."),
  doNotPerform: one(boolean, "True if service/procedure should not be performed."),
  code: one(CodeableConcept, "What is being requested/ordered."),
  orderDetail: many(CodeableConcept, "Additional order information."),
  quantityQuantity: one(Quantity, "Service amount."),
  quantityRatio: one(Ratio, "Service amount."),
  quantityRange: one(Range, "Service amount."),
  subject: one(Reference, "Individual or Entity the service is ordered for. Refers to: Patient, Group, Location, Device."),
  encounter: one(Reference, "Encounter in which the request was created. Refers to: Encounter."),
  occurrenceDateTime: one(dateTime, "When service should occur."),
  occurrencePeriod: one(Period, "When service should occur."),
  occurrenceTiming: one(Timing, "When service should occur."),
  asNeededBoolean: one(boolean, "Preconditions for service."),
  asNeededCodeableConcept: one(CodeableConcept, "Preconditions for service."),
  authoredOn: one(dateTime, "Date request signed."),
  requester: one(Reference, "Who/what is requesting service. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device."),
  performerType: one(CodeableConcept, "Performer role."),
  performer: many(Reference, "Requested performer. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson."),
  locationCode: many(CodeableConcept, "Requested location."),
  locationReference: many(Reference, "Requested location. Refers to: Location."),
  reasonCode: many(CodeableConcept, "Explanation/Justification for procedure or service."),
  reasonReference: many(Reference, "Explanation/Justification for service or service. Refers to: Condition, Observation, DiagnosticReport, DocumentReference."),
  insurance: many(Reference, "Associated insurance coverage. Refers to: Coverage, ClaimResponse."),
  supportingInfo: many(Reference, "Additional clinical information."),
  specimen: many(Reference, "Procedure Samples. Refers to: Specimen."),
  bodySite: many(CodeableConcept, "Location on Body."),
  note: many(Annotation, "Comments."),
  patientInstruction: one(string, "Patient or consumer-oriented instructions."),
  relevantHistory: many(Reference, "Request provenance. Refers to: Provenance."),
}), { required: ["status", "intent", "subject"], choices: { "quantity[x]": ["quantityQuantity", "quantityRatio", "quantityRange"], "occurrence[x]": ["occurrenceDateTime", "occurrencePeriod", "occurrenceTiming"], "asNeeded[x]": ["asNeededBoolean", "asNeededCodeableConcept"] } });

