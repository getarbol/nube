// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Reference, Timing } from './datatypes';
import type { BackboneElement } from './extension';

/** The item that is delivered or supplied. */
export interface SupplyDeliverySuppliedItem extends BackboneElement {
  /** Amount dispensed. */
  quantity?: Quantity;
  /** Medication, Substance, or Device supplied. Refers to: Medication, Substance, Device. */
  itemCodeableConcept?: CodeableConcept;
  /** Medication, Substance, or Device supplied. Refers to: Medication, Substance, Device. */
  itemReference?: Reference;
}
/** The item that is delivered or supplied. */
export const SupplyDeliverySuppliedItem: FhirSchema<SupplyDeliverySuppliedItem> = backbone(
  'SupplyDeliverySuppliedItem',
  'The item that is delivered or supplied.',
  () => ({
    quantity: one(Quantity, 'Amount dispensed.'),
    itemCodeableConcept: one(
      CodeableConcept,
      'Medication, Substance, or Device supplied. Refers to: Medication, Substance, Device.'
    ),
    itemReference: one(
      Reference,
      'Medication, Substance, or Device supplied. Refers to: Medication, Substance, Device.'
    ),
  }),
  { choices: { 'item[x]': ['itemCodeableConcept', 'itemReference'] } }
);

/** Record of delivery of what is supplied. */
export interface SupplyDelivery extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SupplyDelivery';
  /** External identifier. */
  identifier?: Identifier[];
  /** Fulfills plan, proposal or order. Refers to: SupplyRequest. */
  basedOn?: Reference[];
  /** Part of referenced event. Refers to: SupplyDelivery, Contract. */
  partOf?: Reference[];
  /** A code specifying the state of the dispense event. */
  status?: 'in-progress' | 'completed' | 'abandoned' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Patient for whom the item is supplied. Refers to: Patient. */
  patient?: Reference;
  /** Category of dispense event. */
  type?: CodeableConcept;
  /** The item that is delivered or supplied. */
  suppliedItem?: SupplyDeliverySuppliedItem;
  /** When event occurred. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When event occurred. */
  occurrencePeriod?: Period;
  /** When event occurred. */
  occurrenceTiming?: Timing;
  /** Dispenser. Refers to: Practitioner, PractitionerRole, Organization. */
  supplier?: Reference;
  /** Where the Supply was sent. Refers to: Location. */
  destination?: Reference;
  /** Who collected the Supply. Refers to: Practitioner, PractitionerRole. */
  receiver?: Reference[];
}
/** Record of delivery of what is supplied. */
export const SupplyDelivery: FhirSchema<SupplyDelivery> = domainResource(
  'SupplyDelivery',
  'Record of delivery of what is supplied.',
  () => ({
    identifier: many(Identifier, 'External identifier.'),
    basedOn: many(Reference, 'Fulfills plan, proposal or order. Refers to: SupplyRequest.'),
    partOf: many(Reference, 'Part of referenced event. Refers to: SupplyDelivery, Contract.'),
    status: one(
      oneOf('in-progress', 'completed', 'abandoned', 'entered-in-error'),
      'A code specifying the state of the dispense event.'
    ),
    patient: one(Reference, 'Patient for whom the item is supplied. Refers to: Patient.'),
    type: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/supply-item-type': ['medication', 'device'],
      }),
      'Category of dispense event.'
    ),
    suppliedItem: one(SupplyDeliverySuppliedItem, 'The item that is delivered or supplied.'),
    occurrenceDateTime: one(dateTime, 'When event occurred.'),
    occurrencePeriod: one(Period, 'When event occurred.'),
    occurrenceTiming: one(Timing, 'When event occurred.'),
    supplier: one(Reference, 'Dispenser. Refers to: Practitioner, PractitionerRole, Organization.'),
    destination: one(Reference, 'Where the Supply was sent. Refers to: Location.'),
    receiver: many(Reference, 'Who collected the Supply. Refers to: Practitioner, PractitionerRole.'),
  }),
  { choices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod', 'occurrenceTiming'] } }
);
