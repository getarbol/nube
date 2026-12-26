// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** How this product was collected. */
export interface BiologicallyDerivedProductCollection extends BackboneElement {
  /** Individual performing collection. Refers to: Practitioner, PractitionerRole. */
  collector?: Reference;
  /** Who is product from. Refers to: Patient, Organization. */
  source?: Reference;
  /** Time of product collection. */
  collectedDateTime?: string;
  /** The id and the extensions of collectedDateTime. */
  _collectedDateTime?: Element;
  /** Time of product collection. */
  collectedPeriod?: Period;
}
/** How this product was collected. */
export const BiologicallyDerivedProductCollection: FhirSchema<BiologicallyDerivedProductCollection> =
  backbone(
    'BiologicallyDerivedProductCollection',
    'How this product was collected.',
    () => ({
      collector: one(
        Reference,
        'Individual performing collection. Refers to: Practitioner, PractitionerRole.'
      ),
      source: one(Reference, 'Who is product from. Refers to: Patient, Organization.'),
      collectedDateTime: one(dateTime, 'Time of product collection.'),
      collectedPeriod: one(Period, 'Time of product collection.'),
    }),
    { choices: { 'collected[x]': ['collectedDateTime', 'collectedPeriod'] } }
  );

/** Any processing of the product during collection. */
export interface BiologicallyDerivedProductProcessing extends BackboneElement {
  /** Description of of processing. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Procesing code. */
  procedure?: CodeableConcept;
  /** Substance added during processing. Refers to: Substance. */
  additive?: Reference;
  /** Time of processing. */
  timeDateTime?: string;
  /** The id and the extensions of timeDateTime. */
  _timeDateTime?: Element;
  /** Time of processing. */
  timePeriod?: Period;
}
/** Any processing of the product during collection. */
export const BiologicallyDerivedProductProcessing: FhirSchema<BiologicallyDerivedProductProcessing> =
  backbone(
    'BiologicallyDerivedProductProcessing',
    'Any processing of the product during collection.',
    () => ({
      description: one(string, 'Description of of processing.'),
      procedure: one(CodeableConcept, 'Procesing code.'),
      additive: one(Reference, 'Substance added during processing. Refers to: Substance.'),
      timeDateTime: one(dateTime, 'Time of processing.'),
      timePeriod: one(Period, 'Time of processing.'),
    }),
    { choices: { 'time[x]': ['timeDateTime', 'timePeriod'] } }
  );

/** Any manipulation of product post-collection. */
export interface BiologicallyDerivedProductManipulation extends BackboneElement {
  /** Description of manipulation. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Time of manipulation. */
  timeDateTime?: string;
  /** The id and the extensions of timeDateTime. */
  _timeDateTime?: Element;
  /** Time of manipulation. */
  timePeriod?: Period;
}
/** Any manipulation of product post-collection. */
export const BiologicallyDerivedProductManipulation: FhirSchema<BiologicallyDerivedProductManipulation> =
  backbone(
    'BiologicallyDerivedProductManipulation',
    'Any manipulation of product post-collection.',
    () => ({
      description: one(string, 'Description of manipulation.'),
      timeDateTime: one(dateTime, 'Time of manipulation.'),
      timePeriod: one(Period, 'Time of manipulation.'),
    }),
    { choices: { 'time[x]': ['timeDateTime', 'timePeriod'] } }
  );

/** Product storage. */
export interface BiologicallyDerivedProductStorage extends BackboneElement {
  /** Description of storage. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Storage temperature. */
  temperature?: number;
  /** The id and the extensions of temperature. */
  _temperature?: Element;
  /** Temperature scale used. */
  scale?: 'farenheit' | 'celsius' | 'kelvin';
  /** The id and the extensions of scale. */
  _scale?: Element;
  /** Storage timeperiod. */
  duration?: Period;
}
/** Product storage. */
export const BiologicallyDerivedProductStorage: FhirSchema<BiologicallyDerivedProductStorage> = backbone(
  'BiologicallyDerivedProductStorage',
  'Product storage.',
  () => ({
    description: one(string, 'Description of storage.'),
    temperature: one(decimal, 'Storage temperature.'),
    scale: one(oneOf('farenheit', 'celsius', 'kelvin'), 'Temperature scale used.'),
    duration: one(Period, 'Storage timeperiod.'),
  })
);

/** A material substance originating from a biological entity intended to be transplanted or infused into another (possibly the same) biological entity. */
export interface BiologicallyDerivedProduct extends DomainResource {
  /** Which resource it is. */
  resourceType: 'BiologicallyDerivedProduct';
  /** External ids for this item. */
  identifier?: Identifier[];
  /** Broad category of this product. */
  productCategory?: 'organ' | 'tissue' | 'fluid' | 'cells' | 'biologicalAgent';
  /** The id and the extensions of productCategory. */
  _productCategory?: Element;
  /** What this biologically derived product is. */
  productCode?: CodeableConcept;
  /** Whether the product is currently available. */
  status?: 'available' | 'unavailable';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Procedure request. Refers to: ServiceRequest. */
  request?: Reference[];
  /** The amount of this biologically derived product. */
  quantity?: number;
  /** The id and the extensions of quantity. */
  _quantity?: Element;
  /** BiologicallyDerivedProduct parent. Refers to: BiologicallyDerivedProduct. */
  parent?: Reference[];
  /** How this product was collected. */
  collection?: BiologicallyDerivedProductCollection;
  /** Any processing of the product during collection. */
  processing?: BiologicallyDerivedProductProcessing[];
  /** Any manipulation of product post-collection. */
  manipulation?: BiologicallyDerivedProductManipulation;
  /** Product storage. */
  storage?: BiologicallyDerivedProductStorage[];
}
/** A material substance originating from a biological entity intended to be transplanted or infused into another (possibly the same) biological entity. */
export const BiologicallyDerivedProduct: FhirSchema<BiologicallyDerivedProduct> = domainResource(
  'BiologicallyDerivedProduct',
  'A material substance originating from a biological entity intended to be transplanted or infused into another (possibly the same) biological entity.',
  () => ({
    identifier: many(Identifier, 'External ids for this item.'),
    productCategory: one(
      oneOf('organ', 'tissue', 'fluid', 'cells', 'biologicalAgent'),
      'Broad category of this product.'
    ),
    productCode: one(CodeableConcept, 'What this biologically derived product is.'),
    status: one(oneOf('available', 'unavailable'), 'Whether the product is currently available.'),
    request: many(Reference, 'Procedure request. Refers to: ServiceRequest.'),
    quantity: one(integer, 'The amount of this biologically derived product.'),
    parent: many(Reference, 'BiologicallyDerivedProduct parent. Refers to: BiologicallyDerivedProduct.'),
    collection: one(BiologicallyDerivedProductCollection, 'How this product was collected.'),
    processing: many(
      BiologicallyDerivedProductProcessing,
      'Any processing of the product during collection.'
    ),
    manipulation: one(BiologicallyDerivedProductManipulation, 'Any manipulation of product post-collection.'),
    storage: many(BiologicallyDerivedProductStorage, 'Product storage.'),
  })
);
