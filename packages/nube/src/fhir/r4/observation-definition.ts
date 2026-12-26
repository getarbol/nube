// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, decimal, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Characteristics of quantitative results. */
export interface ObservationDefinitionQuantitativeDetails extends BackboneElement {
  /** Customary unit for quantitative results. */
  customaryUnit?: CodeableConcept;
  /** SI unit for quantitative results. */
  unit?: CodeableConcept;
  /** SI to Customary unit conversion factor. */
  conversionFactor?: number;
  /** The id and the extensions of conversionFactor. */
  _conversionFactor?: Element;
  /** Decimal precision of observation quantitative results. */
  decimalPrecision?: number;
  /** The id and the extensions of decimalPrecision. */
  _decimalPrecision?: Element;
}
/** Characteristics of quantitative results. */
export const ObservationDefinitionQuantitativeDetails: FhirSchema<ObservationDefinitionQuantitativeDetails> =
  backbone('ObservationDefinitionQuantitativeDetails', 'Characteristics of quantitative results.', () => ({
    customaryUnit: one(CodeableConcept, 'Customary unit for quantitative results.'),
    unit: one(CodeableConcept, 'SI unit for quantitative results.'),
    conversionFactor: one(decimal, 'SI to Customary unit conversion factor.'),
    decimalPrecision: one(integer, 'Decimal precision of observation quantitative results.'),
  }));

/** Qualified range for continuous and ordinal observation results. */
export interface ObservationDefinitionQualifiedInterval extends BackboneElement {
  /** The category of interval of values for continuous or ordinal observations conforming to this ObservationDefinition. */
  category?: 'reference' | 'critical' | 'absolute';
  /** The id and the extensions of category. */
  _category?: Element;
  /** The interval itself, for continuous or ordinal observations. */
  range?: Range;
  /** Range context qualifier. */
  context?: CodeableConcept;
  /** Targetted population of the range. */
  appliesTo?: CodeableConcept[];
  /** Sex of the population the range applies to. */
  gender?: 'male' | 'female' | 'other' | 'unknown';
  /** The id and the extensions of gender. */
  _gender?: Element;
  /** Applicable age range, if relevant. */
  age?: Range;
  /** Applicable gestational age range, if relevant. */
  gestationalAge?: Range;
  /** Condition associated with the reference range. */
  condition?: string;
  /** The id and the extensions of condition. */
  _condition?: Element;
}
/** Qualified range for continuous and ordinal observation results. */
export const ObservationDefinitionQualifiedInterval: FhirSchema<ObservationDefinitionQualifiedInterval> =
  backbone(
    'ObservationDefinitionQualifiedInterval',
    'Qualified range for continuous and ordinal observation results.',
    () => ({
      category: one(
        oneOf('reference', 'critical', 'absolute'),
        'The category of interval of values for continuous or ordinal observations conforming to this ObservationDefinition.'
      ),
      range: one(Range, 'The interval itself, for continuous or ordinal observations.'),
      context: one(CodeableConcept, 'Range context qualifier.'),
      appliesTo: many(CodeableConcept, 'Targetted population of the range.'),
      gender: one(oneOf('male', 'female', 'other', 'unknown'), 'Sex of the population the range applies to.'),
      age: one(Range, 'Applicable age range, if relevant.'),
      gestationalAge: one(Range, 'Applicable gestational age range, if relevant.'),
      condition: one(string, 'Condition associated with the reference range.'),
    })
  );

/** Set of definitional characteristics for a kind of observation or measurement produced or consumed by an orderable health care service. */
export interface ObservationDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ObservationDefinition';
  /** Category of observation. */
  category?: CodeableConcept[];
  /** Type of observation (code / type). */
  code: CodeableConcept;
  /** Business identifier for this ObservationDefinition instance. */
  identifier?: Identifier[];
  /** The data types allowed for the value element of the instance observations conforming to this ObservationDefinition. */
  permittedDataType?: (
    | 'Quantity'
    | 'CodeableConcept'
    | 'string'
    | 'boolean'
    | 'integer'
    | 'Range'
    | 'Ratio'
    | 'SampledData'
    | 'time'
    | 'dateTime'
    | 'Period'
  )[];
  /** The id and the extensions of permittedDataType. */
  _permittedDataType?: (Element | null)[];
  /** Multiple results allowed. */
  multipleResultsAllowed?: boolean;
  /** The id and the extensions of multipleResultsAllowed. */
  _multipleResultsAllowed?: Element;
  /** Method used to produce the observation. */
  method?: CodeableConcept;
  /** Preferred report name. */
  preferredReportName?: string;
  /** The id and the extensions of preferredReportName. */
  _preferredReportName?: Element;
  /** Characteristics of quantitative results. */
  quantitativeDetails?: ObservationDefinitionQuantitativeDetails;
  /** Qualified range for continuous and ordinal observation results. */
  qualifiedInterval?: ObservationDefinitionQualifiedInterval[];
  /** Value set of valid coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet. */
  validCodedValueSet?: Reference;
  /** Value set of normal coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet. */
  normalCodedValueSet?: Reference;
  /** Value set of abnormal coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet. */
  abnormalCodedValueSet?: Reference;
  /** Value set of critical coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet. */
  criticalCodedValueSet?: Reference;
}
/** Set of definitional characteristics for a kind of observation or measurement produced or consumed by an orderable health care service. */
export const ObservationDefinition: FhirSchema<ObservationDefinition> = domainResource(
  'ObservationDefinition',
  'Set of definitional characteristics for a kind of observation or measurement produced or consumed by an orderable health care service.',
  () => ({
    category: many(CodeableConcept, 'Category of observation.'),
    code: one(CodeableConcept, 'Type of observation (code / type).'),
    identifier: many(Identifier, 'Business identifier for this ObservationDefinition instance.'),
    permittedDataType: many(
      oneOf(
        'Quantity',
        'CodeableConcept',
        'string',
        'boolean',
        'integer',
        'Range',
        'Ratio',
        'SampledData',
        'time',
        'dateTime',
        'Period'
      ),
      'The data types allowed for the value element of the instance observations conforming to this ObservationDefinition.'
    ),
    multipleResultsAllowed: one(boolean, 'Multiple results allowed.'),
    method: one(CodeableConcept, 'Method used to produce the observation.'),
    preferredReportName: one(string, 'Preferred report name.'),
    quantitativeDetails: one(
      ObservationDefinitionQuantitativeDetails,
      'Characteristics of quantitative results.'
    ),
    qualifiedInterval: many(
      ObservationDefinitionQualifiedInterval,
      'Qualified range for continuous and ordinal observation results.'
    ),
    validCodedValueSet: one(
      Reference,
      'Value set of valid coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet.'
    ),
    normalCodedValueSet: one(
      Reference,
      'Value set of normal coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet.'
    ),
    abnormalCodedValueSet: one(
      Reference,
      'Value set of abnormal coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet.'
    ),
    criticalCodedValueSet: one(
      Reference,
      'Value set of critical coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet.'
    ),
  }),
  { required: ['code'] }
);
