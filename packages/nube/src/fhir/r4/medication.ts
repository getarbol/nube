// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Ratio, Reference } from './datatypes';

/** Active or inactive ingredient. */
export type MedicationIngredient = R4.MedicationIngredient;
export const MedicationIngredient: FhirSchema<MedicationIngredient> = backbone("MedicationIngredient", "Active or inactive ingredient.", () => ({
  itemCodeableConcept: one(CodeableConcept, "The actual ingredient or content. Refers to: Substance, Medication."),
  itemReference: one(Reference, "The actual ingredient or content. Refers to: Substance, Medication."),
  isActive: one(boolean, "Active ingredient indicator."),
  strength: one(Ratio, "Quantity of ingredient present."),
}), { requiredChoices: { "item[x]": ["itemCodeableConcept", "itemReference"] } });

/** Details about packaged medications. */
export type MedicationBatch = R4.MedicationBatch;
export const MedicationBatch: FhirSchema<MedicationBatch> = backbone("MedicationBatch", "Details about packaged medications.", () => ({
  lotNumber: one(string, "Identifier assigned to batch."),
  expirationDate: one(dateTime, "When batch will expire."),
}));

/** This resource is primarily used for the identification and definition of a medication for the purposes of prescribing, dispensing, and administering a medication as well as for making statements about medication use. */
export type Medication = R4.Medication;
export const Medication: FhirSchema<Medication> = domainResource("Medication", "This resource is primarily used for the identification and definition of a medication for the purposes of prescribing, dispensing, and administering a medication as well as for making statements about medication use.", () => ({
  identifier: many(Identifier, "Business identifier for this medication."),
  code: one(CodeableConcept, "Codes that identify this medication."),
  status: one(oneOf("active", "inactive", "entered-in-error"), "A code to indicate if the medication is in active use."),
  manufacturer: one(Reference, "Manufacturer of the item. Refers to: Organization."),
  form: one(CodeableConcept, "Describes the form of the item."),
  amount: one(Ratio, "Amount of drug in package."),
  ingredient: many(MedicationIngredient, "Active or inactive ingredient."),
  batch: one(MedicationBatch, "Details about packaged medications."),
}));

