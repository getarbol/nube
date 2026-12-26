// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Stage/grade, usually assessed formally. */
export interface ConditionStage extends BackboneElement {
  /** Simple summary (disease specific). */
  summary?: CodeableConcept;
  /** Formal record of assessment. Refers to: ClinicalImpression, DiagnosticReport, Observation. */
  assessment?: Reference[];
  /** Kind of staging. */
  type?: CodeableConcept;
}
/** Stage/grade, usually assessed formally. */
export const ConditionStage: FhirSchema<ConditionStage> = backbone(
  'ConditionStage',
  'Stage/grade, usually assessed formally.',
  () => ({
    summary: one(CodeableConcept, 'Simple summary (disease specific).'),
    assessment: many(
      Reference,
      'Formal record of assessment. Refers to: ClinicalImpression, DiagnosticReport, Observation.'
    ),
    type: one(CodeableConcept, 'Kind of staging.'),
  })
);

/** Supporting evidence. */
export interface ConditionEvidence extends BackboneElement {
  /** Manifestation/symptom. */
  code?: CodeableConcept[];
  /** Supporting information found elsewhere. */
  detail?: Reference[];
}
/** Supporting evidence. */
export const ConditionEvidence: FhirSchema<ConditionEvidence> = backbone(
  'ConditionEvidence',
  'Supporting evidence.',
  () => ({
    code: many(CodeableConcept, 'Manifestation/symptom.'),
    detail: many(Reference, 'Supporting information found elsewhere.'),
  })
);

/** A clinical condition, problem, diagnosis, or other event, situation, issue, or clinical concept that has risen to a level of concern. */
export interface Condition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Condition';
  /** External Ids for this condition. */
  identifier?: Identifier[];
  /** The clinical status of the condition. */
  clinicalStatus?: CodeableConcept;
  /** The verification status to support the clinical status of the condition. */
  verificationStatus?: CodeableConcept;
  /** A category assigned to the condition. */
  category?: CodeableConcept[];
  /** Subjective severity of condition. */
  severity?: CodeableConcept;
  /** Identification of the condition, problem or diagnosis. */
  code?: CodeableConcept;
  /** Anatomical location, if relevant. */
  bodySite?: CodeableConcept[];
  /** Who has the condition? Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Estimated or actual date, date-time, or age. */
  onsetDateTime?: string;
  /** The id and the extensions of onsetDateTime. */
  _onsetDateTime?: Element;
  /** Estimated or actual date, date-time, or age. */
  onsetAge?: Quantity;
  /** Estimated or actual date, date-time, or age. */
  onsetPeriod?: Period;
  /** Estimated or actual date, date-time, or age. */
  onsetRange?: Range;
  /** Estimated or actual date, date-time, or age. */
  onsetString?: string;
  /** The id and the extensions of onsetString. */
  _onsetString?: Element;
  /** When in resolution/remission. */
  abatementDateTime?: string;
  /** The id and the extensions of abatementDateTime. */
  _abatementDateTime?: Element;
  /** When in resolution/remission. */
  abatementAge?: Quantity;
  /** When in resolution/remission. */
  abatementPeriod?: Period;
  /** When in resolution/remission. */
  abatementRange?: Range;
  /** When in resolution/remission. */
  abatementString?: string;
  /** The id and the extensions of abatementString. */
  _abatementString?: Element;
  /** Date record was first recorded. */
  recordedDate?: string;
  /** The id and the extensions of recordedDate. */
  _recordedDate?: Element;
  /** Who recorded the condition. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson. */
  recorder?: Reference;
  /** Person who asserts this condition. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson. */
  asserter?: Reference;
  /** Stage/grade, usually assessed formally. */
  stage?: ConditionStage[];
  /** Supporting evidence. */
  evidence?: ConditionEvidence[];
  /** Additional information about the Condition. */
  note?: Annotation[];
}
/** A clinical condition, problem, diagnosis, or other event, situation, issue, or clinical concept that has risen to a level of concern. */
export const Condition: FhirSchema<Condition> = domainResource(
  'Condition',
  'A clinical condition, problem, diagnosis, or other event, situation, issue, or clinical concept that has risen to a level of concern.',
  () => ({
    identifier: many(Identifier, 'External Ids for this condition.'),
    clinicalStatus: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/condition-clinical': [
          'active',
          'recurrence',
          'relapse',
          'inactive',
          'remission',
          'resolved',
        ],
      }),
      'The clinical status of the condition.'
    ),
    verificationStatus: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/condition-ver-status': [
          'unconfirmed',
          'provisional',
          'differential',
          'confirmed',
          'refuted',
          'entered-in-error',
        ],
      }),
      'The verification status to support the clinical status of the condition.'
    ),
    category: many(CodeableConcept, 'A category assigned to the condition.'),
    severity: one(CodeableConcept, 'Subjective severity of condition.'),
    code: one(CodeableConcept, 'Identification of the condition, problem or diagnosis.'),
    bodySite: many(CodeableConcept, 'Anatomical location, if relevant.'),
    subject: one(Reference, 'Who has the condition? Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    onsetDateTime: one(dateTime, 'Estimated or actual date, date-time, or age.'),
    onsetAge: one(Quantity, 'Estimated or actual date, date-time, or age.'),
    onsetPeriod: one(Period, 'Estimated or actual date, date-time, or age.'),
    onsetRange: one(Range, 'Estimated or actual date, date-time, or age.'),
    onsetString: one(string, 'Estimated or actual date, date-time, or age.'),
    abatementDateTime: one(dateTime, 'When in resolution/remission.'),
    abatementAge: one(Quantity, 'When in resolution/remission.'),
    abatementPeriod: one(Period, 'When in resolution/remission.'),
    abatementRange: one(Range, 'When in resolution/remission.'),
    abatementString: one(string, 'When in resolution/remission.'),
    recordedDate: one(dateTime, 'Date record was first recorded.'),
    recorder: one(
      Reference,
      'Who recorded the condition. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson.'
    ),
    asserter: one(
      Reference,
      'Person who asserts this condition. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson.'
    ),
    stage: many(ConditionStage, 'Stage/grade, usually assessed formally.'),
    evidence: many(ConditionEvidence, 'Supporting evidence.'),
    note: many(Annotation, 'Additional information about the Condition.'),
  }),
  {
    required: ['subject'],
    choices: {
      'onset[x]': ['onsetDateTime', 'onsetAge', 'onsetPeriod', 'onsetRange', 'onsetString'],
      'abatement[x]': [
        'abatementDateTime',
        'abatementAge',
        'abatementPeriod',
        'abatementRange',
        'abatementString',
      ],
    },
  }
);
