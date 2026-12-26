// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Ratio, Reference } from './datatypes';

/** If this describes a specific package/container of the substance. */
export type SubstanceInstance = R4.SubstanceInstance;
export const SubstanceInstance: FhirSchema<SubstanceInstance> = backbone("SubstanceInstance", "If this describes a specific package/container of the substance.", () => ({
  identifier: one(Identifier, "Identifier of the package/container."),
  expiry: one(dateTime, "When no longer valid to use."),
  quantity: one(Quantity, "Amount of substance in the package."),
}));

/** Composition information about the substance. */
export type SubstanceIngredient = R4.SubstanceIngredient;
export const SubstanceIngredient: FhirSchema<SubstanceIngredient> = backbone("SubstanceIngredient", "Composition information about the substance.", () => ({
  quantity: one(Ratio, "Optional amount (concentration)."),
  substanceCodeableConcept: one(CodeableConcept, "A component of the substance. Refers to: Substance."),
  substanceReference: one(Reference, "A component of the substance. Refers to: Substance."),
}), { requiredChoices: { "substance[x]": ["substanceCodeableConcept", "substanceReference"] } });

/** A homogeneous material with a definite composition. */
export type Substance = R4.Substance;
export const Substance: FhirSchema<Substance> = domainResource("Substance", "A homogeneous material with a definite composition.", () => ({
  identifier: many(Identifier, "Unique identifier."),
  status: one(oneOf("active", "inactive", "entered-in-error"), "A code to indicate if the substance is actively used."),
  category: many(CodeableConcept, "What class/type of substance this is."),
  code: one(CodeableConcept, "What substance this is."),
  description: one(string, "Textual description of the substance, comments."),
  instance: many(SubstanceInstance, "If this describes a specific package/container of the substance."),
  ingredient: many(SubstanceIngredient, "Composition information about the substance."),
}), { required: ["code"] });

