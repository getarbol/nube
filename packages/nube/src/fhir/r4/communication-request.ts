// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, Attachment, CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Message payload. */
export interface CommunicationRequestPayload extends BackboneElement {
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
export const CommunicationRequestPayload: FhirSchema<CommunicationRequestPayload> = backbone(
  'CommunicationRequestPayload',
  'Message payload.',
  () => ({
    contentString: one(string, 'Message part content.'),
    contentAttachment: one(Attachment, 'Message part content.'),
    contentReference: one(Reference, 'Message part content.'),
  }),
  { requiredChoices: { 'content[x]': ['contentString', 'contentAttachment', 'contentReference'] } }
);

/** A request to convey information; e.g. the CDS system proposes that an alert be sent to a responsible provider, the CDS system proposes that the public health agency be notified about a reportable condition. */
export interface CommunicationRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CommunicationRequest';
  /** Unique identifier. */
  identifier?: Identifier[];
  /** Fulfills plan or proposal. */
  basedOn?: Reference[];
  /** Request(s) replaced by this request. Refers to: CommunicationRequest. */
  replaces?: Reference[];
  /** Composite request this is part of. */
  groupIdentifier?: Identifier;
  /** The status of the proposal or order. */
  status: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** Message category. */
  category?: CodeableConcept[];
  /** Characterizes how quickly the proposed act must be initiated. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** True if request is prohibiting action. */
  doNotPerform?: boolean;
  /** The id and the extensions of doNotPerform. */
  _doNotPerform?: Element;
  /** A channel of communication. */
  medium?: CodeableConcept[];
  /** Focus of message. Refers to: Patient, Group. */
  subject?: Reference;
  /** Resources that pertain to this communication request. */
  about?: Reference[];
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Message payload. */
  payload?: CommunicationRequestPayload[];
  /** When scheduled. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When scheduled. */
  occurrencePeriod?: Period;
  /** When request transitioned to being actionable. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Who/what is requesting service. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device. */
  requester?: Reference;
  /** Message recipient. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, Group, CareTeam, HealthcareService. */
  recipient?: Reference[];
  /** Message sender. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, HealthcareService. */
  sender?: Reference;
  /** Why is communication needed? */
  reasonCode?: CodeableConcept[];
  /** Why is communication needed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Comments made about communication request. */
  note?: Annotation[];
}
/** A request to convey information; e.g. the CDS system proposes that an alert be sent to a responsible provider, the CDS system proposes that the public health agency be notified about a reportable condition. */
export const CommunicationRequest: FhirSchema<CommunicationRequest> = domainResource(
  'CommunicationRequest',
  'A request to convey information; e.g. the CDS system proposes that an alert be sent to a responsible provider, the CDS system proposes that the public health agency be notified about a reportable condition.',
  () => ({
    identifier: many(Identifier, 'Unique identifier.'),
    basedOn: many(Reference, 'Fulfills plan or proposal.'),
    replaces: many(Reference, 'Request(s) replaced by this request. Refers to: CommunicationRequest.'),
    groupIdentifier: one(Identifier, 'Composite request this is part of.'),
    status: one(
      oneOf('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'),
      'The status of the proposal or order.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    category: many(CodeableConcept, 'Message category.'),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Characterizes how quickly the proposed act must be initiated.'
    ),
    doNotPerform: one(boolean, 'True if request is prohibiting action.'),
    medium: many(CodeableConcept, 'A channel of communication.'),
    subject: one(Reference, 'Focus of message. Refers to: Patient, Group.'),
    about: many(Reference, 'Resources that pertain to this communication request.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    payload: many(CommunicationRequestPayload, 'Message payload.'),
    occurrenceDateTime: one(dateTime, 'When scheduled.'),
    occurrencePeriod: one(Period, 'When scheduled.'),
    authoredOn: one(dateTime, 'When request transitioned to being actionable.'),
    requester: one(
      Reference,
      'Who/what is requesting service. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device.'
    ),
    recipient: many(
      Reference,
      'Message recipient. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, Group, CareTeam, HealthcareService.'
    ),
    sender: one(
      Reference,
      'Message sender. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson, HealthcareService.'
    ),
    reasonCode: many(CodeableConcept, 'Why is communication needed?'),
    reasonReference: many(
      Reference,
      'Why is communication needed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    note: many(Annotation, 'Comments made about communication request.'),
  }),
  {
    required: ['status'],
    choices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod'] },
  }
);
