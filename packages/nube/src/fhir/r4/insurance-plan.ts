// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { bound, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Address,
  CodeableConcept,
  ContactPoint,
  HumanName,
  Identifier,
  Money,
  Period,
  Quantity,
  Reference,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Contact for the product. */
export interface InsurancePlanContact extends BackboneElement {
  /** The type of contact. */
  purpose?: CodeableConcept;
  /** A name associated with the contact. */
  name?: HumanName;
  /** Contact details (telephone, email, etc.) for a contact. */
  telecom?: ContactPoint[];
  /** Visiting or postal addresses for the contact. */
  address?: Address;
}
/** Contact for the product. */
export const InsurancePlanContact: FhirSchema<InsurancePlanContact> = backbone(
  'InsurancePlanContact',
  'Contact for the product.',
  () => ({
    purpose: one(CodeableConcept, 'The type of contact.'),
    name: one(HumanName, 'A name associated with the contact.'),
    telecom: many(ContactPoint, 'Contact details (telephone, email, etc.) for a contact.'),
    address: one(Address, 'Visiting or postal addresses for the contact.'),
  })
);

/** Benefit limits. */
export interface InsurancePlanCoverageBenefitLimit extends BackboneElement {
  /** Maximum value allowed. */
  value?: Quantity;
  /** Benefit limit details. */
  code?: CodeableConcept;
}
/** Benefit limits. */
export const InsurancePlanCoverageBenefitLimit: FhirSchema<InsurancePlanCoverageBenefitLimit> = backbone(
  'InsurancePlanCoverageBenefitLimit',
  'Benefit limits.',
  () => ({
    value: one(Quantity, 'Maximum value allowed.'),
    code: one(CodeableConcept, 'Benefit limit details.'),
  })
);

/** List of benefits. */
export interface InsurancePlanCoverageBenefit extends BackboneElement {
  /** Type of benefit. */
  type: CodeableConcept;
  /** Referral requirements. */
  requirement?: string;
  /** The id and the extensions of requirement. */
  _requirement?: Element;
  /** Benefit limits. */
  limit?: InsurancePlanCoverageBenefitLimit[];
}
/** List of benefits. */
export const InsurancePlanCoverageBenefit: FhirSchema<InsurancePlanCoverageBenefit> = backbone(
  'InsurancePlanCoverageBenefit',
  'List of benefits.',
  () => ({
    type: one(CodeableConcept, 'Type of benefit.'),
    requirement: one(string, 'Referral requirements.'),
    limit: many(InsurancePlanCoverageBenefitLimit, 'Benefit limits.'),
  }),
  { required: ['type'] }
);

/** Coverage details. */
export interface InsurancePlanCoverage extends BackboneElement {
  /** Type of coverage. */
  type: CodeableConcept;
  /** What networks provide coverage. Refers to: Organization. */
  network?: Reference[];
  /** List of benefits. */
  benefit: InsurancePlanCoverageBenefit[];
}
/** Coverage details. */
export const InsurancePlanCoverage: FhirSchema<InsurancePlanCoverage> = backbone(
  'InsurancePlanCoverage',
  'Coverage details.',
  () => ({
    type: one(CodeableConcept, 'Type of coverage.'),
    network: many(Reference, 'What networks provide coverage. Refers to: Organization.'),
    benefit: many(InsurancePlanCoverageBenefit, 'List of benefits.'),
  }),
  { required: ['type', 'benefit'] }
);

/** Overall costs. */
export interface InsurancePlanPlanGeneralCost extends BackboneElement {
  /** Type of cost. */
  type?: CodeableConcept;
  /** Number of enrollees. */
  groupSize?: number;
  /** The id and the extensions of groupSize. */
  _groupSize?: Element;
  /** Cost value. */
  cost?: Money;
  /** Additional cost information. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
}
/** Overall costs. */
export const InsurancePlanPlanGeneralCost: FhirSchema<InsurancePlanPlanGeneralCost> = backbone(
  'InsurancePlanPlanGeneralCost',
  'Overall costs.',
  () => ({
    type: one(CodeableConcept, 'Type of cost.'),
    groupSize: one(positiveInt, 'Number of enrollees.'),
    cost: one(Money, 'Cost value.'),
    comment: one(string, 'Additional cost information.'),
  })
);

/** List of the costs. */
export interface InsurancePlanPlanSpecificCostBenefitCost extends BackboneElement {
  /** Type of cost. */
  type: CodeableConcept;
  /** Whether the cost applies to in-network or out-of-network providers (in-network; out-of-network; other). */
  applicability?: CodeableConcept;
  /** Additional information about the cost. */
  qualifiers?: CodeableConcept[];
  /** The actual cost value. */
  value?: Quantity;
}
/** List of the costs. */
export const InsurancePlanPlanSpecificCostBenefitCost: FhirSchema<InsurancePlanPlanSpecificCostBenefitCost> =
  backbone(
    'InsurancePlanPlanSpecificCostBenefitCost',
    'List of the costs.',
    () => ({
      type: one(CodeableConcept, 'Type of cost.'),
      applicability: one(
        bound(CodeableConcept, {
          'http://terminology.hl7.org/CodeSystem/applicability': ['in-network', 'out-of-network', 'other'],
        }),
        'Whether the cost applies to in-network or out-of-network providers (in-network; out-of-network; other).'
      ),
      qualifiers: many(CodeableConcept, 'Additional information about the cost.'),
      value: one(Quantity, 'The actual cost value.'),
    }),
    { required: ['type'] }
  );

/** Benefits list. */
export interface InsurancePlanPlanSpecificCostBenefit extends BackboneElement {
  /** Type of specific benefit. */
  type: CodeableConcept;
  /** List of the costs. */
  cost?: InsurancePlanPlanSpecificCostBenefitCost[];
}
/** Benefits list. */
export const InsurancePlanPlanSpecificCostBenefit: FhirSchema<InsurancePlanPlanSpecificCostBenefit> =
  backbone(
    'InsurancePlanPlanSpecificCostBenefit',
    'Benefits list.',
    () => ({
      type: one(CodeableConcept, 'Type of specific benefit.'),
      cost: many(InsurancePlanPlanSpecificCostBenefitCost, 'List of the costs.'),
    }),
    { required: ['type'] }
  );

/** Specific costs. */
export interface InsurancePlanPlanSpecificCost extends BackboneElement {
  /** General category of benefit. */
  category: CodeableConcept;
  /** Benefits list. */
  benefit?: InsurancePlanPlanSpecificCostBenefit[];
}
/** Specific costs. */
export const InsurancePlanPlanSpecificCost: FhirSchema<InsurancePlanPlanSpecificCost> = backbone(
  'InsurancePlanPlanSpecificCost',
  'Specific costs.',
  () => ({
    category: one(CodeableConcept, 'General category of benefit.'),
    benefit: many(InsurancePlanPlanSpecificCostBenefit, 'Benefits list.'),
  }),
  { required: ['category'] }
);

/** Plan details. */
export interface InsurancePlanPlan extends BackboneElement {
  /** Business Identifier for Product. */
  identifier?: Identifier[];
  /** Type of plan. */
  type?: CodeableConcept;
  /** Where product applies. Refers to: Location. */
  coverageArea?: Reference[];
  /** What networks provide coverage. Refers to: Organization. */
  network?: Reference[];
  /** Overall costs. */
  generalCost?: InsurancePlanPlanGeneralCost[];
  /** Specific costs. */
  specificCost?: InsurancePlanPlanSpecificCost[];
}
/** Plan details. */
export const InsurancePlanPlan: FhirSchema<InsurancePlanPlan> = backbone(
  'InsurancePlanPlan',
  'Plan details.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for Product.'),
    type: one(CodeableConcept, 'Type of plan.'),
    coverageArea: many(Reference, 'Where product applies. Refers to: Location.'),
    network: many(Reference, 'What networks provide coverage. Refers to: Organization.'),
    generalCost: many(InsurancePlanPlanGeneralCost, 'Overall costs.'),
    specificCost: many(InsurancePlanPlanSpecificCost, 'Specific costs.'),
  })
);

/** Details of a Health Insurance product/plan provided by an organization. */
export interface InsurancePlan extends DomainResource {
  /** Which resource it is. */
  resourceType: 'InsurancePlan';
  /** Business Identifier for Product. */
  identifier?: Identifier[];
  /** The current state of the health insurance product. */
  status?: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Kind of product. */
  type?: CodeableConcept[];
  /** Official name. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Alternate names. */
  alias?: string[];
  /** The id and the extensions of alias. */
  _alias?: (Element | null)[];
  /** When the product is available. */
  period?: Period;
  /** Plan issuer. Refers to: Organization. */
  ownedBy?: Reference;
  /** Product administrator. Refers to: Organization. */
  administeredBy?: Reference;
  /** Where product applies. Refers to: Location. */
  coverageArea?: Reference[];
  /** Contact for the product. */
  contact?: InsurancePlanContact[];
  /** Technical endpoint. Refers to: Endpoint. */
  endpoint?: Reference[];
  /** What networks are Included. Refers to: Organization. */
  network?: Reference[];
  /** Coverage details. */
  coverage?: InsurancePlanCoverage[];
  /** Plan details. */
  plan?: InsurancePlanPlan[];
}
/** Details of a Health Insurance product/plan provided by an organization. */
export const InsurancePlan: FhirSchema<InsurancePlan> = domainResource(
  'InsurancePlan',
  'Details of a Health Insurance product/plan provided by an organization.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for Product.'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The current state of the health insurance product.'
    ),
    type: many(CodeableConcept, 'Kind of product.'),
    name: one(string, 'Official name.'),
    alias: many(string, 'Alternate names.'),
    period: one(Period, 'When the product is available.'),
    ownedBy: one(Reference, 'Plan issuer. Refers to: Organization.'),
    administeredBy: one(Reference, 'Product administrator. Refers to: Organization.'),
    coverageArea: many(Reference, 'Where product applies. Refers to: Location.'),
    contact: many(InsurancePlanContact, 'Contact for the product.'),
    endpoint: many(Reference, 'Technical endpoint. Refers to: Endpoint.'),
    network: many(Reference, 'What networks are Included. Refers to: Organization.'),
    coverage: many(InsurancePlanCoverage, 'Coverage details.'),
    plan: many(InsurancePlanPlan, 'Plan details.'),
  })
);
