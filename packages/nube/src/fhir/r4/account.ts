// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account. */
export type AccountCoverage = R4.AccountCoverage;
export const AccountCoverage: FhirSchema<AccountCoverage> = backbone("AccountCoverage", "The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account.", () => ({
  coverage: one(Reference, "The party(s), such as insurances, that may contribute to the payment of this account. Refers to: Coverage."),
  priority: one(positiveInt, "The priority of the coverage in the context of this account."),
}), { required: ["coverage"] });

/** The parties ultimately responsible for balancing the Account. */
export type AccountGuarantor = R4.AccountGuarantor;
export const AccountGuarantor: FhirSchema<AccountGuarantor> = backbone("AccountGuarantor", "The parties ultimately responsible for balancing the Account.", () => ({
  party: one(Reference, "Responsible entity. Refers to: Patient, RelatedPerson, Organization."),
  onHold: one(boolean, "Credit or other hold applied."),
  period: one(Period, "Guarantee account during."),
}), { required: ["party"] });

/** A financial tool for tracking value accrued for a particular purpose. */
export type Account = R4.Account;
export const Account: FhirSchema<Account> = domainResource("Account", "A financial tool for tracking value accrued for a particular purpose.", () => ({
  identifier: many(Identifier, "Account number."),
  status: one(oneOf("active", "inactive", "entered-in-error", "on-hold", "unknown"), "Indicates whether the account is presently used/usable or not."),
  type: one(CodeableConcept, "E.g. patient, expense, depreciation."),
  name: one(string, "Human-readable label."),
  subject: many(Reference, "The entity that caused the expenses. Refers to: Patient, Device, Practitioner, PractitionerRole, Location, HealthcareService, Organization."),
  servicePeriod: one(Period, "Transaction window."),
  coverage: many(AccountCoverage, "The party(s) that are responsible for covering the payment of this account, and what order should they be applied to the account."),
  owner: one(Reference, "Entity managing the Account. Refers to: Organization."),
  description: one(string, "Explanation of purpose/use."),
  guarantor: many(AccountGuarantor, "The parties ultimately responsible for balancing the Account."),
  partOf: one(Reference, "Reference to a parent Account. Refers to: Account."),
}), { required: ["status"] });

