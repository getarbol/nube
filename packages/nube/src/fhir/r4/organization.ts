// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Address, CodeableConcept, ContactPoint, HumanName, Identifier, Reference } from './datatypes';

/** Contact for the organization for a certain purpose. */
export type OrganizationContact = R4.OrganizationContact;
export const OrganizationContact: FhirSchema<OrganizationContact> = backbone("OrganizationContact", "Contact for the organization for a certain purpose.", () => ({
  purpose: one(CodeableConcept, "The type of contact."),
  name: one(HumanName, "A name associated with the contact."),
  telecom: many(ContactPoint, "Contact details (telephone, email, etc.) for a contact."),
  address: one(Address, "Visiting or postal addresses for the contact."),
}));

/** A formally or informally recognized grouping of people or organizations formed for the purpose of achieving some form of collective action. */
export type Organization = R4.Organization;
export const Organization: FhirSchema<Organization> = domainResource("Organization", "A formally or informally recognized grouping of people or organizations formed for the purpose of achieving some form of collective action.", () => ({
  identifier: many(Identifier, "Identifies this organization across multiple systems."),
  active: one(boolean, "Whether the organization's record is still in active use."),
  type: many(CodeableConcept, "Kind of organization."),
  name: one(string, "Name used for the organization."),
  alias: many(string, "A list of alternate names that the organization is known as, or was known as in the past."),
  telecom: many(ContactPoint, "A contact detail for the organization."),
  address: many(Address, "An address for the organization."),
  partOf: one(Reference, "The organization of which this organization forms a part. Refers to: Organization."),
  contact: many(OrganizationContact, "Contact for the organization for a certain purpose."),
  endpoint: many(Reference, "Technical endpoints providing access to services operated for the organization. Refers to: Endpoint."),
}));

