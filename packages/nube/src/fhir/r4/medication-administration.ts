// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Ratio, Reference } from './datatypes';

/** Who performed the medication administration and what they did. */
export type MedicationAdministrationPerformer = R4.MedicationAdministrationPerformer;
export const MedicationAdministrationPerformer: FhirSchema<MedicationAdministrationPerformer> = backbone("MedicationAdministrationPerformer", "Who performed the medication administration and what they did.", () => ({
  function: one(CodeableConcept, "Type of performance."),
  actor: one(Reference, "Who performed the medication administration. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson, Device."),
}), { required: ["actor"] });

/** Details of how medication was taken. */
export type MedicationAdministrationDosage = R4.MedicationAdministrationDosage;
export const MedicationAdministrationDosage: FhirSchema<MedicationAdministrationDosage> = backbone("MedicationAdministrationDosage", "Details of how medication was taken.", () => ({
  text: one(string, "Free text dosage instructions e.g. SIG."),
  site: one(CodeableConcept, "Body site administered to."),
  route: one(CodeableConcept, "Path of substance into body."),
  method: one(CodeableConcept, "How drug was administered."),
  dose: one(Quantity, "Amount of medication per dose."),
  rateRatio: one(Ratio, "Dose quantity per unit of time."),
  rateQuantity: one(Quantity, "Dose quantity per unit of time."),
}), { choices: { "rate[x]": ["rateRatio", "rateQuantity"] } });

/** Describes the event of a patient consuming or otherwise being administered a medication. */
export type MedicationAdministration = R4.MedicationAdministration;
export const MedicationAdministration: FhirSchema<MedicationAdministration> = domainResource("MedicationAdministration", "Describes the event of a patient consuming or otherwise being administered a medication.", () => ({
  identifier: many(Identifier, "External identifier."),
  instantiates: many(uri, "Instantiates protocol or definition."),
  partOf: many(Reference, "Part of referenced event. Refers to: MedicationAdministration, Procedure."),
  status: one(oneOf("in-progress", "not-done", "on-hold", "completed", "entered-in-error", "stopped", "unknown"), "Will generally be set to show that the administration has been completed."),
  statusReason: many(CodeableConcept, "Reason administration not performed."),
  category: one(CodeableConcept, "Type of medication usage."),
  medicationCodeableConcept: one(CodeableConcept, "What was administered. Refers to: Medication."),
  medicationReference: one(Reference, "What was administered. Refers to: Medication."),
  subject: one(Reference, "Who received medication. Refers to: Patient, Group."),
  context: one(Reference, "Encounter or Episode of Care administered as part of. Refers to: Encounter, EpisodeOfCare."),
  supportingInformation: many(Reference, "Additional information to support administration."),
  effectiveDateTime: one(dateTime, "Start and end time of administration."),
  effectivePeriod: one(Period, "Start and end time of administration."),
  performer: many(MedicationAdministrationPerformer, "Who performed the medication administration and what they did."),
  reasonCode: many(CodeableConcept, "Reason administration performed."),
  reasonReference: many(Reference, "Condition or observation that supports why the medication was administered. Refers to: Condition, Observation, DiagnosticReport."),
  request: one(Reference, "Request administration performed against. Refers to: MedicationRequest."),
  device: many(Reference, "Device used to administer. Refers to: Device."),
  note: many(Annotation, "Information about the administration."),
  dosage: one(MedicationAdministrationDosage, "Details of how medication was taken."),
  eventHistory: many(Reference, "A list of events of interest in the lifecycle. Refers to: Provenance."),
}), { required: ["status", "subject"], requiredChoices: { "medication[x]": ["medicationCodeableConcept", "medicationReference"], "effective[x]": ["effectiveDateTime", "effectivePeriod"] } });

