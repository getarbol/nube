// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Address,
  Attachment,
  CodeableConcept,
  ContactPoint,
  HumanName,
  Identifier,
  Period,
  Reference,
} from './datatypes';
import type { BackboneElement } from './extension';

/** A language which may be used to communicate with about the patient's health. */
export interface RelatedPersonCommunication extends BackboneElement {
  /** The language which can be used to communicate with the patient about his or her health. */
  language: CodeableConcept;
  /** Language preference indicator. */
  preferred?: boolean;
  /** The id and the extensions of preferred. */
  _preferred?: Element;
}
/** A language which may be used to communicate with about the patient's health. */
export const RelatedPersonCommunication: FhirSchema<RelatedPersonCommunication> = backbone(
  'RelatedPersonCommunication',
  "A language which may be used to communicate with about the patient's health.",
  () => ({
    language: one(
      CodeableConcept,
      'The language which can be used to communicate with the patient about his or her health.'
    ),
    preferred: one(boolean, 'Language preference indicator.'),
  }),
  { required: ['language'] }
);

/** Information about a person that is involved in the care for a patient, but who is not the target of healthcare, nor has a formal responsibility in the care process. */
export interface RelatedPerson extends DomainResource {
  /** Which resource it is. */
  resourceType: 'RelatedPerson';
  /** A human identifier for this person. */
  identifier?: Identifier[];
  /** Whether this related person's record is in active use. */
  active?: boolean;
  /** The id and the extensions of active. */
  _active?: Element;
  /** The patient this person is related to. Refers to: Patient. */
  patient: Reference;
  /** The nature of the relationship. */
  relationship?: CodeableConcept[];
  /** A name associated with the person. */
  name?: HumanName[];
  /** A contact detail for the person. */
  telecom?: ContactPoint[];
  /** Administrative Gender - the gender that the person is considered to have for administration and record keeping purposes. */
  gender?: 'male' | 'female' | 'other' | 'unknown';
  /** The id and the extensions of gender. */
  _gender?: Element;
  /** The date on which the related person was born. */
  birthDate?: string;
  /** The id and the extensions of birthDate. */
  _birthDate?: Element;
  /** Address where the related person can be contacted or visited. */
  address?: Address[];
  /** Image of the person. */
  photo?: Attachment[];
  /** Period of time that this relationship is considered valid. */
  period?: Period;
  /** A language which may be used to communicate with about the patient's health. */
  communication?: RelatedPersonCommunication[];
}
/** Information about a person that is involved in the care for a patient, but who is not the target of healthcare, nor has a formal responsibility in the care process. */
export const RelatedPerson: FhirSchema<RelatedPerson> = domainResource(
  'RelatedPerson',
  'Information about a person that is involved in the care for a patient, but who is not the target of healthcare, nor has a formal responsibility in the care process.',
  () => ({
    identifier: many(Identifier, 'A human identifier for this person.'),
    active: one(boolean, "Whether this related person's record is in active use."),
    patient: one(Reference, 'The patient this person is related to. Refers to: Patient.'),
    relationship: many(CodeableConcept, 'The nature of the relationship.'),
    name: many(HumanName, 'A name associated with the person.'),
    telecom: many(ContactPoint, 'A contact detail for the person.'),
    gender: one(
      oneOf('male', 'female', 'other', 'unknown'),
      'Administrative Gender - the gender that the person is considered to have for administration and record keeping purposes.'
    ),
    birthDate: one(date, 'The date on which the related person was born.'),
    address: many(Address, 'Address where the related person can be contacted or visited.'),
    photo: many(Attachment, 'Image of the person.'),
    period: one(Period, 'Period of time that this relationship is considered valid.'),
    communication: many(
      RelatedPersonCommunication,
      "A language which may be used to communicate with about the patient's health."
    ),
  }),
  { required: ['patient'] }
);
