// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** Dates governing proposed immunization. */
export type ImmunizationRecommendationRecommendationDateCriterion = R4.ImmunizationRecommendationRecommendationDateCriterion;
export const ImmunizationRecommendationRecommendationDateCriterion: FhirSchema<ImmunizationRecommendationRecommendationDateCriterion> = backbone("ImmunizationRecommendationRecommendationDateCriterion", "Dates governing proposed immunization.", () => ({
  code: one(CodeableConcept, "Type of date."),
  value: one(dateTime, "Recommended date."),
}), { required: ["code", "value"] });

/** Vaccine administration recommendations. */
export type ImmunizationRecommendationRecommendation = R4.ImmunizationRecommendationRecommendation;
export const ImmunizationRecommendationRecommendation: FhirSchema<ImmunizationRecommendationRecommendation> = backbone("ImmunizationRecommendationRecommendation", "Vaccine administration recommendations.", () => ({
  vaccineCode: many(CodeableConcept, "Vaccine or vaccine group recommendation applies to."),
  targetDisease: one(CodeableConcept, "Disease to be immunized against."),
  contraindicatedVaccineCode: many(CodeableConcept, "Vaccine which is contraindicated to fulfill the recommendation."),
  forecastStatus: one(CodeableConcept, "Vaccine recommendation status."),
  forecastReason: many(CodeableConcept, "Vaccine administration status reason."),
  dateCriterion: many(ImmunizationRecommendationRecommendationDateCriterion, "Dates governing proposed immunization."),
  description: one(string, "Protocol details."),
  series: one(string, "Name of vaccination series."),
  doseNumberPositiveInt: one(positiveInt, "Recommended dose number within series."),
  doseNumberString: one(string, "Recommended dose number within series."),
  seriesDosesPositiveInt: one(positiveInt, "Recommended number of doses for immunity."),
  seriesDosesString: one(string, "Recommended number of doses for immunity."),
  supportingImmunization: many(Reference, "Past immunizations supporting recommendation. Refers to: Immunization, ImmunizationEvaluation."),
  supportingPatientInformation: many(Reference, "Patient observations supporting recommendation."),
}), { required: ["forecastStatus"], choices: { "doseNumber[x]": ["doseNumberPositiveInt", "doseNumberString"], "seriesDoses[x]": ["seriesDosesPositiveInt", "seriesDosesString"] } });

/** A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification. */
export type ImmunizationRecommendation = R4.ImmunizationRecommendation;
export const ImmunizationRecommendation: FhirSchema<ImmunizationRecommendation> = domainResource("ImmunizationRecommendation", "A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification.", () => ({
  identifier: many(Identifier, "Business identifier."),
  patient: one(Reference, "Who this profile is for. Refers to: Patient."),
  date: one(dateTime, "Date recommendation(s) created."),
  authority: one(Reference, "Who is responsible for protocol. Refers to: Organization."),
  recommendation: many(ImmunizationRecommendationRecommendation, "Vaccine administration recommendations."),
}), { required: ["patient", "date", "recommendation"] });

