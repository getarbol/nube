// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { choice, dateTime, many, one, positiveInt, required, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** Dates governing proposed immunization. */
export type ImmunizationRecommendationRecommendationDateCriterion = R4.ImmunizationRecommendationRecommendationDateCriterion;
export const ImmunizationRecommendationRecommendationDateCriterion: FhirSchema<ImmunizationRecommendationRecommendationDateCriterion> = backbone("ImmunizationRecommendationRecommendationDateCriterion", "Dates governing proposed immunization.", () => ({
  code: required(one(CodeableConcept, "Type of date.")),
  value: required(one(dateTime, "Recommended date.")),
}));

/** Vaccine administration recommendations. */
export type ImmunizationRecommendationRecommendation = R4.ImmunizationRecommendationRecommendation;
export const ImmunizationRecommendationRecommendation: FhirSchema<ImmunizationRecommendationRecommendation> = backbone("ImmunizationRecommendationRecommendation", "Vaccine administration recommendations.", () => ({
  vaccineCode: many(CodeableConcept, "Vaccine or vaccine group recommendation applies to."),
  targetDisease: one(CodeableConcept, "Disease to be immunized against."),
  contraindicatedVaccineCode: many(CodeableConcept, "Vaccine which is contraindicated to fulfill the recommendation."),
  forecastStatus: required(one(CodeableConcept, "Vaccine recommendation status.")),
  forecastReason: many(CodeableConcept, "Vaccine administration status reason."),
  dateCriterion: many(ImmunizationRecommendationRecommendationDateCriterion),
  description: one(string, "Protocol details."),
  series: one(string, "Name of vaccination series."),
  doseNumber: choice({ positiveInt, string }, "Recommended dose number within series."),
  seriesDoses: choice({ positiveInt, string }, "Recommended number of doses for immunity."),
  supportingImmunization: many(Reference, "Past immunizations supporting recommendation. Refers to: Immunization, ImmunizationEvaluation."),
  supportingPatientInformation: many(Reference, "Patient observations supporting recommendation."),
}));

/** A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification. */
export type ImmunizationRecommendation = R4.ImmunizationRecommendation;
export const ImmunizationRecommendation: FhirSchema<ImmunizationRecommendation> = domainResource("ImmunizationRecommendation", "A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification.", () => ({
  identifier: many(Identifier, "Business identifier."),
  patient: required(one(Reference, "Who this profile is for. Refers to: Patient.")),
  date: required(one(dateTime, "Date recommendation(s) created.")),
  authority: one(Reference, "Who is responsible for protocol. Refers to: Organization."),
  recommendation: required(many(ImmunizationRecommendationRecommendation)),
}));

