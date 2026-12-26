// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { bound, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { Address, CodeableConcept, ContactPoint, HumanName, Identifier, Money, Period, Quantity, Reference } from './datatypes';

/** Contact for the product. */
export type InsurancePlanContact = R4.InsurancePlanContact;
export const InsurancePlanContact: FhirSchema<InsurancePlanContact> = backbone("InsurancePlanContact", "Contact for the product.", () => ({
  purpose: one(CodeableConcept, "The type of contact."),
  name: one(HumanName, "A name associated with the contact."),
  telecom: many(ContactPoint, "Contact details (telephone, email, etc.) for a contact."),
  address: one(Address, "Visiting or postal addresses for the contact."),
}));

/** Benefit limits. */
export type InsurancePlanCoverageBenefitLimit = R4.InsurancePlanCoverageBenefitLimit;
export const InsurancePlanCoverageBenefitLimit: FhirSchema<InsurancePlanCoverageBenefitLimit> = backbone("InsurancePlanCoverageBenefitLimit", "Benefit limits.", () => ({
  value: one(Quantity, "Maximum value allowed."),
  code: one(CodeableConcept, "Benefit limit details."),
}));

/** List of benefits. */
export type InsurancePlanCoverageBenefit = R4.InsurancePlanCoverageBenefit;
export const InsurancePlanCoverageBenefit: FhirSchema<InsurancePlanCoverageBenefit> = backbone("InsurancePlanCoverageBenefit", "List of benefits.", () => ({
  type: one(CodeableConcept, "Type of benefit."),
  requirement: one(string, "Referral requirements."),
  limit: many(InsurancePlanCoverageBenefitLimit, "Benefit limits."),
}), { required: ["type"] });

/** Coverage details. */
export type InsurancePlanCoverage = R4.InsurancePlanCoverage;
export const InsurancePlanCoverage: FhirSchema<InsurancePlanCoverage> = backbone("InsurancePlanCoverage", "Coverage details.", () => ({
  type: one(CodeableConcept, "Type of coverage."),
  network: many(Reference, "What networks provide coverage. Refers to: Organization."),
  benefit: many(InsurancePlanCoverageBenefit, "List of benefits."),
}), { required: ["type", "benefit"] });

/** Overall costs. */
export type InsurancePlanPlanGeneralCost = R4.InsurancePlanPlanGeneralCost;
export const InsurancePlanPlanGeneralCost: FhirSchema<InsurancePlanPlanGeneralCost> = backbone("InsurancePlanPlanGeneralCost", "Overall costs.", () => ({
  type: one(CodeableConcept, "Type of cost."),
  groupSize: one(positiveInt, "Number of enrollees."),
  cost: one(Money, "Cost value."),
  comment: one(string, "Additional cost information."),
}));

/** List of the costs. */
export type InsurancePlanPlanSpecificCostBenefitCost = R4.InsurancePlanPlanSpecificCostBenefitCost;
export const InsurancePlanPlanSpecificCostBenefitCost: FhirSchema<InsurancePlanPlanSpecificCostBenefitCost> = backbone("InsurancePlanPlanSpecificCostBenefitCost", "List of the costs.", () => ({
  type: one(CodeableConcept, "Type of cost."),
  applicability: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/applicability": ["in-network", "out-of-network", "other"] }), "Whether the cost applies to in-network or out-of-network providers (in-network; out-of-network; other)."),
  qualifiers: many(CodeableConcept, "Additional information about the cost."),
  value: one(Quantity, "The actual cost value."),
}), { required: ["type"] });

/** Benefits list. */
export type InsurancePlanPlanSpecificCostBenefit = R4.InsurancePlanPlanSpecificCostBenefit;
export const InsurancePlanPlanSpecificCostBenefit: FhirSchema<InsurancePlanPlanSpecificCostBenefit> = backbone("InsurancePlanPlanSpecificCostBenefit", "Benefits list.", () => ({
  type: one(CodeableConcept, "Type of specific benefit."),
  cost: many(InsurancePlanPlanSpecificCostBenefitCost, "List of the costs."),
}), { required: ["type"] });

/** Specific costs. */
export type InsurancePlanPlanSpecificCost = R4.InsurancePlanPlanSpecificCost;
export const InsurancePlanPlanSpecificCost: FhirSchema<InsurancePlanPlanSpecificCost> = backbone("InsurancePlanPlanSpecificCost", "Specific costs.", () => ({
  category: one(CodeableConcept, "General category of benefit."),
  benefit: many(InsurancePlanPlanSpecificCostBenefit, "Benefits list."),
}), { required: ["category"] });

/** Plan details. */
export type InsurancePlanPlan = R4.InsurancePlanPlan;
export const InsurancePlanPlan: FhirSchema<InsurancePlanPlan> = backbone("InsurancePlanPlan", "Plan details.", () => ({
  identifier: many(Identifier, "Business Identifier for Product."),
  type: one(CodeableConcept, "Type of plan."),
  coverageArea: many(Reference, "Where product applies. Refers to: Location."),
  network: many(Reference, "What networks provide coverage. Refers to: Organization."),
  generalCost: many(InsurancePlanPlanGeneralCost, "Overall costs."),
  specificCost: many(InsurancePlanPlanSpecificCost, "Specific costs."),
}));

/** Details of a Health Insurance product/plan provided by an organization. */
export type InsurancePlan = R4.InsurancePlan;
export const InsurancePlan: FhirSchema<InsurancePlan> = domainResource("InsurancePlan", "Details of a Health Insurance product/plan provided by an organization.", () => ({
  identifier: many(Identifier, "Business Identifier for Product."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The current state of the health insurance product."),
  type: many(CodeableConcept, "Kind of product."),
  name: one(string, "Official name."),
  alias: many(string, "Alternate names."),
  period: one(Period, "When the product is available."),
  ownedBy: one(Reference, "Plan issuer. Refers to: Organization."),
  administeredBy: one(Reference, "Product administrator. Refers to: Organization."),
  coverageArea: many(Reference, "Where product applies. Refers to: Location."),
  contact: many(InsurancePlanContact, "Contact for the product."),
  endpoint: many(Reference, "Technical endpoint. Refers to: Endpoint."),
  network: many(Reference, "What networks are Included. Refers to: Organization."),
  coverage: many(InsurancePlanCoverage, "Coverage details."),
  plan: many(InsurancePlanPlan, "Plan details."),
}));

