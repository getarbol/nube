// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Who performed the medication administration and what they did. */
export interface MedicationAdministrationPerformer extends BackboneElement {
  /** Type of performance. */
  function?: CodeableConcept;
  /** Who performed the medication administration. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson, Device. */
  actor: Reference;
}
/** Who performed the medication administration and what they did. */
export const MedicationAdministrationPerformer: FhirSchema<MedicationAdministrationPerformer> = backbone(
  'MedicationAdministrationPerformer',
  'Who performed the medication administration and what they did.',
  () => ({
    function: one(CodeableConcept, 'Type of performance.'),
    actor: one(
      Reference,
      'Who performed the medication administration. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson, Device.'
    ),
  }),
  { required: ['actor'] }
);

/** Details of how medication was taken. */
export interface MedicationAdministrationDosage extends BackboneElement {
  /** Free text dosage instructions e.g. SIG. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Body site administered to. */
  site?: CodeableConcept;
  /** Path of substance into body. */
  route?: CodeableConcept;
  /** How drug was administered. */
  method?: CodeableConcept;
  /** Amount of medication per dose. */
  dose?: Quantity;
  /** Dose quantity per unit of time. */
  rateRatio?: Ratio;
  /** Dose quantity per unit of time. */
  rateQuantity?: Quantity;
}
/** Details of how medication was taken. */
export const MedicationAdministrationDosage: FhirSchema<MedicationAdministrationDosage> = backbone(
  'MedicationAdministrationDosage',
  'Details of how medication was taken.',
  () => ({
    text: one(string, 'Free text dosage instructions e.g. SIG.'),
    site: one(CodeableConcept, 'Body site administered to.'),
    route: one(CodeableConcept, 'Path of substance into body.'),
    method: one(CodeableConcept, 'How drug was administered.'),
    dose: one(Quantity, 'Amount of medication per dose.'),
    rateRatio: one(Ratio, 'Dose quantity per unit of time.'),
    rateQuantity: one(Quantity, 'Dose quantity per unit of time.'),
  }),
  { choices: { 'rate[x]': ['rateRatio', 'rateQuantity'] } }
);

/** Describes the event of a patient consuming or otherwise being administered a medication. */
export interface MedicationAdministration extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicationAdministration';
  /** External identifier. */
  identifier?: Identifier[];
  /** Instantiates protocol or definition. */
  instantiates?: string[];
  /** The id and the extensions of instantiates. */
  _instantiates?: (Element | null)[];
  /** Part of referenced event. Refers to: MedicationAdministration, Procedure. */
  partOf?: Reference[];
  /** Will generally be set to show that the administration has been completed. */
  status: 'in-progress' | 'not-done' | 'on-hold' | 'completed' | 'entered-in-error' | 'stopped' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason administration not performed. */
  statusReason?: CodeableConcept[];
  /** Type of medication usage. */
  category?: CodeableConcept;
  /** What was administered. Refers to: Medication. */
  medicationCodeableConcept?: CodeableConcept;
  /** What was administered. Refers to: Medication. */
  medicationReference?: Reference;
  /** Who received medication. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter or Episode of Care administered as part of. Refers to: Encounter, EpisodeOfCare. */
  context?: Reference;
  /** Additional information to support administration. */
  supportingInformation?: Reference[];
  /** Start and end time of administration. */
  effectiveDateTime?: string;
  /** The id and the extensions of effectiveDateTime. */
  _effectiveDateTime?: Element;
  /** Start and end time of administration. */
  effectivePeriod?: Period;
  /** Who performed the medication administration and what they did. */
  performer?: MedicationAdministrationPerformer[];
  /** Reason administration performed. */
  reasonCode?: CodeableConcept[];
  /** Condition or observation that supports why the medication was administered. Refers to: Condition, Observation, DiagnosticReport. */
  reasonReference?: Reference[];
  /** Request administration performed against. Refers to: MedicationRequest. */
  request?: Reference;
  /** Device used to administer. Refers to: Device. */
  device?: Reference[];
  /** Information about the administration. */
  note?: Annotation[];
  /** Details of how medication was taken. */
  dosage?: MedicationAdministrationDosage;
  /** A list of events of interest in the lifecycle. Refers to: Provenance. */
  eventHistory?: Reference[];
}
/** Describes the event of a patient consuming or otherwise being administered a medication. */
export const MedicationAdministration: FhirSchema<MedicationAdministration> = domainResource(
  'MedicationAdministration',
  'Describes the event of a patient consuming or otherwise being administered a medication.',
  () => ({
    identifier: many(Identifier, 'External identifier.'),
    instantiates: many(uri, 'Instantiates protocol or definition.'),
    partOf: many(Reference, 'Part of referenced event. Refers to: MedicationAdministration, Procedure.'),
    status: one(
      oneOf('in-progress', 'not-done', 'on-hold', 'completed', 'entered-in-error', 'stopped', 'unknown'),
      'Will generally be set to show that the administration has been completed.'
    ),
    statusReason: many(CodeableConcept, 'Reason administration not performed.'),
    category: one(CodeableConcept, 'Type of medication usage.'),
    medicationCodeableConcept: one(CodeableConcept, 'What was administered. Refers to: Medication.'),
    medicationReference: one(Reference, 'What was administered. Refers to: Medication.'),
    subject: one(Reference, 'Who received medication. Refers to: Patient, Group.'),
    context: one(
      Reference,
      'Encounter or Episode of Care administered as part of. Refers to: Encounter, EpisodeOfCare.'
    ),
    supportingInformation: many(Reference, 'Additional information to support administration.'),
    effectiveDateTime: one(dateTime, 'Start and end time of administration.'),
    effectivePeriod: one(Period, 'Start and end time of administration.'),
    performer: many(
      MedicationAdministrationPerformer,
      'Who performed the medication administration and what they did.'
    ),
    reasonCode: many(CodeableConcept, 'Reason administration performed.'),
    reasonReference: many(
      Reference,
      'Condition or observation that supports why the medication was administered. Refers to: Condition, Observation, DiagnosticReport.'
    ),
    request: one(Reference, 'Request administration performed against. Refers to: MedicationRequest.'),
    device: many(Reference, 'Device used to administer. Refers to: Device.'),
    note: many(Annotation, 'Information about the administration.'),
    dosage: one(MedicationAdministrationDosage, 'Details of how medication was taken.'),
    eventHistory: many(Reference, 'A list of events of interest in the lifecycle. Refers to: Provenance.'),
  }),
  {
    required: ['status', 'subject'],
    requiredChoices: {
      'medication[x]': ['medicationCodeableConcept', 'medicationReference'],
      'effective[x]': ['effectiveDateTime', 'effectivePeriod'],
    },
  }
);
