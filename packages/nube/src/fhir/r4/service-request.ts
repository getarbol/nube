// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  Identifier,
  Period,
  Quantity,
  Range,
  Ratio,
  Reference,
  Timing,
} from './datatypes';

/** A record of a request for service such as diagnostic investigations, treatments, or operations to be performed. */
export interface ServiceRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ServiceRequest';
  /** Identifiers assigned to this order. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** What request fulfills. Refers to: CarePlan, ServiceRequest, MedicationRequest. */
  basedOn?: Reference[];
  /** What request replaces. Refers to: ServiceRequest. */
  replaces?: Reference[];
  /** Composite Request ID. */
  requisition?: Identifier;
  /** The status of the order. */
  status: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed' | 'entered-in-error' | 'unknown';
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
  /** Classification of service. */
  category?: CodeableConcept[];
  /** Indicates how quickly the ServiceRequest should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** True if service/procedure should not be performed. */
  doNotPerform?: boolean;
  /** The id and the extensions of doNotPerform. */
  _doNotPerform?: Element;
  /** What is being requested/ordered. */
  code?: CodeableConcept;
  /** Additional order information. */
  orderDetail?: CodeableConcept[];
  /** Service amount. */
  quantityQuantity?: Quantity;
  /** Service amount. */
  quantityRatio?: Ratio;
  /** Service amount. */
  quantityRange?: Range;
  /** Individual or Entity the service is ordered for. Refers to: Patient, Group, Location, Device. */
  subject: Reference;
  /** Encounter in which the request was created. Refers to: Encounter. */
  encounter?: Reference;
  /** When service should occur. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When service should occur. */
  occurrencePeriod?: Period;
  /** When service should occur. */
  occurrenceTiming?: Timing;
  /** Preconditions for service. */
  asNeededBoolean?: boolean;
  /** The id and the extensions of asNeededBoolean. */
  _asNeededBoolean?: Element;
  /** Preconditions for service. */
  asNeededCodeableConcept?: CodeableConcept;
  /** Date request signed. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Who/what is requesting service. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device. */
  requester?: Reference;
  /** Performer role. */
  performerType?: CodeableConcept;
  /** Requested performer. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson. */
  performer?: Reference[];
  /** Requested location. */
  locationCode?: CodeableConcept[];
  /** Requested location. Refers to: Location. */
  locationReference?: Reference[];
  /** Explanation/Justification for procedure or service. */
  reasonCode?: CodeableConcept[];
  /** Explanation/Justification for service or service. Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Associated insurance coverage. Refers to: Coverage, ClaimResponse. */
  insurance?: Reference[];
  /** Additional clinical information. */
  supportingInfo?: Reference[];
  /** Procedure Samples. Refers to: Specimen. */
  specimen?: Reference[];
  /** Location on Body. */
  bodySite?: CodeableConcept[];
  /** Comments. */
  note?: Annotation[];
  /** Patient or consumer-oriented instructions. */
  patientInstruction?: string;
  /** The id and the extensions of patientInstruction. */
  _patientInstruction?: Element;
  /** Request provenance. Refers to: Provenance. */
  relevantHistory?: Reference[];
}
/** A record of a request for service such as diagnostic investigations, treatments, or operations to be performed. */
export const ServiceRequest: FhirSchema<ServiceRequest> = domainResource(
  'ServiceRequest',
  'A record of a request for service such as diagnostic investigations, treatments, or operations to be performed.',
  () => ({
    identifier: many(Identifier, 'Identifiers assigned to this order.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: ActivityDefinition, PlanDefinition.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(
      Reference,
      'What request fulfills. Refers to: CarePlan, ServiceRequest, MedicationRequest.'
    ),
    replaces: many(Reference, 'What request replaces. Refers to: ServiceRequest.'),
    requisition: one(Identifier, 'Composite Request ID.'),
    status: one(
      oneOf('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'),
      'The status of the order.'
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
    category: many(CodeableConcept, 'Classification of service.'),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the ServiceRequest should be addressed with respect to other requests.'
    ),
    doNotPerform: one(boolean, 'True if service/procedure should not be performed.'),
    code: one(CodeableConcept, 'What is being requested/ordered.'),
    orderDetail: many(CodeableConcept, 'Additional order information.'),
    quantityQuantity: one(Quantity, 'Service amount.'),
    quantityRatio: one(Ratio, 'Service amount.'),
    quantityRange: one(Range, 'Service amount.'),
    subject: one(
      Reference,
      'Individual or Entity the service is ordered for. Refers to: Patient, Group, Location, Device.'
    ),
    encounter: one(Reference, 'Encounter in which the request was created. Refers to: Encounter.'),
    occurrenceDateTime: one(dateTime, 'When service should occur.'),
    occurrencePeriod: one(Period, 'When service should occur.'),
    occurrenceTiming: one(Timing, 'When service should occur.'),
    asNeededBoolean: one(boolean, 'Preconditions for service.'),
    asNeededCodeableConcept: one(CodeableConcept, 'Preconditions for service.'),
    authoredOn: one(dateTime, 'Date request signed.'),
    requester: one(
      Reference,
      'Who/what is requesting service. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device.'
    ),
    performerType: one(CodeableConcept, 'Performer role.'),
    performer: many(
      Reference,
      'Requested performer. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson.'
    ),
    locationCode: many(CodeableConcept, 'Requested location.'),
    locationReference: many(Reference, 'Requested location. Refers to: Location.'),
    reasonCode: many(CodeableConcept, 'Explanation/Justification for procedure or service.'),
    reasonReference: many(
      Reference,
      'Explanation/Justification for service or service. Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    insurance: many(Reference, 'Associated insurance coverage. Refers to: Coverage, ClaimResponse.'),
    supportingInfo: many(Reference, 'Additional clinical information.'),
    specimen: many(Reference, 'Procedure Samples. Refers to: Specimen.'),
    bodySite: many(CodeableConcept, 'Location on Body.'),
    note: many(Annotation, 'Comments.'),
    patientInstruction: one(string, 'Patient or consumer-oriented instructions.'),
    relevantHistory: many(Reference, 'Request provenance. Refers to: Provenance.'),
  }),
  {
    required: ['status', 'intent', 'subject'],
    choices: {
      'quantity[x]': ['quantityQuantity', 'quantityRatio', 'quantityRange'],
      'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod', 'occurrenceTiming'],
      'asNeeded[x]': ['asNeededBoolean', 'asNeededCodeableConcept'],
    },
  }
);
