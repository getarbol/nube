// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { FhirSchema } from '../fhir-object';
import { many, one } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ProdCharacteristic, Quantity, Reference } from './datatypes';

/** The manufactured item as contained in the packaged medicinal product. */
export interface MedicinalProductManufactured extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductManufactured';
  /** Dose form as manufactured and before any transformation into the pharmaceutical product. */
  manufacturedDoseForm: CodeableConcept;
  /** The “real world” units in which the quantity of the manufactured item is described. */
  unitOfPresentation?: CodeableConcept;
  /** The quantity or "count number" of the manufactured item. */
  quantity: Quantity;
  /** Manufacturer of the item (Note that this should be named "manufacturer" but it currently causes technical issues). Refers to: Organization. */
  manufacturer?: Reference[];
  /** Ingredient. Refers to: MedicinalProductIngredient. */
  ingredient?: Reference[];
  /** Dimensions, color etc. */
  physicalCharacteristics?: ProdCharacteristic;
  /** Other codeable characteristics. */
  otherCharacteristics?: CodeableConcept[];
}
/** The manufactured item as contained in the packaged medicinal product. */
export const MedicinalProductManufactured: FhirSchema<MedicinalProductManufactured> = domainResource(
  'MedicinalProductManufactured',
  'The manufactured item as contained in the packaged medicinal product.',
  () => ({
    manufacturedDoseForm: one(
      CodeableConcept,
      'Dose form as manufactured and before any transformation into the pharmaceutical product.'
    ),
    unitOfPresentation: one(
      CodeableConcept,
      'The “real world” units in which the quantity of the manufactured item is described.'
    ),
    quantity: one(Quantity, 'The quantity or "count number" of the manufactured item.'),
    manufacturer: many(
      Reference,
      'Manufacturer of the item (Note that this should be named "manufacturer" but it currently causes technical issues). Refers to: Organization.'
    ),
    ingredient: many(Reference, 'Ingredient. Refers to: MedicinalProductIngredient.'),
    physicalCharacteristics: one(ProdCharacteristic, 'Dimensions, color etc.'),
    otherCharacteristics: many(CodeableConcept, 'Other codeable characteristics.'),
  }),
  { required: ['manufacturedDoseForm', 'quantity'] }
);
