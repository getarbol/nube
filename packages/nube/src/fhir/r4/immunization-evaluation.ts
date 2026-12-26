// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** Describes a comparison of an immunization event against published recommendations to determine if the administration is "valid" in relation to those recommendations. */
export interface ImmunizationEvaluation extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ImmunizationEvaluation';
  /** Business identifier. */
  identifier?: Identifier[];
  /** Indicates the current status of the evaluation of the vaccination administration event. */
  status: 'completed' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Who this evaluation is for. Refers to: Patient. */
  patient: Reference;
  /** Date evaluation was performed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Who is responsible for publishing the recommendations. Refers to: Organization. */
  authority?: Reference;
  /** Evaluation target disease. */
  targetDisease: CodeableConcept;
  /** Immunization being evaluated. Refers to: Immunization. */
  immunizationEvent: Reference;
  /** Status of the dose relative to published recommendations. */
  doseStatus: CodeableConcept;
  /** Reason for the dose status. */
  doseStatusReason?: CodeableConcept[];
  /** Evaluation notes. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Name of vaccine series. */
  series?: string;
  /** The id and the extensions of series. */
  _series?: Element;
  /** Dose number within series. */
  doseNumberPositiveInt?: number;
  /** The id and the extensions of doseNumberPositiveInt. */
  _doseNumberPositiveInt?: Element;
  /** Dose number within series. */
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
}
/** Describes a comparison of an immunization event against published recommendations to determine if the administration is "valid" in relation to those recommendations. */
export const ImmunizationEvaluation: FhirSchema<ImmunizationEvaluation> = domainResource(
  'ImmunizationEvaluation',
  'Describes a comparison of an immunization event against published recommendations to determine if the administration is "valid" in relation to those recommendations.',
  () => ({
    identifier: many(Identifier, 'Business identifier.'),
    status: one(
      oneOf('completed', 'entered-in-error'),
      'Indicates the current status of the evaluation of the vaccination administration event.'
    ),
    patient: one(Reference, 'Who this evaluation is for. Refers to: Patient.'),
    date: one(dateTime, 'Date evaluation was performed.'),
    authority: one(
      Reference,
      'Who is responsible for publishing the recommendations. Refers to: Organization.'
    ),
    targetDisease: one(CodeableConcept, 'Evaluation target disease.'),
    immunizationEvent: one(Reference, 'Immunization being evaluated. Refers to: Immunization.'),
    doseStatus: one(CodeableConcept, 'Status of the dose relative to published recommendations.'),
    doseStatusReason: many(CodeableConcept, 'Reason for the dose status.'),
    description: one(string, 'Evaluation notes.'),
    series: one(string, 'Name of vaccine series.'),
    doseNumberPositiveInt: one(positiveInt, 'Dose number within series.'),
    doseNumberString: one(string, 'Dose number within series.'),
    seriesDosesPositiveInt: one(positiveInt, 'Recommended number of doses for immunity.'),
    seriesDosesString: one(string, 'Recommended number of doses for immunity.'),
  }),
  {
    required: ['status', 'patient', 'targetDisease', 'immunizationEvent', 'doseStatus'],
    choices: {
      'doseNumber[x]': ['doseNumberPositiveInt', 'doseNumberString'],
      'seriesDoses[x]': ['seriesDosesPositiveInt', 'seriesDosesString'],
    },
  }
);
