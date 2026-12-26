// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, integer, many, one, oneOf } from '../fields';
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

/** A contact party (e.g. guardian, partner, friend) for the patient. */
export interface PatientContact extends BackboneElement {
  /** The kind of relationship. */
  relationship?: CodeableConcept[];
  /** A name associated with the contact person. */
  name?: HumanName;
  /** A contact detail for the person. */
  telecom?: ContactPoint[];
  /** Address for the contact person. */
  address?: Address;
  /** Administrative Gender - the gender that the contact person is considered to have for administration and record keeping purposes. */
  gender?: 'male' | 'female' | 'other' | 'unknown';
  /** The id and the extensions of gender. */
  _gender?: Element;
  /** Organization that is associated with the contact. Refers to: Organization. */
  organization?: Reference;
  /** The period during which this contact person or organization is valid to be contacted relating to this patient. */
  period?: Period;
}
/** A contact party (e.g. guardian, partner, friend) for the patient. */
export const PatientContact: FhirSchema<PatientContact> = backbone(
  'PatientContact',
  'A contact party (e.g. guardian, partner, friend) for the patient.',
  () => ({
    relationship: many(CodeableConcept, 'The kind of relationship.'),
    name: one(HumanName, 'A name associated with the contact person.'),
    telecom: many(ContactPoint, 'A contact detail for the person.'),
    address: one(Address, 'Address for the contact person.'),
    gender: one(
      oneOf('male', 'female', 'other', 'unknown'),
      'Administrative Gender - the gender that the contact person is considered to have for administration and record keeping purposes.'
    ),
    organization: one(
      Reference,
      'Organization that is associated with the contact. Refers to: Organization.'
    ),
    period: one(
      Period,
      'The period during which this contact person or organization is valid to be contacted relating to this patient.'
    ),
  })
);

/** A language which may be used to communicate with the patient about his or her health. */
export interface PatientCommunication extends BackboneElement {
  /** The language which can be used to communicate with the patient about his or her health. */
  language: CodeableConcept;
  /** Language preference indicator. */
  preferred?: boolean;
  /** The id and the extensions of preferred. */
  _preferred?: Element;
}
/** A language which may be used to communicate with the patient about his or her health. */
export const PatientCommunication: FhirSchema<PatientCommunication> = backbone(
  'PatientCommunication',
  'A language which may be used to communicate with the patient about his or her health.',
  () => ({
    language: one(
      CodeableConcept,
      'The language which can be used to communicate with the patient about his or her health.'
    ),
    preferred: one(boolean, 'Language preference indicator.'),
  }),
  { required: ['language'] }
);

/** Link to another patient resource that concerns the same actual person. */
export interface PatientLink extends BackboneElement {
  /** The other patient or related person resource that the link refers to. Refers to: Patient, RelatedPerson. */
  other: Reference;
  /** The type of link between this patient resource and another patient resource. */
  type: 'replaced-by' | 'replaces' | 'refer' | 'seealso';
  /** The id and the extensions of type. */
  _type?: Element;
}
/** Link to another patient resource that concerns the same actual person. */
export const PatientLink: FhirSchema<PatientLink> = backbone(
  'PatientLink',
  'Link to another patient resource that concerns the same actual person.',
  () => ({
    other: one(
      Reference,
      'The other patient or related person resource that the link refers to. Refers to: Patient, RelatedPerson.'
    ),
    type: one(
      oneOf('replaced-by', 'replaces', 'refer', 'seealso'),
      'The type of link between this patient resource and another patient resource.'
    ),
  }),
  { required: ['other', 'type'] }
);

/** Demographics and other administrative information about an individual or animal receiving care or other health-related services. */
export interface Patient extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Patient';
  /** An identifier for this patient. */
  identifier?: Identifier[];
  /** Whether this patient's record is in active use. */
  active?: boolean;
  /** The id and the extensions of active. */
  _active?: Element;
  /** A name associated with the patient. */
  name?: HumanName[];
  /** A contact detail for the individual. */
  telecom?: ContactPoint[];
  /** Administrative Gender - the gender that the patient is considered to have for administration and record keeping purposes. */
  gender?: 'male' | 'female' | 'other' | 'unknown';
  /** The id and the extensions of gender. */
  _gender?: Element;
  /** The date of birth for the individual. */
  birthDate?: string;
  /** The id and the extensions of birthDate. */
  _birthDate?: Element;
  /** Indicates if the individual is deceased or not. */
  deceasedBoolean?: boolean;
  /** The id and the extensions of deceasedBoolean. */
  _deceasedBoolean?: Element;
  /** Indicates if the individual is deceased or not. */
  deceasedDateTime?: string;
  /** The id and the extensions of deceasedDateTime. */
  _deceasedDateTime?: Element;
  /** An address for the individual. */
  address?: Address[];
  /** Marital (civil) status of a patient. */
  maritalStatus?: CodeableConcept;
  /** Whether patient is part of a multiple birth. */
  multipleBirthBoolean?: boolean;
  /** The id and the extensions of multipleBirthBoolean. */
  _multipleBirthBoolean?: Element;
  /** Whether patient is part of a multiple birth. */
  multipleBirthInteger?: number;
  /** The id and the extensions of multipleBirthInteger. */
  _multipleBirthInteger?: Element;
  /** Image of the patient. */
  photo?: Attachment[];
  /** A contact party (e.g. guardian, partner, friend) for the patient. */
  contact?: PatientContact[];
  /** A language which may be used to communicate with the patient about his or her health. */
  communication?: PatientCommunication[];
  /** Patient's nominated primary care provider. Refers to: Organization, Practitioner, PractitionerRole. */
  generalPractitioner?: Reference[];
  /** Organization that is the custodian of the patient record. Refers to: Organization. */
  managingOrganization?: Reference;
  /** Link to another patient resource that concerns the same actual person. */
  link?: PatientLink[];
}
/** Demographics and other administrative information about an individual or animal receiving care or other health-related services. */
export const Patient: FhirSchema<Patient> = domainResource(
  'Patient',
  'Demographics and other administrative information about an individual or animal receiving care or other health-related services.',
  () => ({
    identifier: many(Identifier, 'An identifier for this patient.'),
    active: one(boolean, "Whether this patient's record is in active use."),
    name: many(HumanName, 'A name associated with the patient.'),
    telecom: many(ContactPoint, 'A contact detail for the individual.'),
    gender: one(
      oneOf('male', 'female', 'other', 'unknown'),
      'Administrative Gender - the gender that the patient is considered to have for administration and record keeping purposes.'
    ),
    birthDate: one(date, 'The date of birth for the individual.'),
    deceasedBoolean: one(boolean, 'Indicates if the individual is deceased or not.'),
    deceasedDateTime: one(dateTime, 'Indicates if the individual is deceased or not.'),
    address: many(Address, 'An address for the individual.'),
    maritalStatus: one(CodeableConcept, 'Marital (civil) status of a patient.'),
    multipleBirthBoolean: one(boolean, 'Whether patient is part of a multiple birth.'),
    multipleBirthInteger: one(integer, 'Whether patient is part of a multiple birth.'),
    photo: many(Attachment, 'Image of the patient.'),
    contact: many(PatientContact, 'A contact party (e.g. guardian, partner, friend) for the patient.'),
    communication: many(
      PatientCommunication,
      'A language which may be used to communicate with the patient about his or her health.'
    ),
    generalPractitioner: many(
      Reference,
      "Patient's nominated primary care provider. Refers to: Organization, Practitioner, PractitionerRole."
    ),
    managingOrganization: one(
      Reference,
      'Organization that is the custodian of the patient record. Refers to: Organization.'
    ),
    link: many(PatientLink, 'Link to another patient resource that concerns the same actual person.'),
  }),
  {
    choices: {
      'deceased[x]': ['deceasedBoolean', 'deceasedDateTime'],
      'multipleBirth[x]': ['multipleBirthBoolean', 'multipleBirthInteger'],
    },
  }
);
