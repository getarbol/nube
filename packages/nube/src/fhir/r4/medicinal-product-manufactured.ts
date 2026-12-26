// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { many, one } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ProdCharacteristic, Quantity, Reference } from './datatypes';

/** The manufactured item as contained in the packaged medicinal product. */
export type MedicinalProductManufactured = R4.MedicinalProductManufactured;
export const MedicinalProductManufactured: FhirSchema<MedicinalProductManufactured> = domainResource("MedicinalProductManufactured", "The manufactured item as contained in the packaged medicinal product.", () => ({
  manufacturedDoseForm: one(CodeableConcept, "Dose form as manufactured and before any transformation into the pharmaceutical product."),
  unitOfPresentation: one(CodeableConcept, "The “real world” units in which the quantity of the manufactured item is described."),
  quantity: one(Quantity, "The quantity or \"count number\" of the manufactured item."),
  manufacturer: many(Reference, "Manufacturer of the item (Note that this should be named \"manufacturer\" but it currently causes technical issues). Refers to: Organization."),
  ingredient: many(Reference, "Ingredient. Refers to: MedicinalProductIngredient."),
  physicalCharacteristics: one(ProdCharacteristic, "Dimensions, color etc."),
  otherCharacteristics: many(CodeableConcept, "Other codeable characteristics."),
}), { required: ["manufacturedDoseForm", "quantity"] });

