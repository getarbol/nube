// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, Attachment, CodeableConcept, Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Message payload. */
export interface CommunicationPayload extends BackboneElement {
  /** Message part content. */
  contentString?: string;
  /** The id and the extensions of contentString. */
  _contentString?: Element;
  /** Message part content. */
  contentAttachment?: Attachment;
  /** Message part content. */
  contentReference?: Reference;
}
/** Message payload. */
export const CommunicationPayload: FhirSchema<CommunicationPayload> = backbone(
  'CommunicationPayload',
  'Message payload.',
  () => ({
    contentString: one(string, 'Message part content.'),
    contentAttachment: one(Attachment, 'Message part content.'),
    contentReference: one(Reference, 'Message part content.'),
  }),
  { requiredChoices: { 'content[x]': ['contentString', 'contentAttachment', 'contentReference'] } }
);

/** An occurrence of information being transmitted; e.g. an alert that was sent to a responsible provider, a public health agency that was notified about a reportable condition. */
export interface Communication extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Communication';
  /** Unique identifier. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: PlanDefinition, ActivityDefinition, Measure, OperationDefinition, Questionnaire. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** Request fulfilled by this communication. */
  basedOn?: Reference[];
  /** Part of this action. */
  partOf?: Reference[];
  /** Reply to. Refers to: Communication. */
  inResponseTo?: Reference[];
  /** The status of the transmission. */
  status:
    | 'preparation'
    | 'in-progress'
    | 'not-done'
    | 'on-hold'
    | 'stopped'
    | 'completed'
    | 'entered-in-error'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** Message category. */
  category?: CodeableConcept[];
  /** Characterizes how quickly the planned or in progress communication must be addressed. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** A channel of communication. */
  medium?: CodeableConcept[];
  /** Focus of message. Refers to: Patient, Group. */
  subject?: Reference;
  /** Description of the purpose/content. */
  topic?: CodeableConcept;
  /** Resources that pertain to this communication. */
  about?: Reference[];
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** When sent. */
  sent?: string;
  /** The id and the extensions of sent. */
  _sent?: Element;
  /** When received. */
  received?: string;
  /** The id and the extensions of received. */
  _received?: Element;
  /** Message recipient. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, Group, CareTeam, HealthcareService. */
  recipient?: Reference[];
  /** Message sender. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, HealthcareService. */
  sender?: Reference;
  /** Indication for message. */
  reasonCode?: CodeableConcept[];
  /** Why was communication done? Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Message payload. */
  payload?: CommunicationPayload[];
  /** Comments made about the communication. */
  note?: Annotation[];
}
/** An occurrence of information being transmitted; e.g. an alert that was sent to a responsible provider, a public health agency that was notified about a reportable condition. */
export const Communication: FhirSchema<Communication> = domainResource(
  'Communication',
  'An occurrence of information being transmitted; e.g. an alert that was sent to a responsible provider, a public health agency that was notified about a reportable condition.',
  () => ({
    identifier: many(Identifier, 'Unique identifier.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: PlanDefinition, ActivityDefinition, Measure, OperationDefinition, Questionnaire.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(Reference, 'Request fulfilled by this communication.'),
    partOf: many(Reference, 'Part of this action.'),
    inResponseTo: many(Reference, 'Reply to. Refers to: Communication.'),
    status: one(
      oneOf(
        'preparation',
        'in-progress',
        'not-done',
        'on-hold',
        'stopped',
        'completed',
        'entered-in-error',
        'unknown'
      ),
      'The status of the transmission.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    category: many(CodeableConcept, 'Message category.'),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Characterizes how quickly the planned or in progress communication must be addressed.'
    ),
    medium: many(CodeableConcept, 'A channel of communication.'),
    subject: one(Reference, 'Focus of message. Refers to: Patient, Group.'),
    topic: one(CodeableConcept, 'Description of the purpose/content.'),
    about: many(Reference, 'Resources that pertain to this communication.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    sent: one(dateTime, 'When sent.'),
    received: one(dateTime, 'When received.'),
    recipient: many(
      Reference,
      'Message recipient. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, Group, CareTeam, HealthcareService.'
    ),
    sender: one(
      Reference,
      'Message sender. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, HealthcareService.'
    ),
    reasonCode: many(CodeableConcept, 'Indication for message.'),
    reasonReference: many(
      Reference,
      'Why was communication done? Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    payload: many(CommunicationPayload, 'Message payload.'),
    note: many(Annotation, 'Comments made about the communication.'),
  }),
  { required: ['status'] }
);
