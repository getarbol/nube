// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Dates governing proposed immunization. */
export interface ImmunizationRecommendationRecommendationDateCriterion extends BackboneElement {
  /** Type of date. */
  code: CodeableConcept;
  /** Recommended date. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Dates governing proposed immunization. */
export const ImmunizationRecommendationRecommendationDateCriterion: FhirSchema<ImmunizationRecommendationRecommendationDateCriterion> =
  backbone(
    'ImmunizationRecommendationRecommendationDateCriterion',
    'Dates governing proposed immunization.',
    () => ({
      code: one(CodeableConcept, 'Type of date.'),
      value: one(dateTime, 'Recommended date.'),
    }),
    { required: ['code', 'value'] }
  );

/** Vaccine administration recommendations. */
export interface ImmunizationRecommendationRecommendation extends BackboneElement {
  /** Vaccine or vaccine group recommendation applies to. */
  vaccineCode?: CodeableConcept[];
  /** Disease to be immunized against. */
  targetDisease?: CodeableConcept;
  /** Vaccine which is contraindicated to fulfill the recommendation. */
  contraindicatedVaccineCode?: CodeableConcept[];
  /** Vaccine recommendation status. */
  forecastStatus: CodeableConcept;
  /** Vaccine administration status reason. */
  forecastReason?: CodeableConcept[];
  /** Dates governing proposed immunization. */
  dateCriterion?: ImmunizationRecommendationRecommendationDateCriterion[];
  /** Protocol details. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Name of vaccination series. */
  series?: string;
  /** The id and the extensions of series. */
  _series?: Element;
  /** Recommended dose number within series. */
  doseNumberPositiveInt?: number;
  /** The id and the extensions of doseNumberPositiveInt. */
  _doseNumberPositiveInt?: Element;
  /** Recommended dose number within series. */
  doseNumberString?: string;
  /** The id and the extensions of doseNumberString. */
  _doseNumberString?: Element;
  /** Recommended number of doses for immunity. */
  seriesDosesPositiveInt?: number;
  /** The id and the extensions of seriesDosesPositiveInt. */
  _seriesDosesPositiveInt?: Element;
  /** Recommended number of doses for immunity. */
  seriesDosesString?: string;
  /** The id and the extensions of seriesDosesString. */
  _seriesDosesString?: Element;
  /** Past immunizations supporting recommendation. Refers to: Immunization, ImmunizationEvaluation. */
  supportingImmunization?: Reference[];
  /** Patient observations supporting recommendation. */
  supportingPatientInformation?: Reference[];
}
/** Vaccine administration recommendations. */
export const ImmunizationRecommendationRecommendation: FhirSchema<ImmunizationRecommendationRecommendation> =
  backbone(
    'ImmunizationRecommendationRecommendation',
    'Vaccine administration recommendations.',
    () => ({
      vaccineCode: many(CodeableConcept, 'Vaccine or vaccine group recommendation applies to.'),
      targetDisease: one(CodeableConcept, 'Disease to be immunized against.'),
      contraindicatedVaccineCode: many(
        CodeableConcept,
        'Vaccine which is contraindicated to fulfill the recommendation.'
      ),
      forecastStatus: one(CodeableConcept, 'Vaccine recommendation status.'),
      forecastReason: many(CodeableConcept, 'Vaccine administration status reason.'),
      dateCriterion: many(
        ImmunizationRecommendationRecommendationDateCriterion,
        'Dates governing proposed immunization.'
      ),
      description: one(string, 'Protocol details.'),
      series: one(string, 'Name of vaccination series.'),
      doseNumberPositiveInt: one(positiveInt, 'Recommended dose number within series.'),
      doseNumberString: one(string, 'Recommended dose number within series.'),
      seriesDosesPositiveInt: one(positiveInt, 'Recommended number of doses for immunity.'),
      seriesDosesString: one(string, 'Recommended number of doses for immunity.'),
      supportingImmunization: many(
        Reference,
        'Past immunizations supporting recommendation. Refers to: Immunization, ImmunizationEvaluation.'
      ),
      supportingPatientInformation: many(Reference, 'Patient observations supporting recommendation.'),
    }),
    {
      required: ['forecastStatus'],
      choices: {
        'doseNumber[x]': ['doseNumberPositiveInt', 'doseNumberString'],
        'seriesDoses[x]': ['seriesDosesPositiveInt', 'seriesDosesString'],
      },
    }
  );

/** A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification. */
export interface ImmunizationRecommendation extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ImmunizationRecommendation';
  /** Business identifier. */
  identifier?: Identifier[];
  /** Who this profile is for. Refers to: Patient. */
  patient: Reference;
  /** Date recommendation(s) created. */
  date: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Who is responsible for protocol. Refers to: Organization. */
  authority?: Reference;
  /** Vaccine administration recommendations. */
  recommendation: ImmunizationRecommendationRecommendation[];
}
/** A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification. */
export const ImmunizationRecommendation: FhirSchema<ImmunizationRecommendation> = domainResource(
  'ImmunizationRecommendation',
  "A patient's point-in-time set of recommendations (i.e. forecasting) according to a published schedule with optional supporting justification.",
  () => ({
    identifier: many(Identifier, 'Business identifier.'),
    patient: one(Reference, 'Who this profile is for. Refers to: Patient.'),
    date: one(dateTime, 'Date recommendation(s) created.'),
    authority: one(Reference, 'Who is responsible for protocol. Refers to: Organization.'),
    recommendation: many(ImmunizationRecommendationRecommendation, 'Vaccine administration recommendations.'),
  }),
  { required: ['patient', 'date', 'recommendation'] }
);
