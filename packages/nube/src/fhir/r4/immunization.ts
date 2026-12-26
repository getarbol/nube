// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, one, oneOf, positiveInt, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Who performed event. */
export interface ImmunizationPerformer extends BackboneElement {
  /** What type of performance was done. */
  function?: CodeableConcept;
  /** Individual or organization who was performing. Refers to: Practitioner, PractitionerRole, Organization. */
  actor: Reference;
}
/** Who performed event. */
export const ImmunizationPerformer: FhirSchema<ImmunizationPerformer> = backbone(
  'ImmunizationPerformer',
  'Who performed event.',
  () => ({
    function: one(CodeableConcept, 'What type of performance was done.'),
    actor: one(
      Reference,
      'Individual or organization who was performing. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
  }),
  { required: ['actor'] }
);

/** Educational material presented to patient. */
export interface ImmunizationEducation extends BackboneElement {
  /** Educational material document identifier. */
  documentType?: string;
  /** The id and the extensions of documentType. */
  _documentType?: Element;
  /** Educational material reference pointer. */
  reference?: string;
  /** The id and the extensions of reference. */
  _reference?: Element;
  /** Educational material publication date. */
  publicationDate?: string;
  /** The id and the extensions of publicationDate. */
  _publicationDate?: Element;
  /** Educational material presentation date. */
  presentationDate?: string;
  /** The id and the extensions of presentationDate. */
  _presentationDate?: Element;
}
/** Educational material presented to patient. */
export const ImmunizationEducation: FhirSchema<ImmunizationEducation> = backbone(
  'ImmunizationEducation',
  'Educational material presented to patient.',
  () => ({
    documentType: one(string, 'Educational material document identifier.'),
    reference: one(uri, 'Educational material reference pointer.'),
    publicationDate: one(dateTime, 'Educational material publication date.'),
    presentationDate: one(dateTime, 'Educational material presentation date.'),
  })
);

/** Details of a reaction that follows immunization. */
export interface ImmunizationReaction extends BackboneElement {
  /** When reaction started. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Additional information on reaction. Refers to: Observation. */
  detail?: Reference;
  /** Indicates self-reported reaction. */
  reported?: boolean;
  /** The id and the extensions of reported. */
  _reported?: Element;
}
/** Details of a reaction that follows immunization. */
export const ImmunizationReaction: FhirSchema<ImmunizationReaction> = backbone(
  'ImmunizationReaction',
  'Details of a reaction that follows immunization.',
  () => ({
    date: one(dateTime, 'When reaction started.'),
    detail: one(Reference, 'Additional information on reaction. Refers to: Observation.'),
    reported: one(boolean, 'Indicates self-reported reaction.'),
  })
);

/** Protocol followed by the provider. */
export interface ImmunizationProtocolApplied extends BackboneElement {
  /** Name of vaccine series. */
  series?: string;
  /** The id and the extensions of series. */
  _series?: Element;
  /** Who is responsible for publishing the recommendations. Refers to: Organization. */
  authority?: Reference;
  /** Vaccine preventatable disease being targetted. */
  targetDisease?: CodeableConcept[];
  /** Dose number within series. */
  doseNumberPositiveInt?: number;
  /** The id and the extensions of doseNumberPositiveInt. */
  _doseNumberPositiveInt?: Element;
  /** Dose number within series. */
  doseNumberString?: string;
  /** The id and the extensions of doseNumberString. */
  _doseNumberString?: Element;
  /** Recommended number of doses for immunity. */
  seriesDosesPositiveInt?: number;
  /** The id and the extensions of seriesDosesPositiveInt. */
  _seriesDosesPositiveInt?: Element;
  /** Recommended number of doses for immunity. */
  seriesDosesString?: string;
  /** The id and the extensions of seriesDosesString. */
  _seriesDosesString?: Element;
}
/** Protocol followed by the provider. */
export const ImmunizationProtocolApplied: FhirSchema<ImmunizationProtocolApplied> = backbone(
  'ImmunizationProtocolApplied',
  'Protocol followed by the provider.',
  () => ({
    series: one(string, 'Name of vaccine series.'),
    authority: one(
      Reference,
      'Who is responsible for publishing the recommendations. Refers to: Organization.'
    ),
    targetDisease: many(CodeableConcept, 'Vaccine preventatable disease being targetted.'),
    doseNumberPositiveInt: one(positiveInt, 'Dose number within series.'),
    doseNumberString: one(string, 'Dose number within series.'),
    seriesDosesPositiveInt: one(positiveInt, 'Recommended number of doses for immunity.'),
    seriesDosesString: one(string, 'Recommended number of doses for immunity.'),
  }),
  {
    choices: { 'seriesDoses[x]': ['seriesDosesPositiveInt', 'seriesDosesString'] },
    requiredChoices: { 'doseNumber[x]': ['doseNumberPositiveInt', 'doseNumberString'] },
  }
);

/** Describes the event of a patient being administered a vaccine or a record of an immunization as reported by a patient, a clinician or another party. */
export interface Immunization extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Immunization';
  /** Business identifier. */
  identifier?: Identifier[];
  /** Indicates the current status of the immunization event. */
  status: 'completed' | 'entered-in-error' | 'not-done';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason not done. */
  statusReason?: CodeableConcept;
  /** Vaccine product administered. */
  vaccineCode: CodeableConcept;
  /** Who was immunized. Refers to: Patient. */
  patient: Reference;
  /** Encounter immunization was part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Vaccine administration date. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** Vaccine administration date. */
  occurrenceString?: string;
  /** The id and the extensions of occurrenceString. */
  _occurrenceString?: Element;
  /** When the immunization was first captured in the subject's record. */
  recorded?: string;
  /** The id and the extensions of recorded. */
  _recorded?: Element;
  /** Indicates context the data was recorded in. */
  primarySource?: boolean;
  /** The id and the extensions of primarySource. */
  _primarySource?: Element;
  /** Indicates the source of a secondarily reported record. */
  reportOrigin?: CodeableConcept;
  /** Where immunization occurred. Refers to: Location. */
  location?: Reference;
  /** Vaccine manufacturer. Refers to: Organization. */
  manufacturer?: Reference;
  /** Vaccine lot number. */
  lotNumber?: string;
  /** The id and the extensions of lotNumber. */
  _lotNumber?: Element;
  /** Vaccine expiration date. */
  expirationDate?: string;
  /** The id and the extensions of expirationDate. */
  _expirationDate?: Element;
  /** Body site vaccine was administered. */
  site?: CodeableConcept;
  /** How vaccine entered body. */
  route?: CodeableConcept;
  /** Amount of vaccine administered. */
  doseQuantity?: Quantity;
  /** Who performed event. */
  performer?: ImmunizationPerformer[];
  /** Additional immunization notes. */
  note?: Annotation[];
  /** Why immunization occurred. */
  reasonCode?: CodeableConcept[];
  /** Why immunization occurred. Refers to: Condition, Observation, DiagnosticReport. */
  reasonReference?: Reference[];
  /** Dose potency. */
  isSubpotent?: boolean;
  /** The id and the extensions of isSubpotent. */
  _isSubpotent?: Element;
  /** Reason for being subpotent. */
  subpotentReason?: CodeableConcept[];
  /** Educational material presented to patient. */
  education?: ImmunizationEducation[];
  /** Patient eligibility for a vaccination program. */
  programEligibility?: CodeableConcept[];
  /** Funding source for the vaccine. */
  fundingSource?: CodeableConcept;
  /** Details of a reaction that follows immunization. */
  reaction?: ImmunizationReaction[];
  /** Protocol followed by the provider. */
  protocolApplied?: ImmunizationProtocolApplied[];
}
/** Describes the event of a patient being administered a vaccine or a record of an immunization as reported by a patient, a clinician or another party. */
export const Immunization: FhirSchema<Immunization> = domainResource(
  'Immunization',
  'Describes the event of a patient being administered a vaccine or a record of an immunization as reported by a patient, a clinician or another party.',
  () => ({
    identifier: many(Identifier, 'Business identifier.'),
    status: one(
      oneOf('completed', 'entered-in-error', 'not-done'),
      'Indicates the current status of the immunization event.'
    ),
    statusReason: one(CodeableConcept, 'Reason not done.'),
    vaccineCode: one(CodeableConcept, 'Vaccine product administered.'),
    patient: one(Reference, 'Who was immunized. Refers to: Patient.'),
    encounter: one(Reference, 'Encounter immunization was part of. Refers to: Encounter.'),
    occurrenceDateTime: one(dateTime, 'Vaccine administration date.'),
    occurrenceString: one(string, 'Vaccine administration date.'),
    recorded: one(dateTime, "When the immunization was first captured in the subject's record."),
    primarySource: one(boolean, 'Indicates context the data was recorded in.'),
    reportOrigin: one(CodeableConcept, 'Indicates the source of a secondarily reported record.'),
    location: one(Reference, 'Where immunization occurred. Refers to: Location.'),
    manufacturer: one(Reference, 'Vaccine manufacturer. Refers to: Organization.'),
    lotNumber: one(string, 'Vaccine lot number.'),
    expirationDate: one(date, 'Vaccine expiration date.'),
    site: one(CodeableConcept, 'Body site vaccine was administered.'),
    route: one(CodeableConcept, 'How vaccine entered body.'),
    doseQuantity: one(Quantity, 'Amount of vaccine administered.'),
    performer: many(ImmunizationPerformer, 'Who performed event.'),
    note: many(Annotation, 'Additional immunization notes.'),
    reasonCode: many(CodeableConcept, 'Why immunization occurred.'),
    reasonReference: many(
      Reference,
      'Why immunization occurred. Refers to: Condition, Observation, DiagnosticReport.'
    ),
    isSubpotent: one(boolean, 'Dose potency.'),
    subpotentReason: many(CodeableConcept, 'Reason for being subpotent.'),
    education: many(ImmunizationEducation, 'Educational material presented to patient.'),
    programEligibility: many(CodeableConcept, 'Patient eligibility for a vaccination program.'),
    fundingSource: one(CodeableConcept, 'Funding source for the vaccine.'),
    reaction: many(ImmunizationReaction, 'Details of a reaction that follows immunization.'),
    protocolApplied: many(ImmunizationProtocolApplied, 'Protocol followed by the provider.'),
  }),
  {
    required: ['status', 'vaccineCode', 'patient'],
    requiredChoices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrenceString'] },
  }
);
