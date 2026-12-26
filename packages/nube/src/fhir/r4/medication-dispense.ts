// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Dosage, Identifier, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Who performed event. */
export interface MedicationDispensePerformer extends BackboneElement {
  /** Who performed the dispense and what they did. */
  function?: CodeableConcept;
  /** Individual who was performing. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson. */
  actor: Reference;
}
/** Who performed event. */
export const MedicationDispensePerformer: FhirSchema<MedicationDispensePerformer> = backbone(
  'MedicationDispensePerformer',
  'Who performed event.',
  () => ({
    function: one(CodeableConcept, 'Who performed the dispense and what they did.'),
    actor: one(
      Reference,
      'Individual who was performing. Refers to: Practitioner, PractitionerRole, Organization, Patient, Device, RelatedPerson.'
    ),
  }),
  { required: ['actor'] }
);

/** Whether a substitution was performed on the dispense. */
export interface MedicationDispenseSubstitution extends BackboneElement {
  /** Whether a substitution was or was not performed on the dispense. */
  wasSubstituted: boolean;
  /** The id and the extensions of wasSubstituted. */
  _wasSubstituted?: Element;
  /** Code signifying whether a different drug was dispensed from what was prescribed. */
  type?: CodeableConcept;
  /** Why was substitution made. */
  reason?: CodeableConcept[];
  /** Who is responsible for the substitution. Refers to: Practitioner, PractitionerRole. */
  responsibleParty?: Reference[];
}
/** Whether a substitution was performed on the dispense. */
export const MedicationDispenseSubstitution: FhirSchema<MedicationDispenseSubstitution> = backbone(
  'MedicationDispenseSubstitution',
  'Whether a substitution was performed on the dispense.',
  () => ({
    wasSubstituted: one(boolean, 'Whether a substitution was or was not performed on the dispense.'),
    type: one(
      CodeableConcept,
      'Code signifying whether a different drug was dispensed from what was prescribed.'
    ),
    reason: many(CodeableConcept, 'Why was substitution made.'),
    responsibleParty: many(
      Reference,
      'Who is responsible for the substitution. Refers to: Practitioner, PractitionerRole.'
    ),
  }),
  { required: ['wasSubstituted'] }
);

/** Indicates that a medication product is to be or has been dispensed for a named person/patient. */
export interface MedicationDispense extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicationDispense';
  /** External identifier. */
  identifier?: Identifier[];
  /** Event that dispense is part of. Refers to: Procedure. */
  partOf?: Reference[];
  /** A code specifying the state of the set of dispense events. */
  status:
    | 'preparation'
    | 'in-progress'
    | 'cancelled'
    | 'on-hold'
    | 'completed'
    | 'entered-in-error'
    | 'stopped'
    | 'declined'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Why a dispense was not performed. Refers to: DetectedIssue. */
  statusReasonCodeableConcept?: CodeableConcept;
  /** Why a dispense was not performed. Refers to: DetectedIssue. */
  statusReasonReference?: Reference;
  /** Type of medication dispense. */
  category?: CodeableConcept;
  /** What medication was supplied. Refers to: Medication. */
  medicationCodeableConcept?: CodeableConcept;
  /** What medication was supplied. Refers to: Medication. */
  medicationReference?: Reference;
  /** Who the dispense is for. Refers to: Patient, Group. */
  subject?: Reference;
  /** Encounter / Episode associated with event. Refers to: Encounter, EpisodeOfCare. */
  context?: Reference;
  /** Information that supports the dispensing of the medication. */
  supportingInformation?: Reference[];
  /** Who performed event. */
  performer?: MedicationDispensePerformer[];
  /** Where the dispense occurred. Refers to: Location. */
  location?: Reference;
  /** Medication order that authorizes the dispense. Refers to: MedicationRequest. */
  authorizingPrescription?: Reference[];
  /** Trial fill, partial fill, emergency fill, etc. */
  type?: CodeableConcept;
  /** Amount dispensed. */
  quantity?: Quantity;
  /** Amount of medication expressed as a timing amount. */
  daysSupply?: Quantity;
  /** When product was packaged and reviewed. */
  whenPrepared?: string;
  /** The id and the extensions of whenPrepared. */
  _whenPrepared?: Element;
  /** When product was given out. */
  whenHandedOver?: string;
  /** The id and the extensions of whenHandedOver. */
  _whenHandedOver?: Element;
  /** Where the medication was sent. Refers to: Location. */
  destination?: Reference;
  /** Who collected the medication. Refers to: Patient, Practitioner. */
  receiver?: Reference[];
  /** Information about the dispense. */
  note?: Annotation[];
  /** How the medication is to be used by the patient or administered by the caregiver. */
  dosageInstruction?: Dosage[];
  /** Whether a substitution was performed on the dispense. */
  substitution?: MedicationDispenseSubstitution;
  /** Clinical issue with action. Refers to: DetectedIssue. */
  detectedIssue?: Reference[];
  /** A list of relevant lifecycle events. Refers to: Provenance. */
  eventHistory?: Reference[];
}
/** Indicates that a medication product is to be or has been dispensed for a named person/patient. */
export const MedicationDispense: FhirSchema<MedicationDispense> = domainResource(
  'MedicationDispense',
  'Indicates that a medication product is to be or has been dispensed for a named person/patient.',
  () => ({
    identifier: many(Identifier, 'External identifier.'),
    partOf: many(Reference, 'Event that dispense is part of. Refers to: Procedure.'),
    status: one(
      oneOf(
        'preparation',
        'in-progress',
        'cancelled',
        'on-hold',
        'completed',
        'entered-in-error',
        'stopped',
        'declined',
        'unknown'
      ),
      'A code specifying the state of the set of dispense events.'
    ),
    statusReasonCodeableConcept: one(
      CodeableConcept,
      'Why a dispense was not performed. Refers to: DetectedIssue.'
    ),
    statusReasonReference: one(Reference, 'Why a dispense was not performed. Refers to: DetectedIssue.'),
    category: one(CodeableConcept, 'Type of medication dispense.'),
    medicationCodeableConcept: one(CodeableConcept, 'What medication was supplied. Refers to: Medication.'),
    medicationReference: one(Reference, 'What medication was supplied. Refers to: Medication.'),
    subject: one(Reference, 'Who the dispense is for. Refers to: Patient, Group.'),
    context: one(
      Reference,
      'Encounter / Episode associated with event. Refers to: Encounter, EpisodeOfCare.'
    ),
    supportingInformation: many(Reference, 'Information that supports the dispensing of the medication.'),
    performer: many(MedicationDispensePerformer, 'Who performed event.'),
    location: one(Reference, 'Where the dispense occurred. Refers to: Location.'),
    authorizingPrescription: many(
      Reference,
      'Medication order that authorizes the dispense. Refers to: MedicationRequest.'
    ),
    type: one(CodeableConcept, 'Trial fill, partial fill, emergency fill, etc.'),
    quantity: one(Quantity, 'Amount dispensed.'),
    daysSupply: one(Quantity, 'Amount of medication expressed as a timing amount.'),
    whenPrepared: one(dateTime, 'When product was packaged and reviewed.'),
    whenHandedOver: one(dateTime, 'When product was given out.'),
    destination: one(Reference, 'Where the medication was sent. Refers to: Location.'),
    receiver: many(Reference, 'Who collected the medication. Refers to: Patient, Practitioner.'),
    note: many(Annotation, 'Information about the dispense.'),
    dosageInstruction: many(
      Dosage,
      'How the medication is to be used by the patient or administered by the caregiver.'
    ),
    substitution: one(
      MedicationDispenseSubstitution,
      'Whether a substitution was performed on the dispense.'
    ),
    detectedIssue: many(Reference, 'Clinical issue with action. Refers to: DetectedIssue.'),
    eventHistory: many(Reference, 'A list of relevant lifecycle events. Refers to: Provenance.'),
  }),
  {
    required: ['status'],
    choices: { 'statusReason[x]': ['statusReasonCodeableConcept', 'statusReasonReference'] },
    requiredChoices: { 'medication[x]': ['medicationCodeableConcept', 'medicationReference'] },
  }
);
