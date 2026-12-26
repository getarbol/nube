// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, decimal, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Range, Reference } from './datatypes';

/** Characteristics of quantitative results. */
export type ObservationDefinitionQuantitativeDetails = R4.ObservationDefinitionQuantitativeDetails;
export const ObservationDefinitionQuantitativeDetails: FhirSchema<ObservationDefinitionQuantitativeDetails> = backbone("ObservationDefinitionQuantitativeDetails", "Characteristics of quantitative results.", () => ({
  customaryUnit: one(CodeableConcept, "Customary unit for quantitative results."),
  unit: one(CodeableConcept, "SI unit for quantitative results."),
  conversionFactor: one(decimal, "SI to Customary unit conversion factor."),
  decimalPrecision: one(integer, "Decimal precision of observation quantitative results."),
}));

/** Qualified range for continuous and ordinal observation results. */
export type ObservationDefinitionQualifiedInterval = R4.ObservationDefinitionQualifiedInterval;
export const ObservationDefinitionQualifiedInterval: FhirSchema<ObservationDefinitionQualifiedInterval> = backbone("ObservationDefinitionQualifiedInterval", "Qualified range for continuous and ordinal observation results.", () => ({
  category: one(oneOf("reference", "critical", "absolute"), "The category of interval of values for continuous or ordinal observations conforming to this ObservationDefinition."),
  range: one(Range, "The interval itself, for continuous or ordinal observations."),
  context: one(CodeableConcept, "Range context qualifier."),
  appliesTo: many(CodeableConcept, "Targetted population of the range."),
  gender: one(oneOf("male", "female", "other", "unknown"), "Sex of the population the range applies to."),
  age: one(Range, "Applicable age range, if relevant."),
  gestationalAge: one(Range, "Applicable gestational age range, if relevant."),
  condition: one(string, "Condition associated with the reference range."),
}));

/** Set of definitional characteristics for a kind of observation or measurement produced or consumed by an orderable health care service. */
export type ObservationDefinition = R4.ObservationDefinition;
export const ObservationDefinition: FhirSchema<ObservationDefinition> = domainResource("ObservationDefinition", "Set of definitional characteristics for a kind of observation or measurement produced or consumed by an orderable health care service.", () => ({
  category: many(CodeableConcept, "Category of observation."),
  code: one(CodeableConcept, "Type of observation (code / type)."),
  identifier: many(Identifier, "Business identifier for this ObservationDefinition instance."),
  permittedDataType: many(oneOf("Quantity", "CodeableConcept", "string", "boolean", "integer", "Range", "Ratio", "SampledData", "time", "dateTime", "Period"), "The data types allowed for the value element of the instance observations conforming to this ObservationDefinition."),
  multipleResultsAllowed: one(boolean, "Multiple results allowed."),
  method: one(CodeableConcept, "Method used to produce the observation."),
  preferredReportName: one(string, "Preferred report name."),
  quantitativeDetails: one(ObservationDefinitionQuantitativeDetails, "Characteristics of quantitative results."),
  qualifiedInterval: many(ObservationDefinitionQualifiedInterval, "Qualified range for continuous and ordinal observation results."),
  validCodedValueSet: one(Reference, "Value set of valid coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet."),
  normalCodedValueSet: one(Reference, "Value set of normal coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet."),
  abnormalCodedValueSet: one(Reference, "Value set of abnormal coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet."),
  criticalCodedValueSet: one(Reference, "Value set of critical coded values for the observations conforming to this ObservationDefinition. Refers to: ValueSet."),
}), { required: ["code"] });

