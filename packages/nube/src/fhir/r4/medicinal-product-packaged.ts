// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { itself, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  Identifier,
  MarketingStatus,
  ProdCharacteristic,
  ProductShelfLife,
  Quantity,
  Reference,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Batch numbering. */
export interface MedicinalProductPackagedBatchIdentifier extends BackboneElement {
  /** A number appearing on the outer packaging of a specific batch. */
  outerPackaging: Identifier;
  /** A number appearing on the immediate packaging (and not the outer packaging). */
  immediatePackaging?: Identifier;
}
/** Batch numbering. */
export const MedicinalProductPackagedBatchIdentifier: FhirSchema<MedicinalProductPackagedBatchIdentifier> =
  backbone(
    'MedicinalProductPackagedBatchIdentifier',
    'Batch numbering.',
    () => ({
      outerPackaging: one(Identifier, 'A number appearing on the outer packaging of a specific batch.'),
      immediatePackaging: one(
        Identifier,
        'A number appearing on the immediate packaging (and not the outer packaging).'
      ),
    }),
    { required: ['outerPackaging'] }
  );

/** A packaging item, as a contained for medicine, possibly with other packaging items within. */
export interface MedicinalProductPackagedPackageItem extends BackboneElement {
  /** Including possibly Data Carrier Identifier. */
  identifier?: Identifier[];
  /** The physical type of the container of the medicine. */
  type: CodeableConcept;
  /** The quantity of this package in the medicinal product, at the current level of packaging. */
  quantity: Quantity;
  /** Material type of the package item. */
  material?: CodeableConcept[];
  /** A possible alternate material for the packaging. */
  alternateMaterial?: CodeableConcept[];
  /** A device accompanying a medicinal product. Refers to: DeviceDefinition. */
  device?: Reference[];
  /** The manufactured item as contained in the packaged medicinal product. Refers to: MedicinalProductManufactured. */
  manufacturedItem?: Reference[];
  /** Allows containers within containers. */
  packageItem?: MedicinalProductPackagedPackageItem[];
  /** Dimensions, color etc. */
  physicalCharacteristics?: ProdCharacteristic;
  /** Other codeable characteristics. */
  otherCharacteristics?: CodeableConcept[];
  /** Shelf Life and storage information. */
  shelfLifeStorage?: ProductShelfLife[];
  /** Manufacturer of this Package Item. Refers to: Organization. */
  manufacturer?: Reference[];
}
/** A packaging item, as a contained for medicine, possibly with other packaging items within. */
export const MedicinalProductPackagedPackageItem: FhirSchema<MedicinalProductPackagedPackageItem> = backbone(
  'MedicinalProductPackagedPackageItem',
  'A packaging item, as a contained for medicine, possibly with other packaging items within.',
  () => ({
    identifier: many(Identifier, 'Including possibly Data Carrier Identifier.'),
    type: one(CodeableConcept, 'The physical type of the container of the medicine.'),
    quantity: one(
      Quantity,
      'The quantity of this package in the medicinal product, at the current level of packaging.'
    ),
    material: many(CodeableConcept, 'Material type of the package item.'),
    alternateMaterial: many(CodeableConcept, 'A possible alternate material for the packaging.'),
    device: many(Reference, 'A device accompanying a medicinal product. Refers to: DeviceDefinition.'),
    manufacturedItem: many(
      Reference,
      'The manufactured item as contained in the packaged medicinal product. Refers to: MedicinalProductManufactured.'
    ),
    packageItem: many(itself('MedicinalProductPackagedPackageItem'), 'Allows containers within containers.'),
    physicalCharacteristics: one(ProdCharacteristic, 'Dimensions, color etc.'),
    otherCharacteristics: many(CodeableConcept, 'Other codeable characteristics.'),
    shelfLifeStorage: many(ProductShelfLife, 'Shelf Life and storage information.'),
    manufacturer: many(Reference, 'Manufacturer of this Package Item. Refers to: Organization.'),
  }),
  { required: ['type', 'quantity'] }
);

/** A medicinal product in a container or package. */
export interface MedicinalProductPackaged extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductPackaged';
  /** Unique identifier. */
  identifier?: Identifier[];
  /** The product with this is a pack for. Refers to: MedicinalProduct. */
  subject?: Reference[];
  /** Textual description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The legal status of supply of the medicinal product as classified by the regulator. */
  legalStatusOfSupply?: CodeableConcept;
  /** Marketing information. */
  marketingStatus?: MarketingStatus[];
  /** Manufacturer of this Package Item. Refers to: MedicinalProductAuthorization. */
  marketingAuthorization?: Reference;
  /** Manufacturer of this Package Item. Refers to: Organization. */
  manufacturer?: Reference[];
  /** Batch numbering. */
  batchIdentifier?: MedicinalProductPackagedBatchIdentifier[];
  /** A packaging item, as a contained for medicine, possibly with other packaging items within. */
  packageItem: MedicinalProductPackagedPackageItem[];
}
/** A medicinal product in a container or package. */
export const MedicinalProductPackaged: FhirSchema<MedicinalProductPackaged> = domainResource(
  'MedicinalProductPackaged',
  'A medicinal product in a container or package.',
  () => ({
    identifier: many(Identifier, 'Unique identifier.'),
    subject: many(Reference, 'The product with this is a pack for. Refers to: MedicinalProduct.'),
    description: one(string, 'Textual description.'),
    legalStatusOfSupply: one(
      CodeableConcept,
      'The legal status of supply of the medicinal product as classified by the regulator.'
    ),
    marketingStatus: many(MarketingStatus, 'Marketing information.'),
    marketingAuthorization: one(
      Reference,
      'Manufacturer of this Package Item. Refers to: MedicinalProductAuthorization.'
    ),
    manufacturer: many(Reference, 'Manufacturer of this Package Item. Refers to: Organization.'),
    batchIdentifier: many(MedicinalProductPackagedBatchIdentifier, 'Batch numbering.'),
    packageItem: many(
      MedicinalProductPackagedPackageItem,
      'A packaging item, as a contained for medicine, possibly with other packaging items within.'
    ),
  }),
  { required: ['packageItem'] }
);
