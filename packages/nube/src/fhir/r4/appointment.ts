// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, instant, many, one, oneOf, positiveInt, string, unsignedInt } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Participants involved in appointment. */
export interface AppointmentParticipant extends BackboneElement {
  /** Role of participant in the appointment. */
  type?: CodeableConcept[];
  /** Person, Location/HealthcareService or Device. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device, HealthcareService, Location. */
  actor?: Reference;
  /** Whether this participant is required to be present at the meeting. */
  required?: 'required' | 'optional' | 'information-only';
  /** The id and the extensions of required. */
  _required?: Element;
  /** Participation status of the actor. */
  status: 'accepted' | 'declined' | 'tentative' | 'needs-action';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Participation period of the actor. */
  period?: Period;
}
/** Participants involved in appointment. */
export const AppointmentParticipant: FhirSchema<AppointmentParticipant> = backbone(
  'AppointmentParticipant',
  'Participants involved in appointment.',
  () => ({
    type: many(CodeableConcept, 'Role of participant in the appointment.'),
    actor: one(
      Reference,
      'Person, Location/HealthcareService or Device. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device, HealthcareService, Location.'
    ),
    required: one(
      oneOf('required', 'optional', 'information-only'),
      'Whether this participant is required to be present at the meeting.'
    ),
    status: one(
      oneOf('accepted', 'declined', 'tentative', 'needs-action'),
      'Participation status of the actor.'
    ),
    period: one(Period, 'Participation period of the actor.'),
  }),
  { required: ['status'] }
);

/** A booking of a healthcare event among patient(s), practitioner(s), related person(s) and/or device(s) for a specific date/time. */
export interface Appointment extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Appointment';
  /** External Ids for this item. */
  identifier?: Identifier[];
  /** The overall status of the Appointment. */
  status:
    | 'proposed'
    | 'pending'
    | 'booked'
    | 'arrived'
    | 'fulfilled'
    | 'cancelled'
    | 'noshow'
    | 'entered-in-error'
    | 'checked-in'
    | 'waitlist';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The coded reason for the appointment being cancelled. */
  cancelationReason?: CodeableConcept;
  /** A broad categorization of the service that is to be performed during this appointment. */
  serviceCategory?: CodeableConcept[];
  /** The specific service that is to be performed during this appointment. */
  serviceType?: CodeableConcept[];
  /** The specialty of a practitioner that would be required to perform the service requested in this appointment. */
  specialty?: CodeableConcept[];
  /** The style of appointment or patient that has been booked in the slot (not service type). */
  appointmentType?: CodeableConcept;
  /** Coded reason this appointment is scheduled. */
  reasonCode?: CodeableConcept[];
  /** Reason the appointment is to take place (resource). Refers to: Condition, Procedure, Observation, ImmunizationRecommendation. */
  reasonReference?: Reference[];
  /** Used to make informed decisions if needing to re-prioritize. */
  priority?: number;
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** Shown on a subject line in a meeting request, or appointment list. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Additional information to support the appointment. */
  supportingInformation?: Reference[];
  /** When appointment is to take place. */
  start?: string;
  /** The id and the extensions of start. */
  _start?: Element;
  /** When appointment is to conclude. */
  end?: string;
  /** The id and the extensions of end. */
  _end?: Element;
  /** Can be less than start/end (e.g. estimate). */
  minutesDuration?: number;
  /** The id and the extensions of minutesDuration. */
  _minutesDuration?: Element;
  /** The slots that this appointment is filling. Refers to: Slot. */
  slot?: Reference[];
  /** The date that this appointment was initially created. */
  created?: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Additional comments. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Detailed information and instructions for the patient. */
  patientInstruction?: string;
  /** The id and the extensions of patientInstruction. */
  _patientInstruction?: Element;
  /** The service request this appointment is allocated to assess. Refers to: ServiceRequest. */
  basedOn?: Reference[];
  /** Participants involved in appointment. */
  participant: AppointmentParticipant[];
  /** Potential date/time interval(s) requested to allocate the appointment within. */
  requestedPeriod?: Period[];
}
/** A booking of a healthcare event among patient(s), practitioner(s), related person(s) and/or device(s) for a specific date/time. */
export const Appointment: FhirSchema<Appointment> = domainResource(
  'Appointment',
  'A booking of a healthcare event among patient(s), practitioner(s), related person(s) and/or device(s) for a specific date/time.',
  () => ({
    identifier: many(Identifier, 'External Ids for this item.'),
    status: one(
      oneOf(
        'proposed',
        'pending',
        'booked',
        'arrived',
        'fulfilled',
        'cancelled',
        'noshow',
        'entered-in-error',
        'checked-in',
        'waitlist'
      ),
      'The overall status of the Appointment.'
    ),
    cancelationReason: one(CodeableConcept, 'The coded reason for the appointment being cancelled.'),
    serviceCategory: many(
      CodeableConcept,
      'A broad categorization of the service that is to be performed during this appointment.'
    ),
    serviceType: many(
      CodeableConcept,
      'The specific service that is to be performed during this appointment.'
    ),
    specialty: many(
      CodeableConcept,
      'The specialty of a practitioner that would be required to perform the service requested in this appointment.'
    ),
    appointmentType: one(
      CodeableConcept,
      'The style of appointment or patient that has been booked in the slot (not service type).'
    ),
    reasonCode: many(CodeableConcept, 'Coded reason this appointment is scheduled.'),
    reasonReference: many(
      Reference,
      'Reason the appointment is to take place (resource). Refers to: Condition, Procedure, Observation, ImmunizationRecommendation.'
    ),
    priority: one(unsignedInt, 'Used to make informed decisions if needing to re-prioritize.'),
    description: one(string, 'Shown on a subject line in a meeting request, or appointment list.'),
    supportingInformation: many(Reference, 'Additional information to support the appointment.'),
    start: one(instant, 'When appointment is to take place.'),
    end: one(instant, 'When appointment is to conclude.'),
    minutesDuration: one(positiveInt, 'Can be less than start/end (e.g. estimate).'),
    slot: many(Reference, 'The slots that this appointment is filling. Refers to: Slot.'),
    created: one(dateTime, 'The date that this appointment was initially created.'),
    comment: one(string, 'Additional comments.'),
    patientInstruction: one(string, 'Detailed information and instructions for the patient.'),
    basedOn: many(
      Reference,
      'The service request this appointment is allocated to assess. Refers to: ServiceRequest.'
    ),
    participant: many(AppointmentParticipant, 'Participants involved in appointment.'),
    requestedPeriod: many(
      Period,
      'Potential date/time interval(s) requested to allocate the appointment within.'
    ),
  }),
  { required: ['status', 'participant'] }
);
