// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, choice, instant, listedCode, many, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, Period, Reference } from './datatypes';

/** Logical network location for application activity. */
export type AuditEventAgentNetwork = R4.AuditEventAgentNetwork;
export const AuditEventAgentNetwork: FhirSchema<AuditEventAgentNetwork> = backbone("AuditEventAgentNetwork", "Logical network location for application activity.", () => ({
  address: one(string, "Identifier for the network access point of the user device."),
  type: one(listedCode("1", "2", "3", "4", "5"), "The type of network access point."),
}));

/** Actor involved in the event. */
export type AuditEventAgent = R4.AuditEventAgent;
export const AuditEventAgent: FhirSchema<AuditEventAgent> = backbone("AuditEventAgent", "Actor involved in the event.", () => ({
  type: one(CodeableConcept, "How agent participated."),
  role: many(CodeableConcept, "Agent role in the event."),
  who: one(Reference, "Identifier of who. Refers to: PractitionerRole, Practitioner, Organization, Device, Patient, RelatedPerson."),
  altId: one(string, "Alternative User identity."),
  name: one(string, "Human friendly name for the agent."),
  requestor: required(one(boolean, "Whether user is initiator.")),
  location: one(Reference, "Where. Refers to: Location."),
  policy: many(uri, "Policy that authorized event."),
  media: one(Coding, "Type of media."),
  network: one(AuditEventAgentNetwork),
  purposeOfUse: many(CodeableConcept, "Reason given for this user."),
}));

/** Audit Event Reporter. */
export type AuditEventSource = R4.AuditEventSource;
export const AuditEventSource: FhirSchema<AuditEventSource> = backbone("AuditEventSource", "Audit Event Reporter.", () => ({
  site: one(string, "Logical source location within the enterprise."),
  observer: required(one(Reference, "The identity of source detecting the event. Refers to: PractitionerRole, Practitioner, Organization, Device, Patient, RelatedPerson.")),
  type: many(Coding, "The type of source where event originated."),
}));

/** Additional Information about the entity. */
export type AuditEventEntityDetail = R4.AuditEventEntityDetail;
export const AuditEventEntityDetail: FhirSchema<AuditEventEntityDetail> = backbone("AuditEventEntityDetail", "Additional Information about the entity.", () => ({
  type: required(one(string, "Name of the property.")),
  value: required(choice({ string, base64Binary }, "Property value.")),
}));

/** Data or objects used. */
export type AuditEventEntity = R4.AuditEventEntity;
export const AuditEventEntity: FhirSchema<AuditEventEntity> = backbone("AuditEventEntity", "Data or objects used.", () => ({
  what: one(Reference, "Specific instance of resource."),
  type: one(Coding, "Type of entity involved."),
  role: one(Coding, "What role the entity played."),
  lifecycle: one(Coding, "Life-cycle stage for the entity."),
  securityLabel: many(Coding, "Security labels on the entity."),
  name: one(string, "Descriptor for entity."),
  description: one(string, "Descriptive text."),
  query: one(base64Binary, "Query parameters."),
  detail: many(AuditEventEntityDetail),
}));

/** A record of an event made for purposes of maintaining a security log. */
export type AuditEvent = R4.AuditEvent;
export const AuditEvent: FhirSchema<AuditEvent> = domainResource("AuditEvent", "A record of an event made for purposes of maintaining a security log.", () => ({
  type: required(one(Coding, "Type/identifier of event.")),
  subtype: many(Coding, "More specific type/id for the event."),
  action: one(listedCode("C", "R", "U", "D", "E"), "Type of action performed during the event."),
  period: one(Period, "When the activity occurred."),
  recorded: required(one(instant, "Time when the event was recorded.")),
  outcome: one(listedCode("0", "4", "8", "12"), "Whether the event succeeded or failed."),
  outcomeDesc: one(string, "Description of the event outcome."),
  purposeOfEvent: many(CodeableConcept, "The purposeOfUse of the event."),
  agent: required(many(AuditEventAgent)),
  source: required(one(AuditEventSource)),
  entity: many(AuditEventEntity),
}));

