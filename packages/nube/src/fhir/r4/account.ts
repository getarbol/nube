// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account. */
export interface AccountCoverage extends BackboneElement {
  /** The party(s), such as insurances, that may contribute to the payment of this account. Refers to: Coverage. */
  coverage: Reference;
  /** The priority of the coverage in the context of this account. */
  priority?: number;
  /** The id and the extensions of priority. */
  _priority?: Element;
}
/** The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account. */
export const AccountCoverage: FhirSchema<AccountCoverage> = backbone(
  'AccountCoverage',
  'The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account.',
  () => ({
    coverage: one(
      Reference,
      'The party(s), such as insurances, that may contribute to the payment of this account. Refers to: Coverage.'
    ),
    priority: one(positiveInt, 'The priority of the coverage in the context of this account.'),
  }),
  { required: ['coverage'] }
);

/** The parties ultimately responsible for balancing the Account. */
export interface AccountGuarantor extends BackboneElement {
  /** Responsible entity. Refers to: Patient, RelatedPerson, Organization. */
  party: Reference;
  /** Credit or other hold applied. */
  onHold?: boolean;
  /** The id and the extensions of onHold. */
  _onHold?: Element;
  /** Guarantee account during. */
  period?: Period;
}
/** The parties ultimately responsible for balancing the Account. */
export const AccountGuarantor: FhirSchema<AccountGuarantor> = backbone(
  'AccountGuarantor',
  'The parties ultimately responsible for balancing the Account.',
  () => ({
    party: one(Reference, 'Responsible entity. Refers to: Patient, RelatedPerson, Organization.'),
    onHold: one(boolean, 'Credit or other hold applied.'),
    period: one(Period, 'Guarantee account during.'),
  }),
  { required: ['party'] }
);

/** A financial tool for tracking value accrued for a particular purpose. */
export interface Account extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Account';
  /** Account number. */
  identifier?: Identifier[];
  /** Indicates whether the account is presently used/usable or not. */
  status: 'active' | 'inactive' | 'entered-in-error' | 'on-hold' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** E.g. patient, expense, depreciation. */
  type?: CodeableConcept;
  /** Human-readable label. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The entity that caused the expenses. Refers to: Patient, Device, Practitioner, PractitionerRole, Location, HealthcareService, Organization. */
  subject?: Reference[];
  /** Transaction window. */
  servicePeriod?: Period;
  /** The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account. */
  coverage?: AccountCoverage[];
  /** Entity managing the Account. Refers to: Organization. */
  owner?: Reference;
  /** Explanation of purpose/use. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The parties ultimately responsible for balancing the Account. */
  guarantor?: AccountGuarantor[];
  /** Reference to a parent Account. Refers to: Account. */
  partOf?: Reference;
}
/** A financial tool for tracking value accrued for a particular purpose. */
export const Account: FhirSchema<Account> = domainResource(
  'Account',
  'A financial tool for tracking value accrued for a particular purpose.',
  () => ({
    identifier: many(Identifier, 'Account number.'),
    status: one(
      oneOf('active', 'inactive', 'entered-in-error', 'on-hold', 'unknown'),
      'Indicates whether the account is presently used/usable or not.'
    ),
    type: one(CodeableConcept, 'E.g. patient, expense, depreciation.'),
    name: one(string, 'Human-readable label.'),
    subject: many(
      Reference,
      'The entity that caused the expenses. Refers to: Patient, Device, Practitioner, PractitionerRole, Location, HealthcareService, Organization.'
    ),
    servicePeriod: one(Period, 'Transaction window.'),
    coverage: many(
      AccountCoverage,
      'The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account.'
    ),
    owner: one(Reference, 'Entity managing the Account. Refers to: Organization.'),
    description: one(string, 'Explanation of purpose/use.'),
    guarantor: many(AccountGuarantor, 'The parties ultimately responsible for balancing the Account.'),
    partOf: one(Reference, 'Reference to a parent Account. Refers to: Account.'),
  }),
  { required: ['status'] }
);
