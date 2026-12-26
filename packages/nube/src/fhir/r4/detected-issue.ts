// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Supporting evidence. */
export interface DetectedIssueEvidence extends BackboneElement {
  /** Manifestation. */
  code?: CodeableConcept[];
  /** Supporting information. */
  detail?: Reference[];
}
/** Supporting evidence. */
export const DetectedIssueEvidence: FhirSchema<DetectedIssueEvidence> = backbone(
  'DetectedIssueEvidence',
  'Supporting evidence.',
  () => ({
    code: many(CodeableConcept, 'Manifestation.'),
    detail: many(Reference, 'Supporting information.'),
  })
);

/** Step taken to address. */
export interface DetectedIssueMitigation extends BackboneElement {
  /** What mitigation? */
  action: CodeableConcept;
  /** Date committed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Who is committing? Refers to: Practitioner, PractitionerRole. */
  author?: Reference;
}
/** Step taken to address. */
export const DetectedIssueMitigation: FhirSchema<DetectedIssueMitigation> = backbone(
  'DetectedIssueMitigation',
  'Step taken to address.',
  () => ({
    action: one(CodeableConcept, 'What mitigation?'),
    date: one(dateTime, 'Date committed.'),
    author: one(Reference, 'Who is committing? Refers to: Practitioner, PractitionerRole.'),
  }),
  { required: ['action'] }
);

/** Indicates an actual or potential clinical issue with or between one or more active or proposed clinical actions for a patient; e.g. Drug-drug interaction, Ineffective treatment frequency, Procedure-condition conflict, etc. */
export interface DetectedIssue extends DomainResource {
  /** Which resource it is. */
  resourceType: 'DetectedIssue';
  /** Unique id for the detected issue. */
  identifier?: Identifier[];
  /** Indicates the status of the detected issue. */
  status:
    | 'registered'
    | 'preliminary'
    | 'final'
    | 'amended'
    | 'corrected'
    | 'cancelled'
    | 'entered-in-error'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Issue Category, e.g. drug-drug, duplicate therapy, etc. */
  code?: CodeableConcept;
  /** Indicates the degree of importance associated with the identified issue based on the potential impact on the patient. */
  severity?: 'high' | 'moderate' | 'low';
  /** The id and the extensions of severity. */
  _severity?: Element;
  /** Associated patient. Refers to: Patient. */
  patient?: Reference;
  /** When identified. */
  identifiedDateTime?: string;
  /** The id and the extensions of identifiedDateTime. */
  _identifiedDateTime?: Element;
  /** When identified. */
  identifiedPeriod?: Period;
  /** The provider or device that identified the issue. Refers to: Practitioner, PractitionerRole, Device. */
  author?: Reference;
  /** Problem resource. */
  implicated?: Reference[];
  /** Supporting evidence. */
  evidence?: DetectedIssueEvidence[];
  /** Description and context. */
  detail?: string;
  /** The id and the extensions of detail. */
  _detail?: Element;
  /** Authority for issue. */
  reference?: string;
  /** The id and the extensions of reference. */
  _reference?: Element;
  /** Step taken to address. */
  mitigation?: DetectedIssueMitigation[];
}
/** Indicates an actual or potential clinical issue with or between one or more active or proposed clinical actions for a patient; e.g. Drug-drug interaction, Ineffective treatment frequency, Procedure-condition conflict, etc. */
export const DetectedIssue: FhirSchema<DetectedIssue> = domainResource(
  'DetectedIssue',
  'Indicates an actual or potential clinical issue with or between one or more active or proposed clinical actions for a patient; e.g. Drug-drug interaction, Ineffective treatment frequency, Procedure-condition conflict, etc.',
  () => ({
    identifier: many(Identifier, 'Unique id for the detected issue.'),
    status: one(
      oneOf(
        'registered',
        'preliminary',
        'final',
        'amended',
        'corrected',
        'cancelled',
        'entered-in-error',
        'unknown'
      ),
      'Indicates the status of the detected issue.'
    ),
    code: one(CodeableConcept, 'Issue Category, e.g. drug-drug, duplicate therapy, etc.'),
    severity: one(
      oneOf('high', 'moderate', 'low'),
      'Indicates the degree of importance associated with the identified issue based on the potential impact on the patient.'
    ),
    patient: one(Reference, 'Associated patient. Refers to: Patient.'),
    identifiedDateTime: one(dateTime, 'When identified.'),
    identifiedPeriod: one(Period, 'When identified.'),
    author: one(
      Reference,
      'The provider or device that identified the issue. Refers to: Practitioner, PractitionerRole, Device.'
    ),
    implicated: many(Reference, 'Problem resource.'),
    evidence: many(DetectedIssueEvidence, 'Supporting evidence.'),
    detail: one(string, 'Description and context.'),
    reference: one(uri, 'Authority for issue.'),
    mitigation: many(DetectedIssueMitigation, 'Step taken to address.'),
  }),
  {
    required: ['status'],
    choices: { 'identified[x]': ['identifiedDateTime', 'identifiedPeriod'] },
  }
);
