// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Additional coverage classifications. */
export type CoverageClass = R4.CoverageClass;
export const CoverageClass: FhirSchema<CoverageClass> = backbone("CoverageClass", "Additional coverage classifications.", () => ({
  type: one(CodeableConcept, "Type of class such as 'group' or 'plan'."),
  value: one(string, "Value associated with the type."),
  name: one(string, "Human readable description of the type and value."),
}), { required: ["type", "value"] });

/** Exceptions for patient payments. */
export type CoverageCostToBeneficiaryException = R4.CoverageCostToBeneficiaryException;
export const CoverageCostToBeneficiaryException: FhirSchema<CoverageCostToBeneficiaryException> = backbone("CoverageCostToBeneficiaryException", "Exceptions for patient payments.", () => ({
  type: one(CodeableConcept, "Exception category."),
  period: one(Period, "The effective period of the exception."),
}), { required: ["type"] });

/** Patient payments for services/products. */
export type CoverageCostToBeneficiary = R4.CoverageCostToBeneficiary;
export const CoverageCostToBeneficiary: FhirSchema<CoverageCostToBeneficiary> = backbone("CoverageCostToBeneficiary", "Patient payments for services/products.", () => ({
  type: one(CodeableConcept, "Cost category."),
  valueQuantity: one(Quantity, "The amount or percentage due from the beneficiary."),
  valueMoney: one(Money, "The amount or percentage due from the beneficiary."),
  exception: many(CoverageCostToBeneficiaryException, "Exceptions for patient payments."),
}), { requiredChoices: { "value[x]": ["valueQuantity", "valueMoney"] } });

/** Financial instrument which may be used to reimburse or pay for health care products and services. */
export type Coverage = R4.Coverage;
export const Coverage: FhirSchema<Coverage> = domainResource("Coverage", "Financial instrument which may be used to reimburse or pay for health care products and services.", () => ({
  identifier: many(Identifier, "Business Identifier for the coverage."),
  status: one(oneOf("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  type: one(CodeableConcept, "Coverage category such as medical or accident."),
  policyHolder: one(Reference, "Owner of the policy. Refers to: Patient, RelatedPerson, Organization."),
  subscriber: one(Reference, "Subscriber to the policy. Refers to: Patient, RelatedPerson."),
  subscriberId: one(string, "ID assigned to the subscriber."),
  beneficiary: one(Reference, "Plan beneficiary. Refers to: Patient."),
  dependent: one(string, "Dependent number."),
  relationship: one(CodeableConcept, "Beneficiary relationship to the subscriber."),
  period: one(Period, "Coverage start and end dates."),
  payor: many(Reference, "Issuer of the policy. Refers to: Organization, Patient, RelatedPerson."),
  class: many(CoverageClass, "Additional coverage classifications."),
  order: one(positiveInt, "Relative order of the coverage."),
  network: one(string, "Insurer network."),
  costToBeneficiary: many(CoverageCostToBeneficiary, "Patient payments for services/products."),
  subrogation: one(boolean, "Reimbursement to insurer."),
  contract: many(Reference, "Contract details. Refers to: Contract."),
}), { required: ["status", "beneficiary", "payor"] });

