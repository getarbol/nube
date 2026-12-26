// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { many, one } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Population, Reference } from './datatypes';

/** Describe the undesirable effects of the medicinal product. */
export type MedicinalProductUndesirableEffect = R4.MedicinalProductUndesirableEffect;
export const MedicinalProductUndesirableEffect: FhirSchema<MedicinalProductUndesirableEffect> = domainResource("MedicinalProductUndesirableEffect", "Describe the undesirable effects of the medicinal product.", () => ({
  subject: many(Reference, "The medication for which this is an indication. Refers to: MedicinalProduct, Medication."),
  symptomConditionEffect: one(CodeableConcept, "The symptom, condition or undesirable effect."),
  classification: one(CodeableConcept, "Classification of the effect."),
  frequencyOfOccurrence: one(CodeableConcept, "The frequency of occurrence of the effect."),
  population: many(Population, "The population group to which this applies."),
}));

