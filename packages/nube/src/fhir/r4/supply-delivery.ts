// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Reference, Timing } from './datatypes';

/** The item that is delivered or supplied. */
export type SupplyDeliverySuppliedItem = R4.SupplyDeliverySuppliedItem;
export const SupplyDeliverySuppliedItem: FhirSchema<SupplyDeliverySuppliedItem> = backbone("SupplyDeliverySuppliedItem", "The item that is delivered or supplied.", () => ({
  quantity: one(Quantity, "Amount dispensed."),
  itemCodeableConcept: one(CodeableConcept, "Medication, Substance, or Device supplied. Refers to: Medication, Substance, Device."),
  itemReference: one(Reference, "Medication, Substance, or Device supplied. Refers to: Medication, Substance, Device."),
}), { choices: { "item[x]": ["itemCodeableConcept", "itemReference"] } });

/** Record of delivery of what is supplied. */
export type SupplyDelivery = R4.SupplyDelivery;
export const SupplyDelivery: FhirSchema<SupplyDelivery> = domainResource("SupplyDelivery", "Record of delivery of what is supplied.", () => ({
  identifier: many(Identifier, "External identifier."),
  basedOn: many(Reference, "Fulfills plan, proposal or order. Refers to: SupplyRequest."),
  partOf: many(Reference, "Part of referenced event. Refers to: SupplyDelivery, Contract."),
  status: one(oneOf("in-progress", "completed", "abandoned", "entered-in-error"), "A code specifying the state of the dispense event."),
  patient: one(Reference, "Patient for whom the item is supplied. Refers to: Patient."),
  type: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/supply-item-type": ["medication", "device"] }), "Category of dispense event."),
  suppliedItem: one(SupplyDeliverySuppliedItem, "The item that is delivered or supplied."),
  occurrenceDateTime: one(dateTime, "When event occurred."),
  occurrencePeriod: one(Period, "When event occurred."),
  occurrenceTiming: one(Timing, "When event occurred."),
  supplier: one(Reference, "Dispenser. Refers to: Practitioner, PractitionerRole, Organization."),
  destination: one(Reference, "Where the Supply was sent. Refers to: Location."),
  receiver: many(Reference, "Who collected the Supply. Refers to: Practitioner, PractitionerRole."),
}), { choices: { "occurrence[x]": ["occurrenceDateTime", "occurrencePeriod", "occurrenceTiming"] } });

