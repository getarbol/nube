// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { itself, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, MarketingStatus, ProdCharacteristic, ProductShelfLife, Quantity, Reference } from './datatypes';

/** Batch numbering. */
export type MedicinalProductPackagedBatchIdentifier = R4.MedicinalProductPackagedBatchIdentifier;
export const MedicinalProductPackagedBatchIdentifier: FhirSchema<MedicinalProductPackagedBatchIdentifier> = backbone("MedicinalProductPackagedBatchIdentifier", "Batch numbering.", () => ({
  outerPackaging: one(Identifier, "A number appearing on the outer packaging of a specific batch."),
  immediatePackaging: one(Identifier, "A number appearing on the immediate packaging (and not the outer packaging)."),
}), { required: ["outerPackaging"] });

/** A packaging item, as a contained for medicine, possibly with other packaging items within. */
export type MedicinalProductPackagedPackageItem = R4.MedicinalProductPackagedPackageItem;
export const MedicinalProductPackagedPackageItem: FhirSchema<MedicinalProductPackagedPackageItem> = backbone("MedicinalProductPackagedPackageItem", "A packaging item, as a contained for medicine, possibly with other packaging items within.", () => ({
  identifier: many(Identifier, "Including possibly Data Carrier Identifier."),
  type: one(CodeableConcept, "The physical type of the container of the medicine."),
  quantity: one(Quantity, "The quantity of this package in the medicinal product, at the current level of packaging."),
  material: many(CodeableConcept, "Material type of the package item."),
  alternateMaterial: many(CodeableConcept, "A possible alternate material for the packaging."),
  device: many(Reference, "A device accompanying a medicinal product. Refers to: DeviceDefinition."),
  manufacturedItem: many(Reference, "The manufactured item as contained in the packaged medicinal product. Refers to: MedicinalProductManufactured."),
  packageItem: many(itself("MedicinalProductPackagedPackageItem"), "Allows containers within containers."),
  physicalCharacteristics: one(ProdCharacteristic, "Dimensions, color etc."),
  otherCharacteristics: many(CodeableConcept, "Other codeable characteristics."),
  shelfLifeStorage: many(ProductShelfLife, "Shelf Life and storage information."),
  manufacturer: many(Reference, "Manufacturer of this Package Item. Refers to: Organization."),
}), { required: ["type", "quantity"] });

/** A medicinal product in a container or package. */
export type MedicinalProductPackaged = R4.MedicinalProductPackaged;
export const MedicinalProductPackaged: FhirSchema<MedicinalProductPackaged> = domainResource("MedicinalProductPackaged", "A medicinal product in a container or package.", () => ({
  identifier: many(Identifier, "Unique identifier."),
  subject: many(Reference, "The product with this is a pack for. Refers to: MedicinalProduct."),
  description: one(string, "Textual description."),
  legalStatusOfSupply: one(CodeableConcept, "The legal status of supply of the medicinal product as classified by the regulator."),
  marketingStatus: many(MarketingStatus, "Marketing information."),
  marketingAuthorization: one(Reference, "Manufacturer of this Package Item. Refers to: MedicinalProductAuthorization."),
  manufacturer: many(Reference, "Manufacturer of this Package Item. Refers to: Organization."),
  batchIdentifier: many(MedicinalProductPackagedBatchIdentifier, "Batch numbering."),
  packageItem: many(MedicinalProductPackagedPackageItem, "A packaging item, as a contained for medicine, possibly with other packaging items within."),
}), { required: ["packageItem"] });

