// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, id, many, one, oneOf, string, uri, url } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactPoint, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Message destination application(s). */
export interface MessageHeaderDestination extends BackboneElement {
  /** Name of system. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Particular delivery destination within the destination. Refers to: Device. */
  target?: Reference;
  /** Actual destination address or id. */
  endpoint: string;
  /** The id and the extensions of endpoint. */
  _endpoint?: Element;
  /** Intended "real-world" recipient for the data. Refers to: Practitioner, PractitionerRole, Organization. */
  receiver?: Reference;
}
/** Message destination application(s). */
export const MessageHeaderDestination: FhirSchema<MessageHeaderDestination> = backbone(
  'MessageHeaderDestination',
  'Message destination application(s).',
  () => ({
    name: one(string, 'Name of system.'),
    target: one(Reference, 'Particular delivery destination within the destination. Refers to: Device.'),
    endpoint: one(url, 'Actual destination address or id.'),
    receiver: one(
      Reference,
      'Intended "real-world" recipient for the data. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
  }),
  { required: ['endpoint'] }
);

/** Message source application. */
export interface MessageHeaderSource extends BackboneElement {
  /** Name of system. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name of software running the system. */
  software?: string;
  /** The id and the extensions of software. */
  _software?: Element;
  /** Version of software running. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Human contact for problems. */
  contact?: ContactPoint;
  /** Actual message source address or id. */
  endpoint: string;
  /** The id and the extensions of endpoint. */
  _endpoint?: Element;
}
/** Message source application. */
export const MessageHeaderSource: FhirSchema<MessageHeaderSource> = backbone(
  'MessageHeaderSource',
  'Message source application.',
  () => ({
    name: one(string, 'Name of system.'),
    software: one(string, 'Name of software running the system.'),
    version: one(string, 'Version of software running.'),
    contact: one(ContactPoint, 'Human contact for problems.'),
    endpoint: one(url, 'Actual message source address or id.'),
  }),
  { required: ['endpoint'] }
);

/** If this is a reply to prior message. */
export interface MessageHeaderResponse extends BackboneElement {
  /** Id of original message. */
  identifier: string;
  /** The id and the extensions of identifier. */
  _identifier?: Element;
  /** Code that identifies the type of response to the message - whether it was successful or not, and whether it should be resent or not. */
  code: 'ok' | 'transient-error' | 'fatal-error';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Specific list of hints/warnings/errors. Refers to: OperationOutcome. */
  details?: Reference;
}
/** If this is a reply to prior message. */
export const MessageHeaderResponse: FhirSchema<MessageHeaderResponse> = backbone(
  'MessageHeaderResponse',
  'If this is a reply to prior message.',
  () => ({
    identifier: one(id, 'Id of original message.'),
    code: one(
      oneOf('ok', 'transient-error', 'fatal-error'),
      'Code that identifies the type of response to the message - whether it was successful or not, and whether it should be resent or not.'
    ),
    details: one(Reference, 'Specific list of hints/warnings/errors. Refers to: OperationOutcome.'),
  }),
  { required: ['identifier', 'code'] }
);

/** The header for a message exchange that is either requesting or responding to an action. */
export interface MessageHeader extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MessageHeader';
  /** Code for the event this message represents or link to event definition. */
  eventCoding?: Coding;
  /** Code for the event this message represents or link to event definition. */
  eventUri?: string;
  /** The id and the extensions of eventUri. */
  _eventUri?: Element;
  /** Message destination application(s). */
  destination?: MessageHeaderDestination[];
  /** Real world sender of the message. Refers to: Practitioner, PractitionerRole, Organization. */
  sender?: Reference;
  /** The source of the data entry. Refers to: Practitioner, PractitionerRole. */
  enterer?: Reference;
  /** The source of the decision. Refers to: Practitioner, PractitionerRole. */
  author?: Reference;
  /** Message source application. */
  source: MessageHeaderSource;
  /** Final responsibility for event. Refers to: Practitioner, PractitionerRole, Organization. */
  responsible?: Reference;
  /** Cause of event. */
  reason?: CodeableConcept;
  /** If this is a reply to prior message. */
  response?: MessageHeaderResponse;
  /** The actual content of the message. */
  focus?: Reference[];
  /** Link to the definition for this message. Refers to: MessageDefinition. */
  definition?: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
}
/** The header for a message exchange that is either requesting or responding to an action. */
export const MessageHeader: FhirSchema<MessageHeader> = domainResource(
  'MessageHeader',
  'The header for a message exchange that is either requesting or responding to an action.',
  () => ({
    eventCoding: one(Coding, 'Code for the event this message represents or link to event definition.'),
    eventUri: one(uri, 'Code for the event this message represents or link to event definition.'),
    destination: many(MessageHeaderDestination, 'Message destination application(s).'),
    sender: one(
      Reference,
      'Real world sender of the message. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    enterer: one(Reference, 'The source of the data entry. Refers to: Practitioner, PractitionerRole.'),
    author: one(Reference, 'The source of the decision. Refers to: Practitioner, PractitionerRole.'),
    source: one(MessageHeaderSource, 'Message source application.'),
    responsible: one(
      Reference,
      'Final responsibility for event. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    reason: one(CodeableConcept, 'Cause of event.'),
    response: one(MessageHeaderResponse, 'If this is a reply to prior message.'),
    focus: many(Reference, 'The actual content of the message.'),
    definition: one(canonical, 'Link to the definition for this message. Refers to: MessageDefinition.'),
  }),
  { required: ['source'], requiredChoices: { 'event[x]': ['eventCoding', 'eventUri'] } }
);
