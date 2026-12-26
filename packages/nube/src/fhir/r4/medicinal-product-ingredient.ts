// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Strength expressed in terms of a reference substance. */
export interface MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength extends BackboneElement {
  /** Relevant reference substance. */
  substance?: CodeableConcept;
  /** Strength expressed in terms of a reference substance. */
  strength: Ratio;
  /** Strength expressed in terms of a reference substance. */
  strengthLowLimit?: Ratio;
  /** For when strength is measured at a particular point or distance. */
  measurementPoint?: string;
  /** The id and the extensions of measurementPoint. */
  _measurementPoint?: Element;
  /** The country or countries for which the strength range applies. */
  country?: CodeableConcept[];
}
/** Strength expressed in terms of a reference substance. */
export const MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength: FhirSchema<MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength> =
  backbone(
    'MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength',
    'Strength expressed in terms of a reference substance.',
    () => ({
      substance: one(CodeableConcept, 'Relevant reference substance.'),
      strength: one(Ratio, 'Strength expressed in terms of a reference substance.'),
      strengthLowLimit: one(Ratio, 'Strength expressed in terms of a reference substance.'),
      measurementPoint: one(string, 'For when strength is measured at a particular point or distance.'),
      country: many(CodeableConcept, 'The country or countries for which the strength range applies.'),
    }),
    { required: ['strength'] }
  );

/** Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product. */
export interface MedicinalProductIngredientSpecifiedSubstanceStrength extends BackboneElement {
  /** The quantity of substance in the unit of presentation, or in the volume (or mass) of the single pharmaceutical product or manufactured item. */
  presentation: Ratio;
  /** A lower limit for the quantity of substance in the unit of presentation. */
  presentationLowLimit?: Ratio;
  /** The strength per unitary volume (or mass). */
  concentration?: Ratio;
  /** A lower limit for the strength per unitary volume (or mass), for when there is a range. */
  concentrationLowLimit?: Ratio;
  /** For when strength is measured at a particular point or distance. */
  measurementPoint?: string;
  /** The id and the extensions of measurementPoint. */
  _measurementPoint?: Element;
  /** The country or countries for which the strength range applies. */
  country?: CodeableConcept[];
  /** Strength expressed in terms of a reference substance. */
  referenceStrength?: MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength[];
}
/** Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product. */
export const MedicinalProductIngredientSpecifiedSubstanceStrength: FhirSchema<MedicinalProductIngredientSpecifiedSubstanceStrength> =
  backbone(
    'MedicinalProductIngredientSpecifiedSubstanceStrength',
    'Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product.',
    () => ({
      presentation: one(
        Ratio,
        'The quantity of substance in the unit of presentation, or in the volume (or mass) of the single pharmaceutical product or manufactured item.'
      ),
      presentationLowLimit: one(
        Ratio,
        'A lower limit for the quantity of substance in the unit of presentation.'
      ),
      concentration: one(Ratio, 'The strength per unitary volume (or mass).'),
      concentrationLowLimit: one(
        Ratio,
        'A lower limit for the strength per unitary volume (or mass), for when there is a range.'
      ),
      measurementPoint: one(string, 'For when strength is measured at a particular point or distance.'),
      country: many(CodeableConcept, 'The country or countries for which the strength range applies.'),
      referenceStrength: many(
        MedicinalProductIngredientSpecifiedSubstanceStrengthReferenceStrength,
        'Strength expressed in terms of a reference substance.'
      ),
    }),
    { required: ['presentation'] }
  );

/** A specified substance that comprises this ingredient. */
export interface MedicinalProductIngredientSpecifiedSubstance extends BackboneElement {
  /** The specified substance. */
  code: CodeableConcept;
  /** The group of specified substance, e.g. group 1 to 4. */
  group: CodeableConcept;
  /** Confidentiality level of the specified substance as the ingredient. */
  confidentiality?: CodeableConcept;
  /** Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product. */
  strength?: MedicinalProductIngredientSpecifiedSubstanceStrength[];
}
/** A specified substance that comprises this ingredient. */
export const MedicinalProductIngredientSpecifiedSubstance: FhirSchema<MedicinalProductIngredientSpecifiedSubstance> =
  backbone(
    'MedicinalProductIngredientSpecifiedSubstance',
    'A specified substance that comprises this ingredient.',
    () => ({
      code: one(CodeableConcept, 'The specified substance.'),
      group: one(CodeableConcept, 'The group of specified substance, e.g. group 1 to 4.'),
      confidentiality: one(
        CodeableConcept,
        'Confidentiality level of the specified substance as the ingredient.'
      ),
      strength: many(
        MedicinalProductIngredientSpecifiedSubstanceStrength,
        'Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product.'
      ),
    }),
    { required: ['code', 'group'] }
  );

/** The ingredient substance. */
export interface MedicinalProductIngredientSubstance extends BackboneElement {
  /** The ingredient substance. */
  code: CodeableConcept;
  /** Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product. */
  strength?: MedicinalProductIngredientSpecifiedSubstanceStrength[];
}
/** The ingredient substance. */
export const MedicinalProductIngredientSubstance: FhirSchema<MedicinalProductIngredientSubstance> = backbone(
  'MedicinalProductIngredientSubstance',
  'The ingredient substance.',
  () => ({
    code: one(CodeableConcept, 'The ingredient substance.'),
    strength: many(
      MedicinalProductIngredientSpecifiedSubstanceStrength,
      'Quantity of the substance or specified substance present in the manufactured item or pharmaceutical product.'
    ),
  }),
  { required: ['code'] }
);

/** An ingredient of a manufactured item or pharmaceutical product. */
export interface MedicinalProductIngredient extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductIngredient';
  /** Identifier for the ingredient. */
  identifier?: Identifier;
  /** Ingredient role e.g. Active ingredient, excipient. */
  role: CodeableConcept;
  /** If the ingredient is a known or suspected allergen. */
  allergenicIndicator?: boolean;
  /** The id and the extensions of allergenicIndicator. */
  _allergenicIndicator?: Element;
  /** Manufacturer of this Ingredient. Refers to: Organization. */
  manufacturer?: Reference[];
  /** A specified substance that comprises this ingredient. */
  specifiedSubstance?: MedicinalProductIngredientSpecifiedSubstance[];
  /** The ingredient substance. */
  substance?: MedicinalProductIngredientSubstance;
}
/** An ingredient of a manufactured item or pharmaceutical product. */
export const MedicinalProductIngredient: FhirSchema<MedicinalProductIngredient> = domainResource(
  'MedicinalProductIngredient',
  'An ingredient of a manufactured item or pharmaceutical product.',
  () => ({
    identifier: one(Identifier, 'Identifier for the ingredient.'),
    role: one(CodeableConcept, 'Ingredient role e.g. Active ingredient, excipient.'),
    allergenicIndicator: one(boolean, 'If the ingredient is a known or suspected allergen.'),
    manufacturer: many(Reference, 'Manufacturer of this Ingredient. Refers to: Organization.'),
    specifiedSubstance: many(
      MedicinalProductIngredientSpecifiedSubstance,
      'A specified substance that comprises this ingredient.'
    ),
    substance: one(MedicinalProductIngredientSubstance, 'The ingredient substance.'),
  }),
  { required: ['role'] }
);
