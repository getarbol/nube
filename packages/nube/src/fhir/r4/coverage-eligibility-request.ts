// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Supporting information. */
export interface CoverageEligibilityRequestSupportingInfo extends BackboneElement {
  /** Information instance identifier. */
  sequence: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Data to be provided. */
  information: Reference;
  /** Applies to all items. */
  appliesToAll?: boolean;
  /** The id and the extensions of appliesToAll. */
  _appliesToAll?: Element;
}
/** Supporting information. */
export const CoverageEligibilityRequestSupportingInfo: FhirSchema<CoverageEligibilityRequestSupportingInfo> =
  backbone(
    'CoverageEligibilityRequestSupportingInfo',
    'Supporting information.',
    () => ({
      sequence: one(positiveInt, 'Information instance identifier.'),
      information: one(Reference, 'Data to be provided.'),
      appliesToAll: one(boolean, 'Applies to all items.'),
    }),
    { required: ['sequence', 'information'] }
  );

/** Patient insurance information. */
export interface CoverageEligibilityRequestInsurance extends BackboneElement {
  /** Applicable coverage. */
  focal?: boolean;
  /** The id and the extensions of focal. */
  _focal?: Element;
  /** Insurance information. Refers to: Coverage. */
  coverage: Reference;
  /** Additional provider contract number. */
  businessArrangement?: string;
  /** The id and the extensions of businessArrangement. */
  _businessArrangement?: Element;
}
/** Patient insurance information. */
export const CoverageEligibilityRequestInsurance: FhirSchema<CoverageEligibilityRequestInsurance> = backbone(
  'CoverageEligibilityRequestInsurance',
  'Patient insurance information.',
  () => ({
    focal: one(boolean, 'Applicable coverage.'),
    coverage: one(Reference, 'Insurance information. Refers to: Coverage.'),
    businessArrangement: one(string, 'Additional provider contract number.'),
  }),
  { required: ['coverage'] }
);

/** Applicable diagnosis. */
export interface CoverageEligibilityRequestItemDiagnosis extends BackboneElement {
  /** Nature of illness or problem. Refers to: Condition. */
  diagnosisCodeableConcept?: CodeableConcept;
  /** Nature of illness or problem. Refers to: Condition. */
  diagnosisReference?: Reference;
}
/** Applicable diagnosis. */
export const CoverageEligibilityRequestItemDiagnosis: FhirSchema<CoverageEligibilityRequestItemDiagnosis> =
  backbone(
    'CoverageEligibilityRequestItemDiagnosis',
    'Applicable diagnosis.',
    () => ({
      diagnosisCodeableConcept: one(CodeableConcept, 'Nature of illness or problem. Refers to: Condition.'),
      diagnosisReference: one(Reference, 'Nature of illness or problem. Refers to: Condition.'),
    }),
    { choices: { 'diagnosis[x]': ['diagnosisCodeableConcept', 'diagnosisReference'] } }
  );

/** Item to be evaluated for eligibiity. */
export interface CoverageEligibilityRequestItem extends BackboneElement {
  /** Applicable exception or supporting information. */
  supportingInfoSequence?: number[];
  /** The id and the extensions of supportingInfoSequence. */
  _supportingInfoSequence?: (Element | null)[];
  /** Benefit classification. */
  category?: CodeableConcept;
  /** Billing, service, product, or drug code. */
  productOrService?: CodeableConcept;
  /** Product or service billing modifiers. */
  modifier?: CodeableConcept[];
  /** Perfoming practitioner. Refers to: Practitioner, PractitionerRole. */
  provider?: Reference;
  /** Count of products or services. */
  quantity?: Quantity;
  /** Fee, charge or cost per item. */
  unitPrice?: Money;
  /** Servicing facility. Refers to: Location, Organization. */
  facility?: Reference;
  /** Applicable diagnosis. */
  diagnosis?: CoverageEligibilityRequestItemDiagnosis[];
  /** Product or service details. */
  detail?: Reference[];
}
/** Item to be evaluated for eligibiity. */
export const CoverageEligibilityRequestItem: FhirSchema<CoverageEligibilityRequestItem> = backbone(
  'CoverageEligibilityRequestItem',
  'Item to be evaluated for eligibiity.',
  () => ({
    supportingInfoSequence: many(positiveInt, 'Applicable exception or supporting information.'),
    category: one(CodeableConcept, 'Benefit classification.'),
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Product or service billing modifiers.'),
    provider: one(Reference, 'Perfoming practitioner. Refers to: Practitioner, PractitionerRole.'),
    quantity: one(Quantity, 'Count of products or services.'),
    unitPrice: one(Money, 'Fee, charge or cost per item.'),
    facility: one(Reference, 'Servicing facility. Refers to: Location, Organization.'),
    diagnosis: many(CoverageEligibilityRequestItemDiagnosis, 'Applicable diagnosis.'),
    detail: many(Reference, 'Product or service details.'),
  })
);

/** The CoverageEligibilityRequest provides patient and insurance coverage information to an insurer for them to respond, in the form of an CoverageEligibilityResponse, with information regarding whether the stated coverage is valid and in-force and optionally to provide the insurance details of the policy. */
export interface CoverageEligibilityRequest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CoverageEligibilityRequest';
  /** Business Identifier for coverage eligiblity request. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Desired processing priority. */
  priority?: CodeableConcept;
  /** Code to specify whether requesting: prior authorization requirements for some service categories or billing codes; benefits for coverages specified or discovered; discovery and return of coverages for the patient; and/or validation that the specified coverage is in-force at the date/period specified or 'now' if not specified. */
  purpose: ('auth-requirements' | 'benefits' | 'discovery' | 'validation')[];
  /** The id and the extensions of purpose. */
  _purpose?: (Element | null)[];
  /** Intended recipient of products and services. Refers to: Patient. */
  patient: Reference;
  /** Estimated date or dates of service. */
  servicedDate?: string;
  /** The id and the extensions of servicedDate. */
  _servicedDate?: Element;
  /** Estimated date or dates of service. */
  servicedPeriod?: Period;
  /** Creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Author. Refers to: Practitioner, PractitionerRole. */
  enterer?: Reference;
  /** Party responsible for the request. Refers to: Practitioner, PractitionerRole, Organization. */
  provider?: Reference;
  /** Coverage issuer. Refers to: Organization. */
  insurer: Reference;
  /** Servicing facility. Refers to: Location. */
  facility?: Reference;
  /** Supporting information. */
  supportingInfo?: CoverageEligibilityRequestSupportingInfo[];
  /** Patient insurance information. */
  insurance?: CoverageEligibilityRequestInsurance[];
  /** Item to be evaluated for eligibiity. */
  item?: CoverageEligibilityRequestItem[];
}
/** The CoverageEligibilityRequest provides patient and insurance coverage information to an insurer for them to respond, in the form of an CoverageEligibilityResponse, with information regarding whether the stated coverage is valid and in-force and optionally to provide the insurance details of the policy. */
export const CoverageEligibilityRequest: FhirSchema<CoverageEligibilityRequest> = domainResource(
  'CoverageEligibilityRequest',
  'The CoverageEligibilityRequest provides patient and insurance coverage information to an insurer for them to respond, in the form of an CoverageEligibilityResponse, with information regarding whether the stated coverage is valid and in-force and optionally to provide the insurance details of the policy.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for coverage eligiblity request.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    priority: one(CodeableConcept, 'Desired processing priority.'),
    purpose: many(
      oneOf('auth-requirements', 'benefits', 'discovery', 'validation'),
      "Code to specify whether requesting: prior authorization requirements for some service categories or billing codes; benefits for coverages specified or discovered; discovery and return of coverages for the patient; and/or validation that the specified coverage is in-force at the date/period specified or 'now' if not specified."
    ),
    patient: one(Reference, 'Intended recipient of products and services. Refers to: Patient.'),
    servicedDate: one(date, 'Estimated date or dates of service.'),
    servicedPeriod: one(Period, 'Estimated date or dates of service.'),
    created: one(dateTime, 'Creation date.'),
    enterer: one(Reference, 'Author. Refers to: Practitioner, PractitionerRole.'),
    provider: one(
      Reference,
      'Party responsible for the request. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    insurer: one(Reference, 'Coverage issuer. Refers to: Organization.'),
    facility: one(Reference, 'Servicing facility. Refers to: Location.'),
    supportingInfo: many(CoverageEligibilityRequestSupportingInfo, 'Supporting information.'),
    insurance: many(CoverageEligibilityRequestInsurance, 'Patient insurance information.'),
    item: many(CoverageEligibilityRequestItem, 'Item to be evaluated for eligibiity.'),
  }),
  {
    required: ['status', 'purpose', 'patient', 'created', 'insurer'],
    choices: { 'serviced[x]': ['servicedDate', 'servicedPeriod'] },
  }
);
