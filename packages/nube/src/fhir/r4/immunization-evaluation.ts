// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** Describes a comparison of an immunization event against published recommendations to determine if the administration is "valid" in relation to those recommendations. */
export type ImmunizationEvaluation = R4.ImmunizationEvaluation;
export const ImmunizationEvaluation: FhirSchema<ImmunizationEvaluation> = domainResource("ImmunizationEvaluation", "Describes a comparison of an immunization event against published recommendations to determine if the administration is \"valid\" in relation to those recommendations.", () => ({
  identifier: many(Identifier, "Business identifier."),
  status: one(oneOf("completed", "entered-in-error"), "Indicates the current status of the evaluation of the vaccination administration event."),
  patient: one(Reference, "Who this evaluation is for. Refers to: Patient."),
  date: one(dateTime, "Date evaluation was performed."),
  authority: one(Reference, "Who is responsible for publishing the recommendations. Refers to: Organization."),
  targetDisease: one(CodeableConcept, "Evaluation target disease."),
  immunizationEvent: one(Reference, "Immunization being evaluated. Refers to: Immunization."),
  doseStatus: one(CodeableConcept, "Status of the dose relative to published recommendations."),
  doseStatusReason: many(CodeableConcept, "Reason for the dose status."),
  description: one(string, "Evaluation notes."),
  series: one(string, "Name of vaccine series."),
  doseNumberPositiveInt: one(positiveInt, "Dose number within series."),
  doseNumberString: one(string, "Dose number within series."),
  seriesDosesPositiveInt: one(positiveInt, "Recommended number of doses for immunity."),
  seriesDosesString: one(string, "Recommended number of doses for immunity."),
}), { required: ["status", "patient", "targetDisease", "immunizationEvent", "doseStatus"], choices: { "doseNumber[x]": ["doseNumberPositiveInt", "doseNumberString"], "seriesDoses[x]": ["seriesDosesPositiveInt", "seriesDosesString"] } });

