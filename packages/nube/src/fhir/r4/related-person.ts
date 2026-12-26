// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { Address, Attachment, CodeableConcept, ContactPoint, HumanName, Identifier, Period, Reference } from './datatypes';

/** A language which may be used to communicate with about the patient's health. */
export type RelatedPersonCommunication = R4.RelatedPersonCommunication;
export const RelatedPersonCommunication: FhirSchema<RelatedPersonCommunication> = backbone("RelatedPersonCommunication", "A language which may be used to communicate with about the patient's health.", () => ({
  language: one(CodeableConcept, "The language which can be used to communicate with the patient about his or her health."),
  preferred: one(boolean, "Language preference indicator."),
}), { required: ["language"] });

/** Information about a person that is involved in the care for a patient, but who is not the target of healthcare, nor has a formal responsibility in the care process. */
export type RelatedPerson = R4.RelatedPerson;
export const RelatedPerson: FhirSchema<RelatedPerson> = domainResource("RelatedPerson", "Information about a person that is involved in the care for a patient, but who is not the target of healthcare, nor has a formal responsibility in the care process.", () => ({
  identifier: many(Identifier, "A human identifier for this person."),
  active: one(boolean, "Whether this related person's record is in active use."),
  patient: one(Reference, "The patient this person is related to. Refers to: Patient."),
  relationship: many(CodeableConcept, "The nature of the relationship."),
  name: many(HumanName, "A name associated with the person."),
  telecom: many(ContactPoint, "A contact detail for the person."),
  gender: one(oneOf("male", "female", "other", "unknown"), "Administrative Gender - the gender that the person is considered to have for administration and record keeping purposes."),
  birthDate: one(date, "The date on which the related person was born."),
  address: many(Address, "Address where the related person can be contacted or visited."),
  photo: many(Attachment, "Image of the person."),
  period: one(Period, "Period of time that this relationship is considered valid."),
  communication: many(RelatedPersonCommunication, "A language which may be used to communicate with about the patient's health."),
}), { required: ["patient"] });

