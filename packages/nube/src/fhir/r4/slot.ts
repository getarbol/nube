// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, instant, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** A slot of time on a schedule that may be available for booking appointments. */
export interface Slot extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Slot';
  /** External Ids for this item. */
  identifier?: Identifier[];
  /** A broad categorization of the service that is to be performed during this appointment. */
  serviceCategory?: CodeableConcept[];
  /** The type of appointments that can be booked into this slot (ideally this would be an identifiable service - which is at a location, rather than the location itself). */
  serviceType?: CodeableConcept[];
  /** The specialty of a practitioner that would be required to perform the service requested in this appointment. */
  specialty?: CodeableConcept[];
  /** The style of appointment or patient that may be booked in the slot (not service type). */
  appointmentType?: CodeableConcept;
  /** The schedule resource that this slot defines an interval of status information. Refers to: Schedule. */
  schedule: Reference;
  /** busy | free | busy-unavailable | busy-tentative | entered-in-error. */
  status: 'busy' | 'free' | 'busy-unavailable' | 'busy-tentative' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Date/Time that the slot is to begin. */
  start: string;
  /** The id and the extensions of start. */
  _start?: Element;
  /** Date/Time that the slot is to conclude. */
  end: string;
  /** The id and the extensions of end. */
  _end?: Element;
  /** This slot has already been overbooked, appointments are unlikely to be accepted for this time. */
  overbooked?: boolean;
  /** The id and the extensions of overbooked. */
  _overbooked?: Element;
  /** Comments on the slot to describe any extended information. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
}
/** A slot of time on a schedule that may be available for booking appointments. */
export const Slot: FhirSchema<Slot> = domainResource(
  'Slot',
  'A slot of time on a schedule that may be available for booking appointments.',
  () => ({
    identifier: many(Identifier, 'External Ids for this item.'),
    serviceCategory: many(
      CodeableConcept,
      'A broad categorization of the service that is to be performed during this appointment.'
    ),
    serviceType: many(
      CodeableConcept,
      'The type of appointments that can be booked into this slot (ideally this would be an identifiable service - which is at a location, rather than the location itself).'
    ),
    specialty: many(
      CodeableConcept,
      'The specialty of a practitioner that would be required to perform the service requested in this appointment.'
    ),
    appointmentType: one(
      CodeableConcept,
      'The style of appointment or patient that may be booked in the slot (not service type).'
    ),
    schedule: one(
      Reference,
      'The schedule resource that this slot defines an interval of status information. Refers to: Schedule.'
    ),
    status: one(
      oneOf('busy', 'free', 'busy-unavailable', 'busy-tentative', 'entered-in-error'),
      'busy | free | busy-unavailable | busy-tentative | entered-in-error.'
    ),
    start: one(instant, 'Date/Time that the slot is to begin.'),
    end: one(instant, 'Date/Time that the slot is to conclude.'),
    overbooked: one(
      boolean,
      'This slot has already been overbooked, appointments are unlikely to be accepted for this time.'
    ),
    comment: one(string, 'Comments on the slot to describe any extended information.'),
  }),
  { required: ['schedule', 'status', 'start', 'end'] }
);
