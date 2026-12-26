// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { instant, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** A reply to an appointment request for a patient and/or practitioner(s), such as a confirmation or rejection. */
export interface AppointmentResponse extends DomainResource {
  /** Which resource it is. */
  resourceType: 'AppointmentResponse';
  /** External Ids for this item. */
  identifier?: Identifier[];
  /** Appointment this response relates to. Refers to: Appointment. */
  appointment: Reference;
  /** Time from appointment, or requested new start time. */
  start?: string;
  /** The id and the extensions of start. */
  _start?: Element;
  /** Time from appointment, or requested new end time. */
  end?: string;
  /** The id and the extensions of end. */
  _end?: Element;
  /** Role of participant in the appointment. */
  participantType?: CodeableConcept[];
  /** Person, Location, HealthcareService, or Device. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device, HealthcareService, Location. */
  actor?: Reference;
  /** Participation status of the participant. */
  participantStatus: 'accepted' | 'declined' | 'tentative' | 'needs-action';
  /** The id and the extensions of participantStatus. */
  _participantStatus?: Element;
  /** Additional comments. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
}
/** A reply to an appointment request for a patient and/or practitioner(s), such as a confirmation or rejection. */
export const AppointmentResponse: FhirSchema<AppointmentResponse> = domainResource(
  'AppointmentResponse',
  'A reply to an appointment request for a patient and/or practitioner(s), such as a confirmation or rejection.',
  () => ({
    identifier: many(Identifier, 'External Ids for this item.'),
    appointment: one(Reference, 'Appointment this response relates to. Refers to: Appointment.'),
    start: one(instant, 'Time from appointment, or requested new start time.'),
    end: one(instant, 'Time from appointment, or requested new end time.'),
    participantType: many(CodeableConcept, 'Role of participant in the appointment.'),
    actor: one(
      Reference,
      'Person, Location, HealthcareService, or Device. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device, HealthcareService, Location.'
    ),
    participantStatus: one(
      oneOf('accepted', 'declined', 'tentative', 'needs-action'),
      'Participation status of the participant.'
    ),
    comment: one(string, 'Additional comments.'),
  }),
  { required: ['appointment', 'participantStatus'] }
);
