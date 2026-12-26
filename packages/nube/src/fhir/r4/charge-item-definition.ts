// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, decimal, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Identifier, Money, Period, Reference, UsageContext } from './datatypes';

/** Whether or not the billing code is applicable. */
export type ChargeItemDefinitionApplicability = R4.ChargeItemDefinitionApplicability;
export const ChargeItemDefinitionApplicability: FhirSchema<ChargeItemDefinitionApplicability> = backbone("ChargeItemDefinitionApplicability", "Whether or not the billing code is applicable.", () => ({
  description: one(string, "Natural language description of the condition."),
  language: one(string, "Language of the expression."),
  expression: one(string, "Boolean-valued expression."),
}));

/** Components of total line item price. */
export type ChargeItemDefinitionPropertyGroupPriceComponent = R4.ChargeItemDefinitionPropertyGroupPriceComponent;
export const ChargeItemDefinitionPropertyGroupPriceComponent: FhirSchema<ChargeItemDefinitionPropertyGroupPriceComponent> = backbone("ChargeItemDefinitionPropertyGroupPriceComponent", "Components of total line item price.", () => ({
  type: one(oneOf("base", "surcharge", "deduction", "discount", "tax", "informational"), "This code identifies the type of the component."),
  code: one(CodeableConcept, "Code identifying the specific component."),
  factor: one(decimal, "Factor used for calculating this component."),
  amount: one(Money, "Monetary amount associated with this component."),
}), { required: ["type"] });

/** Group of properties which are applicable under the same conditions. */
export type ChargeItemDefinitionPropertyGroup = R4.ChargeItemDefinitionPropertyGroup;
export const ChargeItemDefinitionPropertyGroup: FhirSchema<ChargeItemDefinitionPropertyGroup> = backbone("ChargeItemDefinitionPropertyGroup", "Group of properties which are applicable under the same conditions.", () => ({
  applicability: many(ChargeItemDefinitionApplicability, "Conditions under which the priceComponent is applicable."),
  priceComponent: many(ChargeItemDefinitionPropertyGroupPriceComponent, "Components of total line item price."),
}));

/** The ChargeItemDefinition resource provides the properties that apply to the (billing) codes necessary to calculate costs and prices. */
export type ChargeItemDefinition = R4.ChargeItemDefinition;
export const ChargeItemDefinition: FhirSchema<ChargeItemDefinition> = domainResource("ChargeItemDefinition", "The ChargeItemDefinition resource provides the properties that apply to the (billing) codes necessary to calculate costs and prices.", () => ({
  url: one(uri, "Canonical identifier for this charge item definition, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the charge item definition."),
  version: one(string, "Business version of the charge item definition."),
  title: one(string, "Name for this charge item definition (human friendly)."),
  derivedFromUri: many(uri, "Underlying externally-defined charge item definition."),
  partOf: many(canonical, "A larger definition of which this particular definition is a component or step. Refers to: ChargeItemDefinition."),
  replaces: many(canonical, "Completed or terminated request(s) whose function is taken by this new request. Refers to: ChargeItemDefinition."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The current state of the ChargeItemDefinition."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the charge item definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for charge item definition (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the charge item definition was approved by publisher."),
  lastReviewDate: one(date, "When the charge item definition was last reviewed."),
  effectivePeriod: one(Period, "When the charge item definition is expected to be used."),
  code: one(CodeableConcept, "Billing codes or product types this definition applies to."),
  instance: many(Reference, "Instances this definition applies to. Refers to: Medication, Substance, Device."),
  applicability: many(ChargeItemDefinitionApplicability, "Whether or not the billing code is applicable."),
  propertyGroup: many(ChargeItemDefinitionPropertyGroup, "Group of properties which are applicable under the same conditions."),
}), { required: ["url", "status"] });

