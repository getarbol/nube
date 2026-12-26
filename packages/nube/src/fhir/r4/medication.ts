// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Active or inactive ingredient. */
export interface MedicationIngredient extends BackboneElement {
  /** The actual ingredient or content. Refers to: Substance, Medication. */
  itemCodeableConcept?: CodeableConcept;
  /** The actual ingredient or content. Refers to: Substance, Medication. */
  itemReference?: Reference;
  /** Active ingredient indicator. */
  isActive?: boolean;
  /** The id and the extensions of isActive. */
  _isActive?: Element;
  /** Quantity of ingredient present. */
  strength?: Ratio;
}
/** Active or inactive ingredient. */
export const MedicationIngredient: FhirSchema<MedicationIngredient> = backbone(
  'MedicationIngredient',
  'Active or inactive ingredient.',
  () => ({
    itemCodeableConcept: one(
      CodeableConcept,
      'The actual ingredient or content. Refers to: Substance, Medication.'
    ),
    itemReference: one(Reference, 'The actual ingredient or content. Refers to: Substance, Medication.'),
    isActive: one(boolean, 'Active ingredient indicator.'),
    strength: one(Ratio, 'Quantity of ingredient present.'),
  }),
  { requiredChoices: { 'item[x]': ['itemCodeableConcept', 'itemReference'] } }
);

/** Details about packaged medications. */
export interface MedicationBatch extends BackboneElement {
  /** Identifier assigned to batch. */
  lotNumber?: string;
  /** The id and the extensions of lotNumber. */
  _lotNumber?: Element;
  /** When batch will expire. */
  expirationDate?: string;
  /** The id and the extensions of expirationDate. */
  _expirationDate?: Element;
}
/** Details about packaged medications. */
export const MedicationBatch: FhirSchema<MedicationBatch> = backbone(
  'MedicationBatch',
  'Details about packaged medications.',
  () => ({
    lotNumber: one(string, 'Identifier assigned to batch.'),
    expirationDate: one(dateTime, 'When batch will expire.'),
  })
);

/** This resource is primarily used for the identification and definition of a medication for the purposes of prescribing, dispensing, and administering a medication as well as for making statements about medication use. */
export interface Medication extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Medication';
  /** Business identifier for this medication. */
  identifier?: Identifier[];
  /** Codes that identify this medication. */
  code?: CodeableConcept;
  /** A code to indicate if the medication is in active use. */
  status?: 'active' | 'inactive' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Manufacturer of the item. Refers to: Organization. */
  manufacturer?: Reference;
  /** Describes the form of the item. */
  form?: CodeableConcept;
  /** Amount of drug in package. */
  amount?: Ratio;
  /** Active or inactive ingredient. */
  ingredient?: MedicationIngredient[];
  /** Details about packaged medications. */
  batch?: MedicationBatch;
}
/** This resource is primarily used for the identification and definition of a medication for the purposes of prescribing, dispensing, and administering a medication as well as for making statements about medication use. */
export const Medication: FhirSchema<Medication> = domainResource(
  'Medication',
  'This resource is primarily used for the identification and definition of a medication for the purposes of prescribing, dispensing, and administering a medication as well as for making statements about medication use.',
  () => ({
    identifier: many(Identifier, 'Business identifier for this medication.'),
    code: one(CodeableConcept, 'Codes that identify this medication.'),
    status: one(
      oneOf('active', 'inactive', 'entered-in-error'),
      'A code to indicate if the medication is in active use.'
    ),
    manufacturer: one(Reference, 'Manufacturer of the item. Refers to: Organization.'),
    form: one(CodeableConcept, 'Describes the form of the item.'),
    amount: one(Ratio, 'Amount of drug in package.'),
    ingredient: many(MedicationIngredient, 'Active or inactive ingredient.'),
    batch: one(MedicationBatch, 'Details about packaged medications.'),
  })
);
