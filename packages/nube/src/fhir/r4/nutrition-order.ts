// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Ratio, Reference, Timing } from './datatypes';

/** Required nutrient modifications. */
export type NutritionOrderOralDietNutrient = R4.NutritionOrderOralDietNutrient;
export const NutritionOrderOralDietNutrient: FhirSchema<NutritionOrderOralDietNutrient> = backbone("NutritionOrderOralDietNutrient", "Required nutrient modifications.", () => ({
  modifier: one(CodeableConcept, "Type of nutrient that is being modified."),
  amount: one(Quantity, "Quantity of the specified nutrient."),
}));

/** Required texture modifications. */
export type NutritionOrderOralDietTexture = R4.NutritionOrderOralDietTexture;
export const NutritionOrderOralDietTexture: FhirSchema<NutritionOrderOralDietTexture> = backbone("NutritionOrderOralDietTexture", "Required texture modifications.", () => ({
  modifier: one(CodeableConcept, "Code to indicate how to alter the texture of the foods, e.g. pureed."),
  foodType: one(CodeableConcept, "Concepts that are used to identify an entity that is ingested for nutritional purposes."),
}));

/** Oral diet components. */
export type NutritionOrderOralDiet = R4.NutritionOrderOralDiet;
export const NutritionOrderOralDiet: FhirSchema<NutritionOrderOralDiet> = backbone("NutritionOrderOralDiet", "Oral diet components.", () => ({
  type: many(CodeableConcept, "Type of oral diet or diet restrictions that describe what can be consumed orally."),
  schedule: many(Timing, "Scheduled frequency of diet."),
  nutrient: many(NutritionOrderOralDietNutrient, "Required nutrient modifications."),
  texture: many(NutritionOrderOralDietTexture, "Required texture modifications."),
  fluidConsistencyType: many(CodeableConcept, "The required consistency of fluids and liquids provided to the patient."),
  instruction: one(string, "Instructions or additional information about the oral diet."),
}));

/** Supplement components. */
export type NutritionOrderSupplement = R4.NutritionOrderSupplement;
export const NutritionOrderSupplement: FhirSchema<NutritionOrderSupplement> = backbone("NutritionOrderSupplement", "Supplement components.", () => ({
  type: one(CodeableConcept, "Type of supplement product requested."),
  productName: one(string, "Product or brand name of the nutritional supplement."),
  schedule: many(Timing, "Scheduled frequency of supplement."),
  quantity: one(Quantity, "Amount of the nutritional supplement."),
  instruction: one(string, "Instructions or additional information about the oral supplement."),
}));

/** Formula feeding instruction as structured data. */
export type NutritionOrderEnteralFormulaAdministration = R4.NutritionOrderEnteralFormulaAdministration;
export const NutritionOrderEnteralFormulaAdministration: FhirSchema<NutritionOrderEnteralFormulaAdministration> = backbone("NutritionOrderEnteralFormulaAdministration", "Formula feeding instruction as structured data.", () => ({
  schedule: one(Timing, "Scheduled frequency of enteral feeding."),
  quantity: one(Quantity, "The volume of formula to provide."),
  rateQuantity: one(Quantity, "Speed with which the formula is provided per period of time."),
  rateRatio: one(Ratio, "Speed with which the formula is provided per period of time."),
}), { choices: { "rate[x]": ["rateQuantity", "rateRatio"] } });

/** Enteral formula components. */
export type NutritionOrderEnteralFormula = R4.NutritionOrderEnteralFormula;
export const NutritionOrderEnteralFormula: FhirSchema<NutritionOrderEnteralFormula> = backbone("NutritionOrderEnteralFormula", "Enteral formula components.", () => ({
  baseFormulaType: one(CodeableConcept, "Type of enteral or infant formula."),
  baseFormulaProductName: one(string, "Product or brand name of the enteral or infant formula."),
  additiveType: one(CodeableConcept, "Type of modular component to add to the feeding."),
  additiveProductName: one(string, "Product or brand name of the modular additive."),
  caloricDensity: one(Quantity, "Amount of energy per specified volume that is required."),
  routeofAdministration: one(CodeableConcept, "How the formula should enter the patient's gastrointestinal tract."),
  administration: many(NutritionOrderEnteralFormulaAdministration, "Formula feeding instruction as structured data."),
  maxVolumeToDeliver: one(Quantity, "Upper limit on formula volume per unit of time."),
  administrationInstruction: one(string, "Formula feeding instructions expressed as text."),
}));

/** A request to supply a diet, formula feeding (enteral) or oral nutritional supplement to a patient/resident. */
export type NutritionOrder = R4.NutritionOrder;
export const NutritionOrder: FhirSchema<NutritionOrder> = domainResource("NutritionOrder", "A request to supply a diet, formula feeding (enteral) or oral nutritional supplement to a patient/resident.", () => ({
  identifier: many(Identifier, "Identifiers assigned to this order."),
  instantiatesCanonical: many(canonical, "Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition."),
  instantiatesUri: many(uri, "Instantiates external protocol or definition."),
  instantiates: many(uri, "Instantiates protocol or definition."),
  status: one(oneOf("draft", "active", "on-hold", "revoked", "completed", "entered-in-error", "unknown"), "The workflow status of the nutrition order/request."),
  intent: one(oneOf("proposal", "plan", "directive", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"), "Indicates the level of authority/intentionality associated with the NutrionOrder and where the request fits into the workflow chain."),
  patient: one(Reference, "The person who requires the diet, formula or nutritional supplement. Refers to: Patient."),
  encounter: one(Reference, "The encounter associated with this nutrition order. Refers to: Encounter."),
  dateTime: one(dateTime, "Date and time the nutrition order was requested."),
  orderer: one(Reference, "Who ordered the diet, formula or nutritional supplement. Refers to: Practitioner, PractitionerRole."),
  allergyIntolerance: many(Reference, "List of the patient's food and nutrition-related allergies and intolerances. Refers to: AllergyIntolerance."),
  foodPreferenceModifier: many(CodeableConcept, "Order-specific modifier about the type of food that should be given."),
  excludeFoodModifier: many(CodeableConcept, "Order-specific modifier about the type of food that should not be given."),
  oralDiet: one(NutritionOrderOralDiet, "Oral diet components."),
  supplement: many(NutritionOrderSupplement, "Supplement components."),
  enteralFormula: one(NutritionOrderEnteralFormula, "Enteral formula components."),
  note: many(Annotation, "Comments."),
}), { required: ["status", "intent", "patient", "dateTime"] });

