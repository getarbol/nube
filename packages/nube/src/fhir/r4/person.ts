// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { Address, Attachment, ContactPoint, HumanName, Identifier, Reference } from './datatypes';

/** Link to a resource that concerns the same actual person. */
export type PersonLink = R4.PersonLink;
export const PersonLink: FhirSchema<PersonLink> = backbone("PersonLink", "Link to a resource that concerns the same actual person.", () => ({
  target: one(Reference, "The resource to which this actual person is associated. Refers to: Patient, Practitioner, RelatedPerson, Person."),
  assurance: one(oneOf("level1", "level2", "level3", "level4"), "Level of assurance that this link is associated with the target resource."),
}), { required: ["target"] });

/** Demographics and administrative information about a person independent of a specific health-related context. */
export type Person = R4.Person;
export const Person: FhirSchema<Person> = domainResource("Person", "Demographics and administrative information about a person independent of a specific health-related context.", () => ({
  identifier: many(Identifier, "A human identifier for this person."),
  name: many(HumanName, "A name associated with the person."),
  telecom: many(ContactPoint, "A contact detail for the person."),
  gender: one(oneOf("male", "female", "other", "unknown"), "Administrative Gender."),
  birthDate: one(date, "The date on which the person was born."),
  address: many(Address, "One or more addresses for the person."),
  photo: one(Attachment, "Image of the person."),
  managingOrganization: one(Reference, "The organization that is the custodian of the person record. Refers to: Organization."),
  active: one(boolean, "This person's record is in active use."),
  link: many(PersonLink, "Link to a resource that concerns the same actual person."),
}));

