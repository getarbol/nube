// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { boolean, instant, listedCode, many, one, required, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** A slot of time on a schedule that may be available for booking appointments. */
export type Slot = R4.Slot;
export const Slot: FhirSchema<Slot> = domainResource("Slot", "A slot of time on a schedule that may be available for booking appointments.", () => ({
  identifier: many(Identifier, "External Ids for this item."),
  serviceCategory: many(CodeableConcept, "A broad categorization of the service that is to be performed during this appointment."),
  serviceType: many(CodeableConcept, "The type of appointments that can be booked into this slot (ideally this would be an identifiable service - which is at a location, rather than the location itself)."),
  specialty: many(CodeableConcept, "The specialty of a practitioner that would be required to perform the service requested in this appointment."),
  appointmentType: one(CodeableConcept, "The style of appointment or patient that may be booked in the slot (not service type)."),
  schedule: required(one(Reference, "The schedule resource that this slot defines an interval of status information. Refers to: Schedule.")),
  status: required(one(listedCode("busy", "free", "busy-unavailable", "busy-tentative", "entered-in-error"), "busy | free | busy-unavailable | busy-tentative | entered-in-error.")),
  start: required(one(instant, "Date/Time that the slot is to begin.")),
  end: required(one(instant, "Date/Time that the slot is to conclude.")),
  overbooked: one(boolean, "This slot has already been overbooked, appointments are unlikely to be accepted for this time."),
  comment: one(string, "Comments on the slot to describe any extended information."),
}));

