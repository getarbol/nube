// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { Address, Attachment, CodeableConcept, ContactPoint, HumanName, Identifier, Period, Reference } from './datatypes';

/** Certification, licenses, or training pertaining to the provision of care. */
export type PractitionerQualification = R4.PractitionerQualification;
export const PractitionerQualification: FhirSchema<PractitionerQualification> = backbone("PractitionerQualification", "Certification, licenses, or training pertaining to the provision of care.", () => ({
  identifier: many(Identifier, "An identifier for this qualification for the practitioner."),
  code: one(CodeableConcept, "Coded representation of the qualification."),
  period: one(Period, "Period during which the qualification is valid."),
  issuer: one(Reference, "Organization that regulates and issues the qualification. Refers to: Organization."),
}), { required: ["code"] });

/** A person who is directly or indirectly involved in the provisioning of healthcare. */
export type Practitioner = R4.Practitioner;
export const Practitioner: FhirSchema<Practitioner> = domainResource("Practitioner", "A person who is directly or indirectly involved in the provisioning of healthcare.", () => ({
  identifier: many(Identifier, "An identifier for the person as this agent."),
  active: one(boolean, "Whether this practitioner's record is in active use."),
  name: many(HumanName, "The name(s) associated with the practitioner."),
  telecom: many(ContactPoint, "A contact detail for the practitioner (that apply to all roles)."),
  address: many(Address, "Address(es) of the practitioner that are not role specific (typically home address)."),
  gender: one(oneOf("male", "female", "other", "unknown"), "Administrative Gender - the gender that the person is considered to have for administration and record keeping purposes."),
  birthDate: one(date, "The date on which the practitioner was born."),
  photo: many(Attachment, "Image of the person."),
  qualification: many(PractitionerQualification, "Certification, licenses, or training pertaining to the provision of care."),
  communication: many(CodeableConcept, "A language the practitioner can use in patient communication."),
}));

