// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Supporting information. */
export type CoverageEligibilityRequestSupportingInfo = R4.CoverageEligibilityRequestSupportingInfo;
export const CoverageEligibilityRequestSupportingInfo: FhirSchema<CoverageEligibilityRequestSupportingInfo> = backbone("CoverageEligibilityRequestSupportingInfo", "Supporting information.", () => ({
  sequence: one(positiveInt, "Information instance identifier."),
  information: one(Reference, "Data to be provided."),
  appliesToAll: one(boolean, "Applies to all items."),
}), { required: ["sequence", "information"] });

/** Patient insurance information. */
export type CoverageEligibilityRequestInsurance = R4.CoverageEligibilityRequestInsurance;
export const CoverageEligibilityRequestInsurance: FhirSchema<CoverageEligibilityRequestInsurance> = backbone("CoverageEligibilityRequestInsurance", "Patient insurance information.", () => ({
  focal: one(boolean, "Applicable coverage."),
  coverage: one(Reference, "Insurance information. Refers to: Coverage."),
  businessArrangement: one(string, "Additional provider contract number."),
}), { required: ["coverage"] });

/** Applicable diagnosis. */
export type CoverageEligibilityRequestItemDiagnosis = R4.CoverageEligibilityRequestItemDiagnosis;
export const CoverageEligibilityRequestItemDiagnosis: FhirSchema<CoverageEligibilityRequestItemDiagnosis> = backbone("CoverageEligibilityRequestItemDiagnosis", "Applicable diagnosis.", () => ({
  diagnosisCodeableConcept: one(CodeableConcept, "Nature of illness or problem. Refers to: Condition."),
  diagnosisReference: one(Reference, "Nature of illness or problem. Refers to: Condition."),
}), { choices: { "diagnosis[x]": ["diagnosisCodeableConcept", "diagnosisReference"] } });

/** Item to be evaluated for eligibiity. */
export type CoverageEligibilityRequestItem = R4.CoverageEligibilityRequestItem;
export const CoverageEligibilityRequestItem: FhirSchema<CoverageEligibilityRequestItem> = backbone("CoverageEligibilityRequestItem", "Item to be evaluated for eligibiity.", () => ({
  supportingInfoSequence: many(positiveInt, "Applicable exception or supporting information."),
  category: one(CodeableConcept, "Benefit classification."),
  productOrService: one(CodeableConcept, "Billing, service, product, or drug code."),
  modifier: many(CodeableConcept, "Product or service billing modifiers."),
  provider: one(Reference, "Perfoming practitioner. Refers to: Practitioner, PractitionerRole."),
  quantity: one(Quantity, "Count of products or services."),
  unitPrice: one(Money, "Fee, charge or cost per item."),
  facility: one(Reference, "Servicing facility. Refers to: Location, Organization."),
  diagnosis: many(CoverageEligibilityRequestItemDiagnosis, "Applicable diagnosis."),
  detail: many(Reference, "Product or service details."),
}));

/** The CoverageEligibilityRequest provides patient and insurance coverage information to an insurer for them to respond, in the form of an CoverageEligibilityResponse, with information regarding whether the stated coverage is valid and in-force and optionally to provide the insurance details of the policy. */
export type CoverageEligibilityRequest = R4.CoverageEligibilityRequest;
export const CoverageEligibilityRequest: FhirSchema<CoverageEligibilityRequest> = domainResource("CoverageEligibilityRequest", "The CoverageEligibilityRequest provides patient and insurance coverage information to an insurer for them to respond, in the form of an CoverageEligibilityResponse, with information regarding whether the stated coverage is valid and in-force and optionally to provide the insurance details of the policy.", () => ({
  identifier: many(Identifier, "Business Identifier for coverage eligiblity request."),
  status: one(oneOf("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  priority: one(CodeableConcept, "Desired processing priority."),
  purpose: many(oneOf("auth-requirements", "benefits", "discovery", "validation"), "Code to specify whether requesting: prior authorization requirements for some service categories or billing codes; benefits for coverages specified or discovered; discovery and return of coverages for the patient; and/or validation that the specified coverage is in-force at the date/period specified or 'now' if not specified."),
  patient: one(Reference, "Intended recipient of products and services. Refers to: Patient."),
  servicedDate: one(date, "Estimated date or dates of service."),
  servicedPeriod: one(Period, "Estimated date or dates of service."),
  created: one(dateTime, "Creation date."),
  enterer: one(Reference, "Author. Refers to: Practitioner, PractitionerRole."),
  provider: one(Reference, "Party responsible for the request. Refers to: Practitioner, PractitionerRole, Organization."),
  insurer: one(Reference, "Coverage issuer. Refers to: Organization."),
  facility: one(Reference, "Servicing facility. Refers to: Location."),
  supportingInfo: many(CoverageEligibilityRequestSupportingInfo, "Supporting information."),
  insurance: many(CoverageEligibilityRequestInsurance, "Patient insurance information."),
  item: many(CoverageEligibilityRequestItem, "Item to be evaluated for eligibiity."),
}), { required: ["status", "purpose", "patient", "created", "insurer"], choices: { "serviced[x]": ["servicedDate", "servicedPeriod"] } });

