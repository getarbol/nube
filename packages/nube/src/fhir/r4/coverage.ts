// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Additional coverage classifications. */
export interface CoverageClass extends BackboneElement {
  /** Type of class such as 'group' or 'plan'. */
  type: CodeableConcept;
  /** Value associated with the type. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
  /** Human readable description of the type and value. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
}
/** Additional coverage classifications. */
export const CoverageClass: FhirSchema<CoverageClass> = backbone(
  'CoverageClass',
  'Additional coverage classifications.',
  () => ({
    type: one(CodeableConcept, "Type of class such as 'group' or 'plan'."),
    value: one(string, 'Value associated with the type.'),
    name: one(string, 'Human readable description of the type and value.'),
  }),
  { required: ['type', 'value'] }
);

/** Exceptions for patient payments. */
export interface CoverageCostToBeneficiaryException extends BackboneElement {
  /** Exception category. */
  type: CodeableConcept;
  /** The effective period of the exception. */
  period?: Period;
}
/** Exceptions for patient payments. */
export const CoverageCostToBeneficiaryException: FhirSchema<CoverageCostToBeneficiaryException> = backbone(
  'CoverageCostToBeneficiaryException',
  'Exceptions for patient payments.',
  () => ({
    type: one(CodeableConcept, 'Exception category.'),
    period: one(Period, 'The effective period of the exception.'),
  }),
  { required: ['type'] }
);

/** Patient payments for services/products. */
export interface CoverageCostToBeneficiary extends BackboneElement {
  /** Cost category. */
  type?: CodeableConcept;
  /** The amount or percentage due from the beneficiary. */
  valueQuantity?: Quantity;
  /** The amount or percentage due from the beneficiary. */
  valueMoney?: Money;
  /** Exceptions for patient payments. */
  exception?: CoverageCostToBeneficiaryException[];
}
/** Patient payments for services/products. */
export const CoverageCostToBeneficiary: FhirSchema<CoverageCostToBeneficiary> = backbone(
  'CoverageCostToBeneficiary',
  'Patient payments for services/products.',
  () => ({
    type: one(CodeableConcept, 'Cost category.'),
    valueQuantity: one(Quantity, 'The amount or percentage due from the beneficiary.'),
    valueMoney: one(Money, 'The amount or percentage due from the beneficiary.'),
    exception: many(CoverageCostToBeneficiaryException, 'Exceptions for patient payments.'),
  }),
  { requiredChoices: { 'value[x]': ['valueQuantity', 'valueMoney'] } }
);

/** Financial instrument which may be used to reimburse or pay for health care products and services. */
export interface Coverage extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Coverage';
  /** Business Identifier for the coverage. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Coverage category such as medical or accident. */
  type?: CodeableConcept;
  /** Owner of the policy. Refers to: Patient, RelatedPerson, Organization. */
  policyHolder?: Reference;
  /** Subscriber to the policy. Refers to: Patient, RelatedPerson. */
  subscriber?: Reference;
  /** ID assigned to the subscriber. */
  subscriberId?: string;
  /** The id and the extensions of subscriberId. */
  _subscriberId?: Element;
  /** Plan beneficiary. Refers to: Patient. */
  beneficiary: Reference;
  /** Dependent number. */
  dependent?: string;
  /** The id and the extensions of dependent. */
  _dependent?: Element;
  /** Beneficiary relationship to the subscriber. */
  relationship?: CodeableConcept;
  /** Coverage start and end dates. */
  period?: Period;
  /** Issuer of the policy. Refers to: Organization, Patient, RelatedPerson. */
  payor: Reference[];
  /** Additional coverage classifications. */
  class?: CoverageClass[];
  /** Relative order of the coverage. */
  order?: number;
  /** The id and the extensions of order. */
  _order?: Element;
  /** Insurer network. */
  network?: string;
  /** The id and the extensions of network. */
  _network?: Element;
  /** Patient payments for services/products. */
  costToBeneficiary?: CoverageCostToBeneficiary[];
  /** Reimbursement to insurer. */
  subrogation?: boolean;
  /** The id and the extensions of subrogation. */
  _subrogation?: Element;
  /** Contract details. Refers to: Contract. */
  contract?: Reference[];
}
/** Financial instrument which may be used to reimburse or pay for health care products and services. */
export const Coverage: FhirSchema<Coverage> = domainResource(
  'Coverage',
  'Financial instrument which may be used to reimburse or pay for health care products and services.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for the coverage.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    type: one(CodeableConcept, 'Coverage category such as medical or accident.'),
    policyHolder: one(Reference, 'Owner of the policy. Refers to: Patient, RelatedPerson, Organization.'),
    subscriber: one(Reference, 'Subscriber to the policy. Refers to: Patient, RelatedPerson.'),
    subscriberId: one(string, 'ID assigned to the subscriber.'),
    beneficiary: one(Reference, 'Plan beneficiary. Refers to: Patient.'),
    dependent: one(string, 'Dependent number.'),
    relationship: one(CodeableConcept, 'Beneficiary relationship to the subscriber.'),
    period: one(Period, 'Coverage start and end dates.'),
    payor: many(Reference, 'Issuer of the policy. Refers to: Organization, Patient, RelatedPerson.'),
    class: many(CoverageClass, 'Additional coverage classifications.'),
    order: one(positiveInt, 'Relative order of the coverage.'),
    network: one(string, 'Insurer network.'),
    costToBeneficiary: many(CoverageCostToBeneficiary, 'Patient payments for services/products.'),
    subrogation: one(boolean, 'Reimbursement to insurer.'),
    contract: many(Reference, 'Contract details. Refers to: Contract.'),
  }),
  { required: ['status', 'beneficiary', 'payor'] }
);
