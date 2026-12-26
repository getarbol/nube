// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** How this product was collected. */
export type BiologicallyDerivedProductCollection = R4.BiologicallyDerivedProductCollection;
export const BiologicallyDerivedProductCollection: FhirSchema<BiologicallyDerivedProductCollection> = backbone("BiologicallyDerivedProductCollection", "How this product was collected.", () => ({
  collector: one(Reference, "Individual performing collection. Refers to: Practitioner, PractitionerRole."),
  source: one(Reference, "Who is product from. Refers to: Patient, Organization."),
  collectedDateTime: one(dateTime, "Time of product collection."),
  collectedPeriod: one(Period, "Time of product collection."),
}), { choices: { "collected[x]": ["collectedDateTime", "collectedPeriod"] } });

/** Any processing of the product during collection. */
export type BiologicallyDerivedProductProcessing = R4.BiologicallyDerivedProductProcessing;
export const BiologicallyDerivedProductProcessing: FhirSchema<BiologicallyDerivedProductProcessing> = backbone("BiologicallyDerivedProductProcessing", "Any processing of the product during collection.", () => ({
  description: one(string, "Description of of processing."),
  procedure: one(CodeableConcept, "Procesing code."),
  additive: one(Reference, "Substance added during processing. Refers to: Substance."),
  timeDateTime: one(dateTime, "Time of processing."),
  timePeriod: one(Period, "Time of processing."),
}), { choices: { "time[x]": ["timeDateTime", "timePeriod"] } });

/** Any manipulation of product post-collection. */
export type BiologicallyDerivedProductManipulation = R4.BiologicallyDerivedProductManipulation;
export const BiologicallyDerivedProductManipulation: FhirSchema<BiologicallyDerivedProductManipulation> = backbone("BiologicallyDerivedProductManipulation", "Any manipulation of product post-collection.", () => ({
  description: one(string, "Description of manipulation."),
  timeDateTime: one(dateTime, "Time of manipulation."),
  timePeriod: one(Period, "Time of manipulation."),
}), { choices: { "time[x]": ["timeDateTime", "timePeriod"] } });

/** Product storage. */
export type BiologicallyDerivedProductStorage = R4.BiologicallyDerivedProductStorage;
export const BiologicallyDerivedProductStorage: FhirSchema<BiologicallyDerivedProductStorage> = backbone("BiologicallyDerivedProductStorage", "Product storage.", () => ({
  description: one(string, "Description of storage."),
  temperature: one(decimal, "Storage temperature."),
  scale: one(oneOf("farenheit", "celsius", "kelvin"), "Temperature scale used."),
  duration: one(Period, "Storage timeperiod."),
}));

/** A material substance originating from a biological entity intended to be transplanted or infused into another (possibly the same) biological entity. */
export type BiologicallyDerivedProduct = R4.BiologicallyDerivedProduct;
export const BiologicallyDerivedProduct: FhirSchema<BiologicallyDerivedProduct> = domainResource("BiologicallyDerivedProduct", "A material substance originating from a biological entity intended to be transplanted or infused into another (possibly the same) biological entity.", () => ({
  identifier: many(Identifier, "External ids for this item."),
  productCategory: one(oneOf("organ", "tissue", "fluid", "cells", "biologicalAgent"), "Broad category of this product."),
  productCode: one(CodeableConcept, "What this biologically derived product is."),
  status: one(oneOf("available", "unavailable"), "Whether the product is currently available."),
  request: many(Reference, "Procedure request. Refers to: ServiceRequest."),
  quantity: one(integer, "The amount of this biologically derived product."),
  parent: many(Reference, "BiologicallyDerivedProduct parent. Refers to: BiologicallyDerivedProduct."),
  collection: one(BiologicallyDerivedProductCollection, "How this product was collected."),
  processing: many(BiologicallyDerivedProductProcessing, "Any processing of the product during collection."),
  manipulation: one(BiologicallyDerivedProductManipulation, "Any manipulation of product post-collection."),
  storage: many(BiologicallyDerivedProductStorage, "Product storage."),
}));

