// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, one, oneOf, string, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Benefit Summary. */
export interface CoverageEligibilityResponseInsuranceItemBenefit extends BackboneElement {
  /** Benefit classification. */
  type: CodeableConcept;
  /** Benefits allowed. */
  allowedUnsignedInt?: number;
  /** The id and the extensions of allowedUnsignedInt. */
  _allowedUnsignedInt?: Element;
  /** Benefits allowed. */
  allowedString?: string;
  /** The id and the extensions of allowedString. */
  _allowedString?: Element;
  /** Benefits allowed. */
  allowedMoney?: Money;
  /** Benefits used. */
  usedUnsignedInt?: number;
  /** The id and the extensions of usedUnsignedInt. */
  _usedUnsignedInt?: Element;
  /** Benefits used. */
  usedString?: string;
  /** The id and the extensions of usedString. */
  _usedString?: Element;
  /** Benefits used. */
  usedMoney?: Money;
}
/** Benefit Summary. */
export const CoverageEligibilityResponseInsuranceItemBenefit: FhirSchema<CoverageEligibilityResponseInsuranceItemBenefit> =
  backbone(
    'CoverageEligibilityResponseInsuranceItemBenefit',
    'Benefit Summary.',
    () => ({
      type: one(CodeableConcept, 'Benefit classification.'),
      allowedUnsignedInt: one(unsignedInt, 'Benefits allowed.'),
      allowedString: one(string, 'Benefits allowed.'),
      allowedMoney: one(Money, 'Benefits allowed.'),
      usedUnsignedInt: one(unsignedInt, 'Benefits used.'),
      usedString: one(string, 'Benefits used.'),
      usedMoney: one(Money, 'Benefits used.'),
    }),
    {
      required: ['type'],
      choices: {
        'allowed[x]': ['allowedUnsignedInt', 'allowedString', 'allowedMoney'],
        'used[x]': ['usedUnsignedInt', 'usedString', 'usedMoney'],
      },
    }
  );

/** Benefits and authorization details. */
export interface CoverageEligibilityResponseInsuranceItem extends BackboneElement {
  /** Benefit classification. */
  category?: CodeableConcept;
  /** Billing, service, product, or drug code. */
  productOrService?: CodeableConcept;
  /** Product or service billing modifiers. */
  modifier?: CodeableConcept[];
  /** Performing practitioner. Refers to: Practitioner, PractitionerRole. */
  provider?: Reference;
  /** Excluded from the plan. */
  excluded?: boolean;
  /** The id and the extensions of excluded. */
  _excluded?: Element;
  /** Short name for the benefit. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Description of the benefit or services covered. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** In or out of network. */
  network?: CodeableConcept;
  /** Individual or family. */
  unit?: CodeableConcept;
  /** Annual or lifetime. */
  term?: CodeableConcept;
  /** Benefit Summary. */
  benefit?: CoverageEligibilityResponseInsuranceItemBenefit[];
  /** Authorization required flag. */
  authorizationRequired?: boolean;
  /** The id and the extensions of authorizationRequired. */
  _authorizationRequired?: Element;
  /** Type of required supporting materials. */
  authorizationSupporting?: CodeableConcept[];
  /** Preauthorization requirements endpoint. */
  authorizationUrl?: string;
  /** The id and the extensions of authorizationUrl. */
  _authorizationUrl?: Element;
}
/** Benefits and authorization details. */
export const CoverageEligibilityResponseInsuranceItem: FhirSchema<CoverageEligibilityResponseInsuranceItem> =
  backbone('CoverageEligibilityResponseInsuranceItem', 'Benefits and authorization details.', () => ({
    category: one(CodeableConcept, 'Benefit classification.'),
    productOrService: one(CodeableConcept, 'Billing, service, product, or drug code.'),
    modifier: many(CodeableConcept, 'Product or service billing modifiers.'),
    provider: one(Reference, 'Performing practitioner. Refers to: Practitioner, PractitionerRole.'),
    excluded: one(boolean, 'Excluded from the plan.'),
    name: one(string, 'Short name for the benefit.'),
    description: one(string, 'Description of the benefit or services covered.'),
    network: one(CodeableConcept, 'In or out of network.'),
    unit: one(CodeableConcept, 'Individual or family.'),
    term: one(CodeableConcept, 'Annual or lifetime.'),
    benefit: many(CoverageEligibilityResponseInsuranceItemBenefit, 'Benefit Summary.'),
    authorizationRequired: one(boolean, 'Authorization required flag.'),
    authorizationSupporting: many(CodeableConcept, 'Type of required supporting materials.'),
    authorizationUrl: one(uri, 'Preauthorization requirements endpoint.'),
  }));

/** Patient insurance information. */
export interface CoverageEligibilityResponseInsurance extends BackboneElement {
  /** Insurance information. Refers to: Coverage. */
  coverage: Reference;
  /** Coverage inforce indicator. */
  inforce?: boolean;
  /** The id and the extensions of inforce. */
  _inforce?: Element;
  /** When the benefits are applicable. */
  benefitPeriod?: Period;
  /** Benefits and authorization details. */
  item?: CoverageEligibilityResponseInsuranceItem[];
}
/** Patient insurance information. */
export const CoverageEligibilityResponseInsurance: FhirSchema<CoverageEligibilityResponseInsurance> =
  backbone(
    'CoverageEligibilityResponseInsurance',
    'Patient insurance information.',
    () => ({
      coverage: one(Reference, 'Insurance information. Refers to: Coverage.'),
      inforce: one(boolean, 'Coverage inforce indicator.'),
      benefitPeriod: one(Period, 'When the benefits are applicable.'),
      item: many(CoverageEligibilityResponseInsuranceItem, 'Benefits and authorization details.'),
    }),
    { required: ['coverage'] }
  );

/** Processing errors. */
export interface CoverageEligibilityResponseError extends BackboneElement {
  /** Error code detailing processing issues. */
  code: CodeableConcept;
}
/** Processing errors. */
export const CoverageEligibilityResponseError: FhirSchema<CoverageEligibilityResponseError> = backbone(
  'CoverageEligibilityResponseError',
  'Processing errors.',
  () => ({
    code: one(CodeableConcept, 'Error code detailing processing issues.'),
  }),
  { required: ['code'] }
);

/** This resource provides eligibility and plan details from the processing of an CoverageEligibilityRequest resource. */
export interface CoverageEligibilityResponse extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CoverageEligibilityResponse';
  /** Business Identifier for coverage eligiblity request. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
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
  /** Response creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Party responsible for the request. Refers to: Practitioner, PractitionerRole, Organization. */
  requestor?: Reference;
  /** Eligibility request reference. Refers to: CoverageEligibilityRequest. */
  request: Reference;
  /** The outcome of the request processing. */
  outcome: 'queued' | 'complete' | 'error' | 'partial';
  /** The id and the extensions of outcome. */
  _outcome?: Element;
  /** Disposition Message. */
  disposition?: string;
  /** The id and the extensions of disposition. */
  _disposition?: Element;
  /** Coverage issuer. Refers to: Organization. */
  insurer: Reference;
  /** Patient insurance information. */
  insurance?: CoverageEligibilityResponseInsurance[];
  /** Preauthorization reference. */
  preAuthRef?: string;
  /** The id and the extensions of preAuthRef. */
  _preAuthRef?: Element;
  /** Printed form identifier. */
  form?: CodeableConcept;
  /** Processing errors. */
  error?: CoverageEligibilityResponseError[];
}
/** This resource provides eligibility and plan details from the processing of an CoverageEligibilityRequest resource. */
export const CoverageEligibilityResponse: FhirSchema<CoverageEligibilityResponse> = domainResource(
  'CoverageEligibilityResponse',
  'This resource provides eligibility and plan details from the processing of an CoverageEligibilityRequest resource.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for coverage eligiblity request.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    purpose: many(
      oneOf('auth-requirements', 'benefits', 'discovery', 'validation'),
      "Code to specify whether requesting: prior authorization requirements for some service categories or billing codes; benefits for coverages specified or discovered; discovery and return of coverages for the patient; and/or validation that the specified coverage is in-force at the date/period specified or 'now' if not specified."
    ),
    patient: one(Reference, 'Intended recipient of products and services. Refers to: Patient.'),
    servicedDate: one(date, 'Estimated date or dates of service.'),
    servicedPeriod: one(Period, 'Estimated date or dates of service.'),
    created: one(dateTime, 'Response creation date.'),
    requestor: one(
      Reference,
      'Party responsible for the request. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    request: one(Reference, 'Eligibility request reference. Refers to: CoverageEligibilityRequest.'),
    outcome: one(oneOf('queued', 'complete', 'error', 'partial'), 'The outcome of the request processing.'),
    disposition: one(string, 'Disposition Message.'),
    insurer: one(Reference, 'Coverage issuer. Refers to: Organization.'),
    insurance: many(CoverageEligibilityResponseInsurance, 'Patient insurance information.'),
    preAuthRef: one(string, 'Preauthorization reference.'),
    form: one(CodeableConcept, 'Printed form identifier.'),
    error: many(CoverageEligibilityResponseError, 'Processing errors.'),
  }),
  {
    required: ['status', 'purpose', 'patient', 'created', 'request', 'outcome', 'insurer'],
    choices: { 'serviced[x]': ['servicedDate', 'servicedPeriod'] },
  }
);
