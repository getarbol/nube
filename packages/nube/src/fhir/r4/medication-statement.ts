// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Dosage, Identifier, Period, Reference } from './datatypes';

/** A record of a medication that is being consumed by a patient. */
export type MedicationStatement = R4.MedicationStatement;
export const MedicationStatement: FhirSchema<MedicationStatement> = domainResource("MedicationStatement", "A record of a medication that is being consumed by a patient.", () => ({
  identifier: many(Identifier, "External identifier."),
  basedOn: many(Reference, "Fulfils plan, proposal or order. Refers to: MedicationRequest, CarePlan, ServiceRequest."),
  partOf: many(Reference, "Part of referenced event. Refers to: MedicationAdministration, MedicationDispense, MedicationStatement, Procedure, Observation."),
  status: one(oneOf("active", "completed", "entered-in-error", "intended", "stopped", "on-hold", "unknown", "not-taken"), "A code representing the patient or other source's judgment about the state of the medication used that this statement is about."),
  statusReason: many(CodeableConcept, "Reason for current status."),
  category: one(CodeableConcept, "Type of medication usage."),
  medicationCodeableConcept: one(CodeableConcept, "What medication was taken. Refers to: Medication."),
  medicationReference: one(Reference, "What medication was taken. Refers to: Medication."),
  subject: one(Reference, "Who is/was taking the medication. Refers to: Patient, Group."),
  context: one(Reference, "Encounter / Episode associated with MedicationStatement. Refers to: Encounter, EpisodeOfCare."),
  effectiveDateTime: one(dateTime, "The date/time or interval when the medication is/was/will be taken."),
  effectivePeriod: one(Period, "The date/time or interval when the medication is/was/will be taken."),
  dateAsserted: one(dateTime, "When the statement was asserted?"),
  informationSource: one(Reference, "Person or organization that provided the information about the taking of this medication. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization."),
  derivedFrom: many(Reference, "Additional supporting information."),
  reasonCode: many(CodeableConcept, "Reason for why the medication is being/was taken."),
  reasonReference: many(Reference, "Condition or observation that supports why the medication is being/was taken. Refers to: Condition, Observation, DiagnosticReport."),
  note: many(Annotation, "Further information about the statement."),
  dosage: many(Dosage, "Details of how medication is/was taken or should be taken."),
}), { required: ["status", "subject"], choices: { "effective[x]": ["effectiveDateTime", "effectivePeriod"] }, requiredChoices: { "medication[x]": ["medicationCodeableConcept", "medicationReference"] } });

