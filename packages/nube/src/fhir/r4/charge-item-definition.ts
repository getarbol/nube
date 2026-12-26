// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  date,
  dateTime,
  decimal,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  ContactDetail,
  Identifier,
  Money,
  Period,
  Reference,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Whether or not the billing code is applicable. */
export interface ChargeItemDefinitionApplicability extends BackboneElement {
  /** Natural language description of the condition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Language of the expression. */
  language?: string;
  /** The id and the extensions of language. */
  _language?: Element;
  /** Boolean-valued expression. */
  expression?: string;
  /** The id and the extensions of expression. */
  _expression?: Element;
}
/** Whether or not the billing code is applicable. */
export const ChargeItemDefinitionApplicability: FhirSchema<ChargeItemDefinitionApplicability> = backbone(
  'ChargeItemDefinitionApplicability',
  'Whether or not the billing code is applicable.',
  () => ({
    description: one(string, 'Natural language description of the condition.'),
    language: one(string, 'Language of the expression.'),
    expression: one(string, 'Boolean-valued expression.'),
  })
);

/** Components of total line item price. */
export interface ChargeItemDefinitionPropertyGroupPriceComponent extends BackboneElement {
  /** This code identifies the type of the component. */
  type: 'base' | 'surcharge' | 'deduction' | 'discount' | 'tax' | 'informational';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Code identifying the specific component. */
  code?: CodeableConcept;
  /** Factor used for calculating this component. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Monetary amount associated with this component. */
  amount?: Money;
}
/** Components of total line item price. */
export const ChargeItemDefinitionPropertyGroupPriceComponent: FhirSchema<ChargeItemDefinitionPropertyGroupPriceComponent> =
  backbone(
    'ChargeItemDefinitionPropertyGroupPriceComponent',
    'Components of total line item price.',
    () => ({
      type: one(
        oneOf('base', 'surcharge', 'deduction', 'discount', 'tax', 'informational'),
        'This code identifies the type of the component.'
      ),
      code: one(CodeableConcept, 'Code identifying the specific component.'),
      factor: one(decimal, 'Factor used for calculating this component.'),
      amount: one(Money, 'Monetary amount associated with this component.'),
    }),
    { required: ['type'] }
  );

/** Group of properties which are applicable under the same conditions. */
export interface ChargeItemDefinitionPropertyGroup extends BackboneElement {
  /** Conditions under which the priceComponent is applicable. */
  applicability?: ChargeItemDefinitionApplicability[];
  /** Components of total line item price. */
  priceComponent?: ChargeItemDefinitionPropertyGroupPriceComponent[];
}
/** Group of properties which are applicable under the same conditions. */
export const ChargeItemDefinitionPropertyGroup: FhirSchema<ChargeItemDefinitionPropertyGroup> = backbone(
  'ChargeItemDefinitionPropertyGroup',
  'Group of properties which are applicable under the same conditions.',
  () => ({
    applicability: many(
      ChargeItemDefinitionApplicability,
      'Conditions under which the priceComponent is applicable.'
    ),
    priceComponent: many(
      ChargeItemDefinitionPropertyGroupPriceComponent,
      'Components of total line item price.'
    ),
  })
);

/** The ChargeItemDefinition resource provides the properties that apply to the (billing) codes necessary to calculate costs and prices. */
export interface ChargeItemDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ChargeItemDefinition';
  /** Canonical identifier for this charge item definition, represented as a URI (globally unique). */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the charge item definition. */
  identifier?: Identifier[];
  /** Business version of the charge item definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this charge item definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Underlying externally-defined charge item definition. */
  derivedFromUri?: string[];
  /** The id and the extensions of derivedFromUri. */
  _derivedFromUri?: (Element | null)[];
  /** A larger definition of which this particular definition is a component or step. Refers to: ChargeItemDefinition. */
  partOf?: string[];
  /** The id and the extensions of partOf. */
  _partOf?: (Element | null)[];
  /** Completed or terminated request(s) whose function is taken by this new request. Refers to: ChargeItemDefinition. */
  replaces?: string[];
  /** The id and the extensions of replaces. */
  _replaces?: (Element | null)[];
  /** The current state of the ChargeItemDefinition. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Date last changed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Natural language description of the charge item definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for charge item definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the charge item definition was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the charge item definition was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the charge item definition is expected to be used. */
  effectivePeriod?: Period;
  /** Billing codes or product types this definition applies to. */
  code?: CodeableConcept;
  /** Instances this definition applies to. Refers to: Medication, Substance, Device. */
  instance?: Reference[];
  /** Whether or not the billing code is applicable. */
  applicability?: ChargeItemDefinitionApplicability[];
  /** Group of properties which are applicable under the same conditions. */
  propertyGroup?: ChargeItemDefinitionPropertyGroup[];
}
/** The ChargeItemDefinition resource provides the properties that apply to the (billing) codes necessary to calculate costs and prices. */
export const ChargeItemDefinition: FhirSchema<ChargeItemDefinition> = domainResource(
  'ChargeItemDefinition',
  'The ChargeItemDefinition resource provides the properties that apply to the (billing) codes necessary to calculate costs and prices.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this charge item definition, represented as a URI (globally unique).'
    ),
    identifier: many(Identifier, 'Additional identifier for the charge item definition.'),
    version: one(string, 'Business version of the charge item definition.'),
    title: one(string, 'Name for this charge item definition (human friendly).'),
    derivedFromUri: many(uri, 'Underlying externally-defined charge item definition.'),
    partOf: many(
      canonical,
      'A larger definition of which this particular definition is a component or step. Refers to: ChargeItemDefinition.'
    ),
    replaces: many(
      canonical,
      'Completed or terminated request(s) whose function is taken by this new request. Refers to: ChargeItemDefinition.'
    ),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The current state of the ChargeItemDefinition.'
    ),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the charge item definition.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for charge item definition (if applicable).'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the charge item definition was approved by publisher.'),
    lastReviewDate: one(date, 'When the charge item definition was last reviewed.'),
    effectivePeriod: one(Period, 'When the charge item definition is expected to be used.'),
    code: one(CodeableConcept, 'Billing codes or product types this definition applies to.'),
    instance: many(
      Reference,
      'Instances this definition applies to. Refers to: Medication, Substance, Device.'
    ),
    applicability: many(ChargeItemDefinitionApplicability, 'Whether or not the billing code is applicable.'),
    propertyGroup: many(
      ChargeItemDefinitionPropertyGroup,
      'Group of properties which are applicable under the same conditions.'
    ),
  }),
  { required: ['url', 'status'] }
);
