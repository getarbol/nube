// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Range, Reference } from './datatypes';

/** Outcome predicted. */
export type RiskAssessmentPrediction = R4.RiskAssessmentPrediction;
export const RiskAssessmentPrediction: FhirSchema<RiskAssessmentPrediction> = backbone("RiskAssessmentPrediction", "Outcome predicted.", () => ({
  outcome: one(CodeableConcept, "Possible outcome for the subject."),
  probabilityDecimal: one(decimal, "Likelihood of specified outcome."),
  probabilityRange: one(Range, "Likelihood of specified outcome."),
  qualitativeRisk: one(CodeableConcept, "Likelihood of specified outcome as a qualitative value."),
  relativeRisk: one(decimal, "Relative likelihood."),
  whenPeriod: one(Period, "Timeframe or age range."),
  whenRange: one(Range, "Timeframe or age range."),
  rationale: one(string, "Explanation of prediction."),
}), { choices: { "probability[x]": ["probabilityDecimal", "probabilityRange"], "when[x]": ["whenPeriod", "whenRange"] } });

/** An assessment of the likely outcome(s) for a patient or other subject as well as the likelihood of each outcome. */
export type RiskAssessment = R4.RiskAssessment;
export const RiskAssessment: FhirSchema<RiskAssessment> = domainResource("RiskAssessment", "An assessment of the likely outcome(s) for a patient or other subject as well as the likelihood of each outcome.", () => ({
  identifier: many(Identifier, "Unique identifier for the assessment."),
  basedOn: one(Reference, "Request fulfilled by this assessment."),
  parent: one(Reference, "Part of this occurrence."),
  status: one(oneOf("registered", "preliminary", "final", "amended", "corrected", "cancelled", "entered-in-error", "unknown"), "The status of the RiskAssessment, using the same statuses as an Observation."),
  method: one(CodeableConcept, "Evaluation mechanism."),
  code: one(CodeableConcept, "Type of assessment."),
  subject: one(Reference, "Who/what does assessment apply to? Refers to: Patient, Group."),
  encounter: one(Reference, "Where was assessment performed? Refers to: Encounter."),
  occurrenceDateTime: one(dateTime, "When was assessment made?"),
  occurrencePeriod: one(Period, "When was assessment made?"),
  condition: one(Reference, "Condition assessed. Refers to: Condition."),
  performer: one(Reference, "Who did assessment? Refers to: Practitioner, PractitionerRole, Device."),
  reasonCode: many(CodeableConcept, "Why the assessment was necessary?"),
  reasonReference: many(Reference, "Why the assessment was necessary? Refers to: Condition, Observation, DiagnosticReport, DocumentReference."),
  basis: many(Reference, "Information used in assessment."),
  prediction: many(RiskAssessmentPrediction, "Outcome predicted."),
  mitigation: one(string, "How to reduce risk."),
  note: many(Annotation, "Comments on the risk assessment."),
}), { required: ["status", "subject"], choices: { "occurrence[x]": ["occurrenceDateTime", "occurrencePeriod"] } });

