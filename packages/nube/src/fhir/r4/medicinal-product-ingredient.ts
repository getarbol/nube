// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Ratio, Reference } from './datatypes';

/** Strength expressed in terms of a reference substance. */
export type MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength = R4.MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength;
export const MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength: FhirSchema<MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength> = backbone("MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength", "Strength expressed in terms of a reference substance.", () => ({
  substance: one(CodeableConcept, "Relevant reference substance."),
  strength: one(Ratio, "Strength expressed in terms of a reference substance."),
  strengthLowLimit: one(Ratio, "Strength expressed in terms of a reference substance."),
  measurementPoint: one(string, "For when strength is measured at a particular point or distance."),
  country: many(CodeableConcept, "The country or countries for which the strength range applies."),
}), { required: ["strength"] });

/** Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product. */
export type MedicinalProductIngredientSpecifiedSubstanceStrength = R4.MedicinalProductIngredientSpecifiedSubstanceStrength;
export const MedicinalProductIngredientSpecifiedSubstanceStrength: FhirSchema<MedicinalProductIngredientSpecifiedSubstanceStrength> = backbone("MedicinalProductIngredientSpecifiedSubstanceStrength", "Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product.", () => ({
  presentation: one(Ratio, "The quantity of substance in the unit of presentation, or in the volume (or mass) of the single pharmaceutical product or manufactured item."),
  presentationLowLimit: one(Ratio, "A lower limit for the quantity of substance in the unit of presentation."),
  concentration: one(Ratio, "The strength per unitary volume (or mass)."),
  concentrationLowLimit: one(Ratio, "A lower limit for the strength per unitary volume (or mass), for when there is a range."),
  measurementPoint: one(string, "For when strength is measured at a particular point or distance."),
  country: many(CodeableConcept, "The country or countries for which the strength range applies."),
  referenceStrength: many(MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength, "Strength expressed in terms of a reference substance."),
}), { required: ["presentation"] });

/** A specified substance that comprises this ingredient. */
export type MedicinalProductIngredientSpecifiedSubstance = R4.MedicinalProductIngredientSpecifiedSubstance;
export const MedicinalProductIngredientSpecifiedSubstance: FhirSchema<MedicinalProductIngredientSpecifiedSubstance> = backbone("MedicinalProductIngredientSpecifiedSubstance", "A specified substance that comprises this ingredient.", () => ({
  code: one(CodeableConcept, "The specified substance."),
  group: one(CodeableConcept, "The group of specified substance, e.g. group 1 to 4."),
  confidentiality: one(CodeableConcept, "Confidentiality level of the specified substance as the ingredient."),
  strength: many(MedicinalProductIngredientSpecifiedSubstanceStrength, "Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product."),
}), { required: ["code", "group"] });

/** The ingredient substance. */
export type MedicinalProductIngredientSubstance = R4.MedicinalProductIngredientSubstance;
export const MedicinalProductIngredientSubstance: FhirSchema<MedicinalProductIngredientSubstance> = backbone("MedicinalProductIngredientSubstance", "The ingredient substance.", () => ({
  code: one(CodeableConcept, "The ingredient substance."),
  strength: many(MedicinalProductIngredientSpecifiedSubstanceStrength, "Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product."),
}), { required: ["code"] });

/** An ingredient of a manufactured item or pharmaceutical product. */
export type MedicinalProductIngredient = R4.MedicinalProductIngredient;
export const MedicinalProductIngredient: FhirSchema<MedicinalProductIngredient> = domainResource("MedicinalProductIngredient", "An ingredient of a manufactured item or pharmaceutical product.", () => ({
  identifier: one(Identifier, "Identifier for the ingredient."),
  role: one(CodeableConcept, "Ingredient role e.g. Active ingredient, excipient."),
  allergenicIndicator: one(boolean, "If the ingredient is a known or suspected allergen."),
  manufacturer: many(Reference, "Manufacturer of this Ingredient. Refers to: Organization."),
  specifiedSubstance: many(MedicinalProductIngredientSpecifiedSubstance, "A specified substance that comprises this ingredient."),
  substance: one(MedicinalProductIngredientSubstance, "The ingredient substance."),
}), { required: ["role"] });

