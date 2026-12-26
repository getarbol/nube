// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Ratio, Reference, Timing } from './datatypes';
import type { BackboneElement } from './extension';

/** Required nutrient modifications. */
export interface NutritionOrderOralDietNutrient extends BackboneElement {
  /** Type of nutrient that is being modified. */
  modifier?: CodeableConcept;
  /** Quantity of the specified nutrient. */
  amount?: Quantity;
}
/** Required nutrient modifications. */
export const NutritionOrderOralDietNutrient: FhirSchema<NutritionOrderOralDietNutrient> = backbone(
  'NutritionOrderOralDietNutrient',
  'Required nutrient modifications.',
  () => ({
    modifier: one(CodeableConcept, 'Type of nutrient that is being modified.'),
    amount: one(Quantity, 'Quantity of the specified nutrient.'),
  })
);

/** Required texture modifications. */
export interface NutritionOrderOralDietTexture extends BackboneElement {
  /** Code to indicate how to alter the texture of the foods, e.g. pureed. */
  modifier?: CodeableConcept;
  /** Concepts that are used to identify an entity that is ingested for nutritional purposes. */
  foodType?: CodeableConcept;
}
/** Required texture modifications. */
export const NutritionOrderOralDietTexture: FhirSchema<NutritionOrderOralDietTexture> = backbone(
  'NutritionOrderOralDietTexture',
  'Required texture modifications.',
  () => ({
    modifier: one(CodeableConcept, 'Code to indicate how to alter the texture of the foods, e.g. pureed.'),
    foodType: one(
      CodeableConcept,
      'Concepts that are used to identify an entity that is ingested for nutritional purposes.'
    ),
  })
);

/** Oral diet components. */
export interface NutritionOrderOralDiet extends BackboneElement {
  /** Type of oral diet or diet restrictions that describe what can be consumed orally. */
  type?: CodeableConcept[];
  /** Scheduled frequency of diet. */
  schedule?: Timing[];
  /** Required nutrient modifications. */
  nutrient?: NutritionOrderOralDietNutrient[];
  /** Required texture modifications. */
  texture?: NutritionOrderOralDietTexture[];
  /** The required consistency of fluids and liquids provided to the patient. */
  fluidConsistencyType?: CodeableConcept[];
  /** Instructions or additional information about the oral diet. */
  instruction?: string;
  /** The id and the extensions of instruction. */
  _instruction?: Element;
}
/** Oral diet components. */
export const NutritionOrderOralDiet: FhirSchema<NutritionOrderOralDiet> = backbone(
  'NutritionOrderOralDiet',
  'Oral diet components.',
  () => ({
    type: many(
      CodeableConcept,
      'Type of oral diet or diet restrictions that describe what can be consumed orally.'
    ),
    schedule: many(Timing, 'Scheduled frequency of diet.'),
    nutrient: many(NutritionOrderOralDietNutrient, 'Required nutrient modifications.'),
    texture: many(NutritionOrderOralDietTexture, 'Required texture modifications.'),
    fluidConsistencyType: many(
      CodeableConcept,
      'The required consistency of fluids and liquids provided to the patient.'
    ),
    instruction: one(string, 'Instructions or additional information about the oral diet.'),
  })
);

/** Supplement components. */
export interface NutritionOrderSupplement extends BackboneElement {
  /** Type of supplement product requested. */
  type?: CodeableConcept;
  /** Product or brand name of the nutritional supplement. */
  productName?: string;
  /** The id and the extensions of productName. */
  _productName?: Element;
  /** Scheduled frequency of supplement. */
  schedule?: Timing[];
  /** Amount of the nutritional supplement. */
  quantity?: Quantity;
  /** Instructions or additional information about the oral supplement. */
  instruction?: string;
  /** The id and the extensions of instruction. */
  _instruction?: Element;
}
/** Supplement components. */
export const NutritionOrderSupplement: FhirSchema<NutritionOrderSupplement> = backbone(
  'NutritionOrderSupplement',
  'Supplement components.',
  () => ({
    type: one(CodeableConcept, 'Type of supplement product requested.'),
    productName: one(string, 'Product or brand name of the nutritional supplement.'),
    schedule: many(Timing, 'Scheduled frequency of supplement.'),
    quantity: one(Quantity, 'Amount of the nutritional supplement.'),
    instruction: one(string, 'Instructions or additional information about the oral supplement.'),
  })
);

/** Formula feeding instruction as structured data. */
export interface NutritionOrderEnteralFormulaAdministration extends BackboneElement {
  /** Scheduled frequency of enteral feeding. */
  schedule?: Timing;
  /** The volume of formula to provide. */
  quantity?: Quantity;
  /** Speed with which the formula is provided per period of time. */
  rateQuantity?: Quantity;
  /** Speed with which the formula is provided per period of time. */
  rateRatio?: Ratio;
}
/** Formula feeding instruction as structured data. */
export const NutritionOrderEnteralFormulaAdministration: FhirSchema<NutritionOrderEnteralFormulaAdministration> =
  backbone(
    'NutritionOrderEnteralFormulaAdministration',
    'Formula feeding instruction as structured data.',
    () => ({
      schedule: one(Timing, 'Scheduled frequency of enteral feeding.'),
      quantity: one(Quantity, 'The volume of formula to provide.'),
      rateQuantity: one(Quantity, 'Speed with which the formula is provided per period of time.'),
      rateRatio: one(Ratio, 'Speed with which the formula is provided per period of time.'),
    }),
    { choices: { 'rate[x]': ['rateQuantity', 'rateRatio'] } }
  );

/** Enteral formula components. */
export interface NutritionOrderEnteralFormula extends BackboneElement {
  /** Type of enteral or infant formula. */
  baseFormulaType?: CodeableConcept;
  /** Product or brand name of the enteral or infant formula. */
  baseFormulaProductName?: string;
  /** The id and the extensions of baseFormulaProductName. */
  _baseFormulaProductName?: Element;
  /** Type of modular component to add to the feeding. */
  additiveType?: CodeableConcept;
  /** Product or brand name of the modular additive. */
  additiveProductName?: string;
  /** The id and the extensions of additiveProductName. */
  _additiveProductName?: Element;
  /** Amount of energy per specified volume that is required. */
  caloricDensity?: Quantity;
  /** How the formula should enter the patient's gastrointestinal tract. */
  routeofAdministration?: CodeableConcept;
  /** Formula feeding instruction as structured data. */
  administration?: NutritionOrderEnteralFormulaAdministration[];
  /** Upper limit on formula volume per unit of time. */
  maxVolumeToDeliver?: Quantity;
  /** Formula feeding instructions expressed as text. */
  administrationInstruction?: string;
  /** The id and the extensions of administrationInstruction. */
  _administrationInstruction?: Element;
}
/** Enteral formula components. */
export const NutritionOrderEnteralFormula: FhirSchema<NutritionOrderEnteralFormula> = backbone(
  'NutritionOrderEnteralFormula',
  'Enteral formula components.',
  () => ({
    baseFormulaType: one(CodeableConcept, 'Type of enteral or infant formula.'),
    baseFormulaProductName: one(string, 'Product or brand name of the enteral or infant formula.'),
    additiveType: one(CodeableConcept, 'Type of modular component to add to the feeding.'),
    additiveProductName: one(string, 'Product or brand name of the modular additive.'),
    caloricDensity: one(Quantity, 'Amount of energy per specified volume that is required.'),
    routeofAdministration: one(
      CodeableConcept,
      "How the formula should enter the patient's gastrointestinal tract."
    ),
    administration: many(
      NutritionOrderEnteralFormulaAdministration,
      'Formula feeding instruction as structured data.'
    ),
    maxVolumeToDeliver: one(Quantity, 'Upper limit on formula volume per unit of time.'),
    administrationInstruction: one(string, 'Formula feeding instructions expressed as text.'),
  })
);

/** A request to supply a diet, formula feeding (enteral) or oral nutritional supplement to a patient/resident. */
export interface NutritionOrder extends DomainResource {
  /** Which resource it is. */
  resourceType: 'NutritionOrder';
  /** Identifiers assigned to this order. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** Instantiates protocol or definition. */
  instantiates?: string[];
  /** The id and the extensions of instantiates. */
  _instantiates?: (Element | null)[];
  /** The workflow status of the nutrition order/request. */
  status: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Indicates the level of authority/intentionality associated with the NutrionOrder and where the request fits into the workflow chain. */
  intent:
    | 'proposal'
    | 'plan'
    | 'directive'
    | 'order'
    | 'original-order'
    | 'reflex-order'
    | 'filler-order'
    | 'instance-order'
    | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** The person who requires the diet, formula or nutritional supplement. Refers to: Patient. */
  patient: Reference;
  /** The encounter associated with this nutrition order. Refers to: Encounter. */
  encounter?: Reference;
  /** Date and time the nutrition order was requested. */
  dateTime: string;
  /** The id and the extensions of dateTime. */
  _dateTime?: Element;
  /** Who ordered the diet, formula or nutritional supplement. Refers to: Practitioner, PractitionerRole. */
  orderer?: Reference;
  /** List of the patient's food and nutrition-related allergies and intolerances. Refers to: AllergyIntolerance. */
  allergyIntolerance?: Reference[];
  /** Order-specific modifier about the type of food that should be given. */
  foodPreferenceModifier?: CodeableConcept[];
  /** Order-specific modifier about the type of food that should not be given. */
  excludeFoodModifier?: CodeableConcept[];
  /** Oral diet components. */
  oralDiet?: NutritionOrderOralDiet;
  /** Supplement components. */
  supplement?: NutritionOrderSupplement[];
  /** Enteral formula components. */
  enteralFormula?: NutritionOrderEnteralFormula;
  /** Comments. */
  note?: Annotation[];
}
/** A request to supply a diet, formula feeding (enteral) or oral nutritional supplement to a patient/resident. */
export const NutritionOrder: FhirSchema<NutritionOrder> = domainResource(
  'NutritionOrder',
  'A request to supply a diet, formula feeding (enteral) or oral nutritional supplement to a patient/resident.',
  () => ({
    identifier: many(Identifier, 'Identifiers assigned to this order.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    instantiates: many(uri, 'Instantiates protocol or definition.'),
    status: one(
      oneOf('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'),
      'The workflow status of the nutrition order/request.'
    ),
    intent: one(
      oneOf(
        'proposal',
        'plan',
        'directive',
        'order',
        'original-order',
        'reflex-order',
        'filler-order',
        'instance-order',
        'option'
      ),
      'Indicates the level of authority/intentionality associated with the NutrionOrder and where the request fits into the workflow chain.'
    ),
    patient: one(
      Reference,
      'The person who requires the diet, formula or nutritional supplement. Refers to: Patient.'
    ),
    encounter: one(Reference, 'The encounter associated with this nutrition order. Refers to: Encounter.'),
    dateTime: one(dateTime, 'Date and time the nutrition order was requested.'),
    orderer: one(
      Reference,
      'Who ordered the diet, formula or nutritional supplement. Refers to: Practitioner, PractitionerRole.'
    ),
    allergyIntolerance: many(
      Reference,
      "List of the patient's food and nutrition-related allergies and intolerances. Refers to: AllergyIntolerance."
    ),
    foodPreferenceModifier: many(
      CodeableConcept,
      'Order-specific modifier about the type of food that should be given.'
    ),
    excludeFoodModifier: many(
      CodeableConcept,
      'Order-specific modifier about the type of food that should not be given.'
    ),
    oralDiet: one(NutritionOrderOralDiet, 'Oral diet components.'),
    supplement: many(NutritionOrderSupplement, 'Supplement components.'),
    enteralFormula: one(NutritionOrderEnteralFormula, 'Enteral formula components.'),
    note: many(Annotation, 'Comments.'),
  }),
  { required: ['status', 'intent', 'patient', 'dateTime'] }
);
