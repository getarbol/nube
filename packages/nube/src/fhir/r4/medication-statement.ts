// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Dosage, Identifier, Period, Reference } from './datatypes';

/** A record of a medication that is being consumed by a patient. */
export interface MedicationStatement extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicationStatement';
  /** External identifier. */
  identifier?: Identifier[];
  /** Fulfils plan, proposal or order. Refers to: MedicationRequest, CarePlan, ServiceRequest. */
  basedOn?: Reference[];
  /** Part of referenced event. Refers to: MedicationAdministration, MedicationDispense, MedicationStatement, Procedure, Observation. */
  partOf?: Reference[];
  /** A code representing the patient or other source's judgment about the state of the medication used that this statement is about. */
  status:
    | 'active'
    | 'completed'
    | 'entered-in-error'
    | 'intended'
    | 'stopped'
    | 'on-hold'
    | 'unknown'
    | 'not-taken';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept[];
  /** Type of medication usage. */
  category?: CodeableConcept;
  /** What medication was taken. Refers to: Medication. */
  medicationCodeableConcept?: CodeableConcept;
  /** What medication was taken. Refers to: Medication. */
  medicationReference?: Reference;
  /** Who is/was taking the medication. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter / Episode associated with MedicationStatement. Refers to: Encounter, EpisodeOfCare. */
  context?: Reference;
  /** The date/time or interval when the medication is/was/will be taken. */
  effectiveDateTime?: string;
  /** The id and the extensions of effectiveDateTime. */
  _effectiveDateTime?: Element;
  /** The date/time or interval when the medication is/was/will be taken. */
  effectivePeriod?: Period;
  /** When the statement was asserted? */
  dateAsserted?: string;
  /** The id and the extensions of dateAsserted. */
  _dateAsserted?: Element;
  /** Person or organization that provided the information about the taking of this medication. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization. */
  informationSource?: Reference;
  /** Additional supporting information. */
  derivedFrom?: Reference[];
  /** Reason for why the medication is being/was taken. */
  reasonCode?: CodeableConcept[];
  /** Condition or observation that supports why the medication is being/was taken. Refers to: Condition, Observation, DiagnosticReport. */
  reasonReference?: Reference[];
  /** Further information about the statement. */
  note?: Annotation[];
  /** Details of how medication is/was taken or should be taken. */
  dosage?: Dosage[];
}
/** A record of a medication that is being consumed by a patient. */
export const MedicationStatement: FhirSchema<MedicationStatement> = domainResource(
  'MedicationStatement',
  'A record of a medication that is being consumed by a patient.',
  () => ({
    identifier: many(Identifier, 'External identifier.'),
    basedOn: many(
      Reference,
      'Fulfils plan, proposal or order. Refers to: MedicationRequest, CarePlan, ServiceRequest.'
    ),
    partOf: many(
      Reference,
      'Part of referenced event. Refers to: MedicationAdministration, MedicationDispense, MedicationStatement, Procedure, Observation.'
    ),
    status: one(
      oneOf(
        'active',
        'completed',
        'entered-in-error',
        'intended',
        'stopped',
        'on-hold',
        'unknown',
        'not-taken'
      ),
      "A code representing the patient or other source's judgment about the state of the medication used that this statement is about."
    ),
    statusReason: many(CodeableConcept, 'Reason for current status.'),
    category: one(CodeableConcept, 'Type of medication usage.'),
    medicationCodeableConcept: one(CodeableConcept, 'What medication was taken. Refers to: Medication.'),
    medicationReference: one(Reference, 'What medication was taken. Refers to: Medication.'),
    subject: one(Reference, 'Who is/was taking the medication. Refers to: Patient, Group.'),
    context: one(
      Reference,
      'Encounter / Episode associated with MedicationStatement. Refers to: Encounter, EpisodeOfCare.'
    ),
    effectiveDateTime: one(dateTime, 'The date/time or interval when the medication is/was/will be taken.'),
    effectivePeriod: one(Period, 'The date/time or interval when the medication is/was/will be taken.'),
    dateAsserted: one(dateTime, 'When the statement was asserted?'),
    informationSource: one(
      Reference,
      'Person or organization that provided the information about the taking of this medication. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization.'
    ),
    derivedFrom: many(Reference, 'Additional supporting information.'),
    reasonCode: many(CodeableConcept, 'Reason for why the medication is being/was taken.'),
    reasonReference: many(
      Reference,
      'Condition or observation that supports why the medication is being/was taken. Refers to: Condition, Observation, DiagnosticReport.'
    ),
    note: many(Annotation, 'Further information about the statement.'),
    dosage: many(Dosage, 'Details of how medication is/was taken or should be taken.'),
  }),
  {
    required: ['status', 'subject'],
    choices: { 'effective[x]': ['effectiveDateTime', 'effectivePeriod'] },
    requiredChoices: { 'medication[x]': ['medicationCodeableConcept', 'medicationReference'] },
  }
);
