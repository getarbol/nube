// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { canonical, id, many, one, oneOf, string, uri, url } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactPoint, Reference } from './datatypes';

/** Message destination application(s). */
export type MessageHeaderDestination = R4.MessageHeaderDestination;
export const MessageHeaderDestination: FhirSchema<MessageHeaderDestination> = backbone("MessageHeaderDestination", "Message destination application(s).", () => ({
  name: one(string, "Name of system."),
  target: one(Reference, "Particular delivery destination within the destination. Refers to: Device."),
  endpoint: one(url, "Actual destination address or id."),
  receiver: one(Reference, "Intended \"real-world\" recipient for the data. Refers to: Practitioner, PractitionerRole, Organization."),
}), { required: ["endpoint"] });

/** Message source application. */
export type MessageHeaderSource = R4.MessageHeaderSource;
export const MessageHeaderSource: FhirSchema<MessageHeaderSource> = backbone("MessageHeaderSource", "Message source application.", () => ({
  name: one(string, "Name of system."),
  software: one(string, "Name of software running the system."),
  version: one(string, "Version of software running."),
  contact: one(ContactPoint, "Human contact for problems."),
  endpoint: one(url, "Actual message source address or id."),
}), { required: ["endpoint"] });

/** If this is a reply to prior message. */
export type MessageHeaderResponse = R4.MessageHeaderResponse;
export const MessageHeaderResponse: FhirSchema<MessageHeaderResponse> = backbone("MessageHeaderResponse", "If this is a reply to prior message.", () => ({
  identifier: one(id, "Id of original message."),
  code: one(oneOf("ok", "transient-error", "fatal-error"), "Code that identifies the type of response to the message - whether it was successful or not, and whether it should be resent or not."),
  details: one(Reference, "Specific list of hints/warnings/errors. Refers to: OperationOutcome."),
}), { required: ["identifier", "code"] });

/** The header for a message exchange that is either requesting or responding to an action. */
export type MessageHeader = R4.MessageHeader;
export const MessageHeader: FhirSchema<MessageHeader> = domainResource("MessageHeader", "The header for a message exchange that is either requesting or responding to an action.", () => ({
  eventCoding: one(Coding, "Code for the event this message represents or link to event definition."),
  eventUri: one(uri, "Code for the event this message represents or link to event definition."),
  destination: many(MessageHeaderDestination, "Message destination application(s)."),
  sender: one(Reference, "Real world sender of the message. Refers to: Practitioner, PractitionerRole, Organization."),
  enterer: one(Reference, "The source of the data entry. Refers to: Practitioner, PractitionerRole."),
  author: one(Reference, "The source of the decision. Refers to: Practitioner, PractitionerRole."),
  source: one(MessageHeaderSource, "Message source application."),
  responsible: one(Reference, "Final responsibility for event. Refers to: Practitioner, PractitionerRole, Organization."),
  reason: one(CodeableConcept, "Cause of event."),
  response: one(MessageHeaderResponse, "If this is a reply to prior message."),
  focus: many(Reference, "The actual content of the message."),
  definition: one(canonical, "Link to the definition for this message. Refers to: MessageDefinition."),
}), { required: ["source"], requiredChoices: { "event[x]": ["eventCoding", "eventUri"] } });

