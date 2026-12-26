// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, instant, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Logical network location for application activity. */
export interface AuditEventAgentNetwork extends BackboneElement {
  /** Identifier for the network access point of the user device. */
  address?: string;
  /** The id and the extensions of address. */
  _address?: Element;
  /** The type of network access point. */
  type?: '1' | '2' | '3' | '4' | '5';
  /** The id and the extensions of type. */
  _type?: Element;
}
/** Logical network location for application activity. */
export const AuditEventAgentNetwork: FhirSchema<AuditEventAgentNetwork> = backbone(
  'AuditEventAgentNetwork',
  'Logical network location for application activity.',
  () => ({
    address: one(string, 'Identifier for the network access point of the user device.'),
    type: one(oneOf('1', '2', '3', '4', '5'), 'The type of network access point.'),
  })
);

/** Actor involved in the event. */
export interface AuditEventAgent extends BackboneElement {
  /** How agent participated. */
  type?: CodeableConcept;
  /** Agent role in the event. */
  role?: CodeableConcept[];
  /** Identifier of who. Refers to: PractitionerRole, Practitioner, Organization, Device, Patient, RelatedPerson. */
  who?: Reference;
  /** Alternative User identity. */
  altId?: string;
  /** The id and the extensions of altId. */
  _altId?: Element;
  /** Human friendly name for the agent. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Whether user is initiator. */
  requestor: boolean;
  /** The id and the extensions of requestor. */
  _requestor?: Element;
  /** Where. Refers to: Location. */
  location?: Reference;
  /** Policy that authorized event. */
  policy?: string[];
  /** The id and the extensions of policy. */
  _policy?: (Element | null)[];
  /** Type of media. */
  media?: Coding;
  /** Logical network location for application activity. */
  network?: AuditEventAgentNetwork;
  /** Reason given for this user. */
  purposeOfUse?: CodeableConcept[];
}
/** Actor involved in the event. */
export const AuditEventAgent: FhirSchema<AuditEventAgent> = backbone(
  'AuditEventAgent',
  'Actor involved in the event.',
  () => ({
    type: one(CodeableConcept, 'How agent participated.'),
    role: many(CodeableConcept, 'Agent role in the event.'),
    who: one(
      Reference,
      'Identifier of who. Refers to: PractitionerRole, Practitioner, Organization, Device, Patient, RelatedPerson.'
    ),
    altId: one(string, 'Alternative User identity.'),
    name: one(string, 'Human friendly name for the agent.'),
    requestor: one(boolean, 'Whether user is initiator.'),
    location: one(Reference, 'Where. Refers to: Location.'),
    policy: many(uri, 'Policy that authorized event.'),
    media: one(Coding, 'Type of media.'),
    network: one(AuditEventAgentNetwork, 'Logical network location for application activity.'),
    purposeOfUse: many(CodeableConcept, 'Reason given for this user.'),
  }),
  { required: ['requestor'] }
);

/** Audit Event Reporter. */
export interface AuditEventSource extends BackboneElement {
  /** Logical source location within the enterprise. */
  site?: string;
  /** The id and the extensions of site. */
  _site?: Element;
  /** The identity of source detecting the event. Refers to: PractitionerRole, Practitioner, Organization, Device, Patient, RelatedPerson. */
  observer: Reference;
  /** The type of source where event originated. */
  type?: Coding[];
}
/** Audit Event Reporter. */
export const AuditEventSource: FhirSchema<AuditEventSource> = backbone(
  'AuditEventSource',
  'Audit Event Reporter.',
  () => ({
    site: one(string, 'Logical source location within the enterprise.'),
    observer: one(
      Reference,
      'The identity of source detecting the event. Refers to: PractitionerRole, Practitioner, Organization, Device, Patient, RelatedPerson.'
    ),
    type: many(Coding, 'The type of source where event originated.'),
  }),
  { required: ['observer'] }
);

/** Additional Information about the entity. */
export interface AuditEventEntityDetail extends BackboneElement {
  /** Name of the property. */
  type: string;
  /** The id and the extensions of type. */
  _type?: Element;
  /** Property value. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Property value. */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
}
/** Additional Information about the entity. */
export const AuditEventEntityDetail: FhirSchema<AuditEventEntityDetail> = backbone(
  'AuditEventEntityDetail',
  'Additional Information about the entity.',
  () => ({
    type: one(string, 'Name of the property.'),
    valueString: one(string, 'Property value.'),
    valueBase64Binary: one(base64Binary, 'Property value.'),
  }),
  { required: ['type'], requiredChoices: { 'value[x]': ['valueString', 'valueBase64Binary'] } }
);

/** Data or objects used. */
export interface AuditEventEntity extends BackboneElement {
  /** Specific instance of resource. */
  what?: Reference;
  /** Type of entity involved. */
  type?: Coding;
  /** What role the entity played. */
  role?: Coding;
  /** Life-cycle stage for the entity. */
  lifecycle?: Coding;
  /** Security labels on the entity. */
  securityLabel?: Coding[];
  /** Descriptor for entity. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Descriptive text. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Query parameters. */
  query?: string;
  /** The id and the extensions of query. */
  _query?: Element;
  /** Additional Information about the entity. */
  detail?: AuditEventEntityDetail[];
}
/** Data or objects used. */
export const AuditEventEntity: FhirSchema<AuditEventEntity> = backbone(
  'AuditEventEntity',
  'Data or objects used.',
  () => ({
    what: one(Reference, 'Specific instance of resource.'),
    type: one(Coding, 'Type of entity involved.'),
    role: one(Coding, 'What role the entity played.'),
    lifecycle: one(Coding, 'Life-cycle stage for the entity.'),
    securityLabel: many(Coding, 'Security labels on the entity.'),
    name: one(string, 'Descriptor for entity.'),
    description: one(string, 'Descriptive text.'),
    query: one(base64Binary, 'Query parameters.'),
    detail: many(AuditEventEntityDetail, 'Additional Information about the entity.'),
  })
);

/** A record of an event made for purposes of maintaining a security log. */
export interface AuditEvent extends DomainResource {
  /** Which resource it is. */
  resourceType: 'AuditEvent';
  /** Type/identifier of event. */
  type: Coding;
  /** More specific type/id for the event. */
  subtype?: Coding[];
  /** Type of action performed during the event. */
  action?: 'C' | 'R' | 'U' | 'D' | 'E';
  /** The id and the extensions of action. */
  _action?: Element;
  /** When the activity occurred. */
  period?: Period;
  /** Time when the event was recorded. */
  recorded: string;
  /** The id and the extensions of recorded. */
  _recorded?: Element;
  /** Whether the event succeeded or failed. */
  outcome?: '0' | '4' | '8' | '12';
  /** The id and the extensions of outcome. */
  _outcome?: Element;
  /** Description of the event outcome. */
  outcomeDesc?: string;
  /** The id and the extensions of outcomeDesc. */
  _outcomeDesc?: Element;
  /** The purposeOfUse of the event. */
  purposeOfEvent?: CodeableConcept[];
  /** Actor involved in the event. */
  agent: AuditEventAgent[];
  /** Audit Event Reporter. */
  source: AuditEventSource;
  /** Data or objects used. */
  entity?: AuditEventEntity[];
}
/** A record of an event made for purposes of maintaining a security log. */
export const AuditEvent: FhirSchema<AuditEvent> = domainResource(
  'AuditEvent',
  'A record of an event made for purposes of maintaining a security log.',
  () => ({
    type: one(Coding, 'Type/identifier of event.'),
    subtype: many(Coding, 'More specific type/id for the event.'),
    action: one(oneOf('C', 'R', 'U', 'D', 'E'), 'Type of action performed during the event.'),
    period: one(Period, 'When the activity occurred.'),
    recorded: one(instant, 'Time when the event was recorded.'),
    outcome: one(oneOf('0', '4', '8', '12'), 'Whether the event succeeded or failed.'),
    outcomeDesc: one(string, 'Description of the event outcome.'),
    purposeOfEvent: many(CodeableConcept, 'The purposeOfUse of the event.'),
    agent: many(AuditEventAgent, 'Actor involved in the event.'),
    source: one(AuditEventSource, 'Audit Event Reporter.'),
    entity: many(AuditEventEntity, 'Data or objects used.'),
  }),
  { required: ['type', 'recorded', 'agent', 'source'] }
);
