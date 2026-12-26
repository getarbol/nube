// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, one, oneOf, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Dosage, Identifier, Period, Quantity, Reference } from './datatypes';

/** First fill details. */
export type MedicationRequestDispenseRequestInitialFill = R4.MedicationRequestDispenseRequestInitialFill;
export const MedicationRequestDispenseRequestInitialFill: FhirSchema<MedicationRequestDispenseRequestInitialFill> = backbone("MedicationRequestDispenseRequestInitialFill", "First fill details.", () => ({
  quantity: one(Quantity, "First fill quantity."),
  duration: one(Quantity, "First fill duration."),
}));

/** Medication supply authorization. */
export type MedicationRequestDispenseRequest = R4.MedicationRequestDispenseRequest;
export const MedicationRequestDispenseRequest: FhirSchema<MedicationRequestDispenseRequest> = backbone("MedicationRequestDispenseRequest", "Medication supply authorization.", () => ({
  initialFill: one(MedicationRequestDispenseRequestInitialFill, "First fill details."),
  dispenseInterval: one(Quantity, "Minimum period of time between dispenses."),
  validityPeriod: one(Period, "Time period supply is authorized for."),
  numberOfRepeatsAllowed: one(unsignedInt, "Number of refills authorized."),
  quantity: one(Quantity, "Amount of medication to supply per dispense."),
  expectedSupplyDuration: one(Quantity, "Number of days supply per dispense."),
  performer: one(Reference, "Intended dispenser. Refers to: Organization."),
}));

/** Any restrictions on medication substitution. */
export type MedicationRequestSubstitution = R4.MedicationRequestSubstitution;
export const MedicationRequestSubstitution: FhirSchema<MedicationRequestSubstitution> = backbone("MedicationRequestSubstitution", "Any restrictions on medication substitution.", () => ({
  allowedBoolean: one(boolean, "Whether substitution is allowed or not."),
  allowedCodeableConcept: one(CodeableConcept, "Whether substitution is allowed or not."),
  reason: one(CodeableConcept, "Why should (not) substitution be made."),
}), { requiredChoices: { "allowed[x]": ["allowedBoolean", "allowedCodeableConcept"] } });

/** An order or request for both supply of the medication and the instructions for administration of the medication to a patient. */
export type MedicationRequest = R4.MedicationRequest;
export const MedicationRequest: FhirSchema<MedicationRequest> = domainResource("MedicationRequest", "An order or request for both supply of the medication and the instructions for administration of the medication to a patient.", () => ({
  identifier: many(Identifier, "External ids for this request."),
  status: one(oneOf("active", "on-hold", "cancelled", "completed", "entered-in-error", "stopped", "draft", "unknown"), "A code specifying the current state of the order."),
  statusReason: one(CodeableConcept, "Reason for current status."),
  intent: one(oneOf("proposal", "plan", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"), "Whether the request is a proposal, plan, or an original order."),
  category: many(CodeableConcept, "Type of medication usage."),
  priority: one(oneOf("routine", "urgent", "asap", "stat"), "Indicates how quickly the Medication Request should be addressed with respect to other requests."),
  doNotPerform: one(boolean, "True if request is prohibiting action."),
  reportedBoolean: one(boolean, "Reported rather than primary record. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization."),
  reportedReference: one(Reference, "Reported rather than primary record. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization."),
  medicationCodeableConcept: one(CodeableConcept, "Medication to be taken. Refers to: Medication."),
  medicationReference: one(Reference, "Medication to be taken. Refers to: Medication."),
  subject: one(Reference, "Who or group medication request is for. Refers to: Patient, Group."),
  encounter: one(Reference, "Encounter created as part of encounter/admission/stay. Refers to: Encounter."),
  supportingInformation: many(Reference, "Information to support ordering of the medication."),
  authoredOn: one(dateTime, "When request was initially authored."),
  requester: one(Reference, "Who/What requested the Request. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device."),
  performer: one(Reference, "Intended performer of administration. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson, CareTeam."),
  performerType: one(CodeableConcept, "Desired kind of performer of the medication administration."),
  recorder: one(Reference, "Person who entered the request. Refers to: Practitioner, PractitionerRole."),
  reasonCode: many(CodeableConcept, "Reason or indication for ordering or not ordering the medication."),
  reasonReference: many(Reference, "Condition or observation that supports why the prescription is being written. Refers to: Condition, Observation."),
  instantiatesCanonical: many(canonical, "Instantiates FHIR protocol or definition."),
  instantiatesUri: many(uri, "Instantiates external protocol or definition."),
  basedOn: many(Reference, "What request fulfills. Refers to: CarePlan, MedicationRequest, ServiceRequest, ImmunizationRecommendation."),
  groupIdentifier: one(Identifier, "Composite request this is part of."),
  courseOfTherapyType: one(CodeableConcept, "Overall pattern of medication administration."),
  insurance: many(Reference, "Associated insurance coverage. Refers to: Coverage, ClaimResponse."),
  note: many(Annotation, "Information about the prescription."),
  dosageInstruction: many(Dosage, "How the medication should be taken."),
  dispenseRequest: one(MedicationRequestDispenseRequest, "Medication supply authorization."),
  substitution: one(MedicationRequestSubstitution, "Any restrictions on medication substitution."),
  priorPrescription: one(Reference, "An order/prescription that is being replaced. Refers to: MedicationRequest."),
  detectedIssue: many(Reference, "Clinical Issue with action. Refers to: DetectedIssue."),
  eventHistory: many(Reference, "A list of events of interest in the lifecycle. Refers to: Provenance."),
}), { required: ["status", "intent", "subject"], choices: { "reported[x]": ["reportedBoolean", "reportedReference"] }, requiredChoices: { "medication[x]": ["medicationCodeableConcept", "medicationReference"] } });

