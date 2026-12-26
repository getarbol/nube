// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, one, oneOf, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  Identifier,
  Period,
  Quantity,
  Range,
  Reference,
  Timing,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Device details. */
export interface DeviceRequestParameter extends BackboneElement {
  /** Device detail. */
  code?: CodeableConcept;
  /** Value of detail. */
  valueCodeableConcept?: CodeableConcept;
  /** Value of detail. */
  valueQuantity?: Quantity;
  /** Value of detail. */
  valueRange?: Range;
  /** Value of detail. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
}
/** Device details. */
export const DeviceRequestParameter: FhirSchema<DeviceRequestParameter> = backbone(
  'DeviceRequestParameter',
  'Device details.',
  () => ({
    code: one(CodeableConcept, 'Device detail.'),
    valueCodeableConcept: one(CodeableConcept, 'Value of detail.'),
    valueQuantity: one(Quantity, 'Value of detail.'),
    valueRange: one(Range, 'Value of detail.'),
    valueBoolean: one(boolean, 'Value of detail.'),
  }),
  {
    choices: {
      'value[x]': ['valueCodeableConcept', 'valueQuantity', 'valueRange', 'valueBoolean'],
    },
  }
);

/** Represents a request for a patient to employ a medical device. */
export interface DeviceRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'DeviceRequest';
  /** External Request identifier. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** What request fulfills. */
  basedOn?: Reference[];
  /** What request replaces. */
  priorRequest?: Reference[];
  /** Identifier of composite request. */
  groupIdentifier?: Identifier;
  /** The status of the request. */
  status?: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Whether the request is a proposal, plan, an original order or a reflex order. */
  intent:
    | 'proposal'
    | 'plan'
    | 'directive'
    | 'order'
    | 'original-order'
    | 'reflex-order'
    | 'filler-order'
    | 'instance-order'
    | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** Indicates how quickly the {{title}} should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** Device requested. Refers to: Device. */
  codeReference?: Reference;
  /** Device requested. Refers to: Device. */
  codeCodeableConcept?: CodeableConcept;
  /** Device details. */
  parameter?: DeviceRequestParameter[];
  /** Focus of request. Refers to: Patient, Group, Location, Device. */
  subject: Reference;
  /** Encounter motivating request. Refers to: Encounter. */
  encounter?: Reference;
  /** Desired time or schedule for use. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** Desired time or schedule for use. */
  occurrencePeriod?: Period;
  /** Desired time or schedule for use. */
  occurrenceTiming?: Timing;
  /** When recorded. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Who/what is requesting diagnostics. Refers to: Device, Practitioner, PractitionerRole, Organization. */
  requester?: Reference;
  /** Filler role. */
  performerType?: CodeableConcept;
  /** Requested Filler. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson. */
  performer?: Reference;
  /** Coded Reason for request. */
  reasonCode?: CodeableConcept[];
  /** Linked Reason for request. Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Associated insurance coverage. Refers to: Coverage, ClaimResponse. */
  insurance?: Reference[];
  /** Additional clinical information. */
  supportingInfo?: Reference[];
  /** Notes or comments. */
  note?: Annotation[];
  /** Request provenance. Refers to: Provenance. */
  relevantHistory?: Reference[];
}
/** Represents a request for a patient to employ a medical device. */
export const DeviceRequest: FhirSchema<DeviceRequest> = domainResource(
  'DeviceRequest',
  'Represents a request for a patient to employ a medical device.',
  () => ({
    identifier: many(Identifier, 'External Request identifier.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(Reference, 'What request fulfills.'),
    priorRequest: many(Reference, 'What request replaces.'),
    groupIdentifier: one(Identifier, 'Identifier of composite request.'),
    status: one(
      oneOf('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'),
      'The status of the request.'
    ),
    intent: one(
      oneOf(
        'proposal',
        'plan',
        'directive',
        'order',
        'original-order',
        'reflex-order',
        'filler-order',
        'instance-order',
        'option'
      ),
      'Whether the request is a proposal, plan, an original order or a reflex order.'
    ),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the {{title}} should be addressed with respect to other requests.'
    ),
    codeReference: one(Reference, 'Device requested. Refers to: Device.'),
    codeCodeableConcept: one(CodeableConcept, 'Device requested. Refers to: Device.'),
    parameter: many(DeviceRequestParameter, 'Device details.'),
    subject: one(Reference, 'Focus of request. Refers to: Patient, Group, Location, Device.'),
    encounter: one(Reference, 'Encounter motivating request. Refers to: Encounter.'),
    occurrenceDateTime: one(dateTime, 'Desired time or schedule for use.'),
    occurrencePeriod: one(Period, 'Desired time or schedule for use.'),
    occurrenceTiming: one(Timing, 'Desired time or schedule for use.'),
    authoredOn: one(dateTime, 'When recorded.'),
    requester: one(
      Reference,
      'Who/what is requesting diagnostics. Refers to: Device, Practitioner, PractitionerRole, Organization.'
    ),
    performerType: one(CodeableConcept, 'Filler role.'),
    performer: one(
      Reference,
      'Requested Filler. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson.'
    ),
    reasonCode: many(CodeableConcept, 'Coded Reason for request.'),
    reasonReference: many(
      Reference,
      'Linked Reason for request. Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    insurance: many(Reference, 'Associated insurance coverage. Refers to: Coverage, ClaimResponse.'),
    supportingInfo: many(Reference, 'Additional clinical information.'),
    note: many(Annotation, 'Notes or comments.'),
    relevantHistory: many(Reference, 'Request provenance. Refers to: Provenance.'),
  }),
  {
    required: ['intent', 'subject'],
    choices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod', 'occurrenceTiming'] },
    requiredChoices: { 'code[x]': ['codeReference', 'codeCodeableConcept'] },
  }
);
