// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, date, dateTime, listedCode, many, one, required, string, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Reference } from './datatypes';

/** Benefit Summary. */
export type CoverageEligibilityResponseInsuranceItemBenefit = R4.CoverageEligibilityResponseInsuranceItemBenefit;
export const CoverageEligibilityResponseInsuranceItemBenefit: FhirSchema<CoverageEligibilityResponseInsuranceItemBenefit> = backbone("CoverageEligibilityResponseInsuranceItemBenefit", "Benefit Summary.", () => ({
  type: required(one(CodeableConcept, "Benefit classification.")),
  allowed: choice({ unsignedInt, string, Money }, "Benefits allowed."),
  used: choice({ unsignedInt, string, Money }, "Benefits used."),
}));

/** Benefits and authorization details. */
export type CoverageEligibilityResponseInsuranceItem = R4.CoverageEligibilityResponseInsuranceItem;
export const CoverageEligibilityResponseInsuranceItem: FhirSchema<CoverageEligibilityResponseInsuranceItem> = backbone("CoverageEligibilityResponseInsuranceItem", "Benefits and authorization details.", () => ({
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Product or service billing modifiers."),
  provider: one(Reference, "Performing practitioner. Refers to: Practitioner, PractitionerRole."),
  excluded: one(boolean, "Excluded from the plan."),
  name: one(string, "Short name for the benefit."),
  description: one(string, "Description of the benefit or services covered."),
  network: one(CodeableConcept, "In or out of network."),
  unit: one(CodeableConcept, "Individual or family."),
  term: one(CodeableConcept, "Annual or lifetime."),
  benefit: many(CoverageEligibilityResponseInsuranceItemBenefit),
  authorizationRequired: one(boolean, "Authorization required flag."),
  authorizationSupporting: many(CodeableConcept, "Type of required supporting materials."),
  authorizationUrl: one(uri, "Preauthorization requirements endpoint."),
}));

/** Patient insurance information. */
export type CoverageEligibilityResponseInsurance = R4.CoverageEligibilityResponseInsurance;
export const CoverageEligibilityResponseInsurance: FhirSchema<CoverageEligibilityResponseInsurance> = backbone("CoverageEligibilityResponseInsurance", "Patient insurance information.", () => ({
  coverage: required(one(Reference, "Insurance information. Refers to: Coverage.")),
  inforce: one(boolean, "Coverage inforce indicator."),
  benefitPeriod: one(Period, "When the benefits are applicable."),
  item: many(CoverageEligibilityResponseInsuranceItem),
}));

/** Processing errors. */
export type CoverageEligibilityResponseError = R4.CoverageEligibilityResponseError;
export const CoverageEligibilityResponseError: FhirSchema<CoverageEligibilityResponseError> = backbone("CoverageEligibilityResponseError", "Processing errors.", () => ({
  code: required(one(CodeableConcept, "Error code detailing processing issues.")),
}));

/** This resource provides eligibility and plan details from the processing of an CoverageEligibilityRequest resource. */
export type CoverageEligibilityResponse = R4.CoverageEligibilityResponse;
export const CoverageEligibilityResponse: FhirSchema<CoverageEligibilityResponse> = domainResource("CoverageEligibilityResponse", "This resource provides eligibility and plan details from the processing of an CoverageEligibilityRequest resource.", () => ({
  identifier: many(Identifier, "Business Identifier for coverage eligiblity request."),
  status: required(one(listedCode("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance.")),
  purpose: required(many(listedCode("auth-requirements", "benefits", "discovery", "validation"), "Code to specify whether requesting: prior authorization requirements for some service categories or billing codes; benefits for coverages specified or discovered; discovery and return of coverages for the patient; and/or validation that the specified coverage is in-force at the date/period specified or 'now' if not specified.")),
  patient: required(one(Reference, "Intended recipient of products and services. Refers to: Patient.")),
  serviced: choice({ date, Period }, "Estimated date or dates of service."),
  created: required(one(dateTime, "Response creation date.")),
  requestor: one(Reference, "Party responsible for the request. Refers to: Practitioner, PractitionerRole, Organization."),
  request: required(one(Reference, "Eligibility request reference. Refers to: CoverageEligibilityRequest.")),
  outcome: required(one(listedCode("queued", "complete", "error", "partial"), "The outcome of the request processing.")),
  disposition: one(string, "Disposition Message."),
  insurer: required(one(Reference, "Coverage issuer. Refers to: Organization.")),
  insurance: many(CoverageEligibilityResponseInsurance),
  preAuthRef: one(string, "Preauthorization reference."),
  form: one(CodeableConcept, "Printed form identifier."),
  error: many(CoverageEligibilityResponseError),
}));

