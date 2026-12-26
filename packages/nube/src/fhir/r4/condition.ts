// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';

/** Stage/grade, usually assessed formally. */
export type ConditionStage = R4.ConditionStage;
export const ConditionStage: FhirSchema<ConditionStage> = backbone("ConditionStage", "Stage/grade, usually assessed formally.", () => ({
  summary: one(CodeableConcept, "Simple summary (disease specific)."),
  assessment: many(Reference, "Formal record of assessment. Refers to: ClinicalImpression, DiagnosticReport, Observation."),
  type: one(CodeableConcept, "Kind of staging."),
}));

/** Supporting evidence. */
export type ConditionEvidence = R4.ConditionEvidence;
export const ConditionEvidence: FhirSchema<ConditionEvidence> = backbone("ConditionEvidence", "Supporting evidence.", () => ({
  code: many(CodeableConcept, "Manifestation/symptom."),
  detail: many(Reference, "Supporting information found elsewhere."),
}));

/** A clinical condition, problem, diagnosis, or other event, situation, issue, or clinical concept that has risen to a level of concern. */
export type Condition = R4.Condition;
export const Condition: FhirSchema<Condition> = domainResource("Condition", "A clinical condition, problem, diagnosis, or other event, situation, issue, or clinical concept that has risen to a level of concern.", () => ({
  identifier: many(Identifier, "External Ids for this condition."),
  clinicalStatus: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/condition-clinical": ["active", "recurrence", "relapse", "inactive", "remission", "resolved"] }), "The clinical status of the condition."),
  verificationStatus: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/condition-ver-status": ["unconfirmed", "provisional", "differential", "confirmed", "refuted", "entered-in-error"] }), "The verification status to support the clinical status of the condition."),
  category: many(CodeableConcept, "A category assigned to the condition."),
  severity: one(CodeableConcept, "Subjective severity of condition."),
  code: one(CodeableConcept, "Identification of the condition, problem or diagnosis."),
  bodySite: many(CodeableConcept, "Anatomical location, if relevant."),
  subject: one(Reference, "Who has the condition? Refers to: Patient, Group."),
  encounter: one(Reference, "Encounter created as part of. Refers to: Encounter."),
  onsetDateTime: one(dateTime, "Estimated or actual date, date-time, or age."),
  onsetAge: one(Quantity, "Estimated or actual date, date-time, or age."),
  onsetPeriod: one(Period, "Estimated or actual date, date-time, or age."),
  onsetRange: one(Range, "Estimated or actual date, date-time, or age."),
  onsetString: one(string, "Estimated or actual date, date-time, or age."),
  abatementDateTime: one(dateTime, "When in resolution/remission."),
  abatementAge: one(Quantity, "When in resolution/remission."),
  abatementPeriod: one(Period, "When in resolution/remission."),
  abatementRange: one(Range, "When in resolution/remission."),
  abatementString: one(string, "When in resolution/remission."),
  recordedDate: one(dateTime, "Date record was first recorded."),
  recorder: one(Reference, "Who recorded the condition. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson."),
  asserter: one(Reference, "Person who asserts this condition. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson."),
  stage: many(ConditionStage, "Stage/grade, usually assessed formally."),
  evidence: many(ConditionEvidence, "Supporting evidence."),
  note: many(Annotation, "Additional information about the Condition."),
}), { required: ["subject"], choices: { "onset[x]": ["onsetDateTime", "onsetAge", "onsetPeriod", "onsetRange", "onsetString"], "abatement[x]": ["abatementDateTime", "abatementAge", "abatementPeriod", "abatementRange", "abatementString"] } });

