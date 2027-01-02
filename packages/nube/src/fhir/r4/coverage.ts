// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, listedCode, many, one, positiveInt, required, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Additional coverage classifications. */
export type CoverageClass = R4.CoverageClass;
export const CoverageClass: FhirSchema<CoverageClass> = backbone("CoverageClass", "Additional coverage classifications.", () => ({
  type: required(one(CodeableConcept, "Type of class such as 'group' or 'plan'.")),
  value: required(one(string, "Value associated with the type.")),
  name: one(string, "Human readable description of the type and value."),
}));

/** Exceptions for patient payments. */
export type CoverageCostToBeneficiaryException = R4.CoverageCostToBeneficiaryException;
export const CoverageCostToBeneficiaryException: FhirSchema<CoverageCostToBeneficiaryException> = backbone("CoverageCostToBeneficiaryException", "Exceptions for patient payments.", () => ({
  type: required(one(CodeableConcept, "Exception category.")),
  period: one(Period, "The effective period of the exception."),
}));

/** Patient payments for services/products. */
export type CoverageCostToBeneficiary = R4.CoverageCostToBeneficiary;
export const CoverageCostToBeneficiary: FhirSchema<CoverageCostToBeneficiary> = backbone("CoverageCostToBeneficiary", "Patient payments for services/products.", () => ({
  type: one(CodeableConcept, "Cost category."),
  value: required(choice({ Quantity, Money }, "The amount or percentage due from the beneficiary.")),
  exception: many(CoverageCostToBeneficiaryException),
}));

/** Financial instrument which may be used to reimburse or pay for health care products and services. */
export type Coverage = R4.Coverage;
export const Coverage: FhirSchema<Coverage> = domainResource("Coverage", "Financial instrument which may be used to reimburse or pay for health care products and services.", () => ({
  identifier: many(Identifier, "Business Identifier for the coverage."),
  status: required(one(listedCode("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance.")),
  type: one(CodeableConcept, "Coverage category such as medical or accident."),
  policyHolder: one(Reference, "Owner of the policy. Refers to: Patient, RelatedPerson, Organization."),
  subscriber: one(Reference, "Subscriber to the policy. Refers to: Patient, RelatedPerson."),
  subscriberId: one(string, "ID assigned to the subscriber."),
  beneficiary: required(one(Reference, "Plan beneficiary. Refers to: Patient.")),
  dependent: one(string, "Dependent number."),
  relationship: one(CodeableConcept, "Beneficiary relationship to the subscriber."),
  period: one(Period, "Coverage start and end dates."),
  payor: required(many(Reference, "Issuer of the policy. Refers to: Organization, Patient, RelatedPerson.")),
  class: many(CoverageClass),
  order: one(positiveInt, "Relative order of the coverage."),
  network: one(string, "Insurer network."),
  costToBeneficiary: many(CoverageCostToBeneficiary),
  subrogation: one(boolean, "Reimbursement to insurer."),
  contract: many(Reference, "Contract details. Refers to: Contract."),
}));

