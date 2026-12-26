// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Range, Reference, Timing } from './datatypes';
import type { BackboneElement } from './extension';

/** Ordered item details. */
export interface SupplyRequestParameter extends BackboneElement {
  /** Item detail. */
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
/** Ordered item details. */
export const SupplyRequestParameter: FhirSchema<SupplyRequestParameter> = backbone(
  'SupplyRequestParameter',
  'Ordered item details.',
  () => ({
    code: one(CodeableConcept, 'Item detail.'),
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

/** A record of a request for a medication, substance or device used in the healthcare setting. */
export interface SupplyRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SupplyRequest';
  /** Business Identifier for SupplyRequest. */
  identifier?: Identifier[];
  /** Status of the supply request. */
  status?: 'draft' | 'active' | 'suspended' | 'cancelled' | 'completed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The kind of supply (central, non-stock, etc.). */
  category?: CodeableConcept;
  /** Indicates how quickly this SupplyRequest should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** Medication, Substance, or Device requested to be supplied. Refers to: Medication, Substance, Device. */
  itemCodeableConcept?: CodeableConcept;
  /** Medication, Substance, or Device requested to be supplied. Refers to: Medication, Substance, Device. */
  itemReference?: Reference;
  /** The requested amount of the item indicated. */
  quantity: Quantity;
  /** Ordered item details. */
  parameter?: SupplyRequestParameter[];
  /** When the request should be fulfilled. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When the request should be fulfilled. */
  occurrencePeriod?: Period;
  /** When the request should be fulfilled. */
  occurrenceTiming?: Timing;
  /** When the request was made. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Individual making the request. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device. */
  requester?: Reference;
  /** Who is intended to fulfill the request. Refers to: Organization, HealthcareService. */
  supplier?: Reference[];
  /** The reason why the supply item was requested. */
  reasonCode?: CodeableConcept[];
  /** The reason why the supply item was requested. Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** The origin of the supply. Refers to: Organization, Location. */
  deliverFrom?: Reference;
  /** The destination of the supply. Refers to: Organization, Location, Patient. */
  deliverTo?: Reference;
}
/** A record of a request for a medication, substance or device used in the healthcare setting. */
export const SupplyRequest: FhirSchema<SupplyRequest> = domainResource(
  'SupplyRequest',
  'A record of a request for a medication, substance or device used in the healthcare setting.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for SupplyRequest.'),
    status: one(
      oneOf('draft', 'active', 'suspended', 'cancelled', 'completed', 'entered-in-error', 'unknown'),
      'Status of the supply request.'
    ),
    category: one(CodeableConcept, 'The kind of supply (central, non-stock, etc.).'),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly this SupplyRequest should be addressed with respect to other requests.'
    ),
    itemCodeableConcept: one(
      CodeableConcept,
      'Medication, Substance, or Device requested to be supplied. Refers to: Medication, Substance, Device.'
    ),
    itemReference: one(
      Reference,
      'Medication, Substance, or Device requested to be supplied. Refers to: Medication, Substance, Device.'
    ),
    quantity: one(Quantity, 'The requested amount of the item indicated.'),
    parameter: many(SupplyRequestParameter, 'Ordered item details.'),
    occurrenceDateTime: one(dateTime, 'When the request should be fulfilled.'),
    occurrencePeriod: one(Period, 'When the request should be fulfilled.'),
    occurrenceTiming: one(Timing, 'When the request should be fulfilled.'),
    authoredOn: one(dateTime, 'When the request was made.'),
    requester: one(
      Reference,
      'Individual making the request. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device.'
    ),
    supplier: many(
      Reference,
      'Who is intended to fulfill the request. Refers to: Organization, HealthcareService.'
    ),
    reasonCode: many(CodeableConcept, 'The reason why the supply item was requested.'),
    reasonReference: many(
      Reference,
      'The reason why the supply item was requested. Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    deliverFrom: one(Reference, 'The origin of the supply. Refers to: Organization, Location.'),
    deliverTo: one(Reference, 'The destination of the supply. Refers to: Organization, Location, Patient.'),
  }),
  {
    required: ['quantity'],
    choices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod', 'occurrenceTiming'] },
    requiredChoices: { 'item[x]': ['itemCodeableConcept', 'itemReference'] },
  }
);
