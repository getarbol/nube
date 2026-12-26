// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** One or more sets of investigations (signs, symptoms, etc.). */
export interface ClinicalImpressionInvestigation extends BackboneElement {
  /** A name/code for the set. */
  code: CodeableConcept;
  /** Record of a specific investigation. Refers to: Observation, QuestionnaireResponse, FamilyMemberHistory, DiagnosticReport, RiskAssessment, ImagingStudy, Media. */
  item?: Reference[];
}
/** One or more sets of investigations (signs, symptoms, etc.). */
export const ClinicalImpressionInvestigation: FhirSchema<ClinicalImpressionInvestigation> = backbone(
  'ClinicalImpressionInvestigation',
  'One or more sets of investigations (signs, symptoms, etc.).',
  () => ({
    code: one(CodeableConcept, 'A name/code for the set.'),
    item: many(
      Reference,
      'Record of a specific investigation. Refers to: Observation, QuestionnaireResponse, FamilyMemberHistory, DiagnosticReport, RiskAssessment, ImagingStudy, Media.'
    ),
  }),
  { required: ['code'] }
);

/** Possible or likely findings and diagnoses. */
export interface ClinicalImpressionFinding extends BackboneElement {
  /** What was found. */
  itemCodeableConcept?: CodeableConcept;
  /** What was found. Refers to: Condition, Observation, Media. */
  itemReference?: Reference;
  /** Which investigations support finding. */
  basis?: string;
  /** The id and the extensions of basis. */
  _basis?: Element;
}
/** Possible or likely findings and diagnoses. */
export const ClinicalImpressionFinding: FhirSchema<ClinicalImpressionFinding> = backbone(
  'ClinicalImpressionFinding',
  'Possible or likely findings and diagnoses.',
  () => ({
    itemCodeableConcept: one(CodeableConcept, 'What was found.'),
    itemReference: one(Reference, 'What was found. Refers to: Condition, Observation, Media.'),
    basis: one(string, 'Which investigations support finding.'),
  })
);

/** A record of a clinical assessment performed to determine what problem(s) may affect the patient and before planning the treatments or management strategies that are best to manage a patient's condition. */
export interface ClinicalImpression extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ClinicalImpression';
  /** Business identifier. */
  identifier?: Identifier[];
  /** Identifies the workflow status of the assessment. */
  status: 'in-progress' | 'completed' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** Kind of assessment performed. */
  code?: CodeableConcept;
  /** Why/how the assessment was performed. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Patient or group assessed. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Time of assessment. */
  effectiveDateTime?: string;
  /** The id and the extensions of effectiveDateTime. */
  _effectiveDateTime?: Element;
  /** Time of assessment. */
  effectivePeriod?: Period;
  /** When the assessment was documented. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** The clinician performing the assessment. Refers to: Practitioner, PractitionerRole. */
  assessor?: Reference;
  /** Reference to last assessment. Refers to: ClinicalImpression. */
  previous?: Reference;
  /** Relevant impressions of patient state. Refers to: Condition, AllergyIntolerance. */
  problem?: Reference[];
  /** One or more sets of investigations (signs, symptoms, etc.). */
  investigation?: ClinicalImpressionInvestigation[];
  /** Clinical Protocol followed. */
  protocol?: string[];
  /** The id and the extensions of protocol. */
  _protocol?: (Element | null)[];
  /** Summary of the assessment. */
  summary?: string;
  /** The id and the extensions of summary. */
  _summary?: Element;
  /** Possible or likely findings and diagnoses. */
  finding?: ClinicalImpressionFinding[];
  /** Estimate of likely outcome. */
  prognosisCodeableConcept?: CodeableConcept[];
  /** RiskAssessment expressing likely outcome. Refers to: RiskAssessment. */
  prognosisReference?: Reference[];
  /** Information supporting the clinical impression. */
  supportingInfo?: Reference[];
  /** Comments made about the ClinicalImpression. */
  note?: Annotation[];
}
/** A record of a clinical assessment performed to determine what problem(s) may affect the patient and before planning the treatments or management strategies that are best to manage a patient's condition. */
export const ClinicalImpression: FhirSchema<ClinicalImpression> = domainResource(
  'ClinicalImpression',
  "A record of a clinical assessment performed to determine what problem(s) may affect the patient and before planning the treatments or management strategies that are best to manage a patient's condition.",
  () => ({
    identifier: many(Identifier, 'Business identifier.'),
    status: one(
      oneOf('in-progress', 'completed', 'entered-in-error'),
      'Identifies the workflow status of the assessment.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    code: one(CodeableConcept, 'Kind of assessment performed.'),
    description: one(string, 'Why/how the assessment was performed.'),
    subject: one(Reference, 'Patient or group assessed. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    effectiveDateTime: one(dateTime, 'Time of assessment.'),
    effectivePeriod: one(Period, 'Time of assessment.'),
    date: one(dateTime, 'When the assessment was documented.'),
    assessor: one(
      Reference,
      'The clinician performing the assessment. Refers to: Practitioner, PractitionerRole.'
    ),
    previous: one(Reference, 'Reference to last assessment. Refers to: ClinicalImpression.'),
    problem: many(
      Reference,
      'Relevant impressions of patient state. Refers to: Condition, AllergyIntolerance.'
    ),
    investigation: many(
      ClinicalImpressionInvestigation,
      'One or more sets of investigations (signs, symptoms, etc.).'
    ),
    protocol: many(uri, 'Clinical Protocol followed.'),
    summary: one(string, 'Summary of the assessment.'),
    finding: many(ClinicalImpressionFinding, 'Possible or likely findings and diagnoses.'),
    prognosisCodeableConcept: many(CodeableConcept, 'Estimate of likely outcome.'),
    prognosisReference: many(
      Reference,
      'RiskAssessment expressing likely outcome. Refers to: RiskAssessment.'
    ),
    supportingInfo: many(Reference, 'Information supporting the clinical impression.'),
    note: many(Annotation, 'Comments made about the ClinicalImpression.'),
  }),
  {
    required: ['status', 'subject'],
    choices: { 'effective[x]': ['effectiveDateTime', 'effectivePeriod'] },
  }
);
