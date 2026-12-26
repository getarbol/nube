// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, instant, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Key images associated with this report. */
export interface DiagnosticReportMedia extends BackboneElement {
  /** Comment about the image (e.g. explanation). */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Reference to the image source. Refers to: Media. */
  link: Reference;
}
/** Key images associated with this report. */
export const DiagnosticReportMedia: FhirSchema<DiagnosticReportMedia> = backbone(
  'DiagnosticReportMedia',
  'Key images associated with this report.',
  () => ({
    comment: one(string, 'Comment about the image (e.g. explanation).'),
    link: one(Reference, 'Reference to the image source. Refers to: Media.'),
  }),
  { required: ['link'] }
);

/** The findings and interpretation of diagnostic tests performed on patients, groups of patients, devices, and locations, and/or specimens derived from these. */
export interface DiagnosticReport extends DomainResource {
  /** Which resource it is. */
  resourceType: 'DiagnosticReport';
  /** Business identifier for report. */
  identifier?: Identifier[];
  /** What was requested. Refers to: CarePlan, ImmunizationRecommendation, MedicationRequest, NutritionOrder, ServiceRequest. */
  basedOn?: Reference[];
  /** The status of the diagnostic report. */
  status:
    | 'registered'
    | 'partial'
    | 'preliminary'
    | 'final'
    | 'amended'
    | 'corrected'
    | 'appended'
    | 'cancelled'
    | 'entered-in-error'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Service category. */
  category?: CodeableConcept[];
  /** Name/Code for this diagnostic report. */
  code: CodeableConcept;
  /** The subject of the report - usually, but not always, the patient. Refers to: Patient, Group, Device, Location. */
  subject?: Reference;
  /** Health care event when test ordered. Refers to: Encounter. */
  encounter?: Reference;
  /** Clinically relevant time/time-period for report. */
  effectiveDateTime?: string;
  /** The id and the extensions of effectiveDateTime. */
  _effectiveDateTime?: Element;
  /** Clinically relevant time/time-period for report. */
  effectivePeriod?: Period;
  /** DateTime this version was made. */
  issued?: string;
  /** The id and the extensions of issued. */
  _issued?: Element;
  /** Responsible Diagnostic Service. Refers to: Practitioner, PractitionerRole, Organization, CareTeam. */
  performer?: Reference[];
  /** Primary result interpreter. Refers to: Practitioner, PractitionerRole, Organization, CareTeam. */
  resultsInterpreter?: Reference[];
  /** Specimens this report is based on. Refers to: Specimen. */
  specimen?: Reference[];
  /** Observations. Refers to: Observation. */
  result?: Reference[];
  /** Reference to full details of imaging associated with the diagnostic report. Refers to: ImagingStudy. */
  imagingStudy?: Reference[];
  /** Key images associated with this report. */
  media?: DiagnosticReportMedia[];
  /** Clinical conclusion (interpretation) of test results. */
  conclusion?: string;
  /** The id and the extensions of conclusion. */
  _conclusion?: Element;
  /** Codes for the clinical conclusion of test results. */
  conclusionCode?: CodeableConcept[];
  /** Entire report as issued. */
  presentedForm?: Attachment[];
}
/** The findings and interpretation of diagnostic tests performed on patients, groups of patients, devices, and locations, and/or specimens derived from these. */
export const DiagnosticReport: FhirSchema<DiagnosticReport> = domainResource(
  'DiagnosticReport',
  'The findings and interpretation of diagnostic tests performed on patients, groups of patients, devices, and locations, and/or specimens derived from these.',
  () => ({
    identifier: many(Identifier, 'Business identifier for report.'),
    basedOn: many(
      Reference,
      'What was requested. Refers to: CarePlan, ImmunizationRecommendation, MedicationRequest, NutritionOrder, ServiceRequest.'
    ),
    status: one(
      oneOf(
        'registered',
        'partial',
        'preliminary',
        'final',
        'amended',
        'corrected',
        'appended',
        'cancelled',
        'entered-in-error',
        'unknown'
      ),
      'The status of the diagnostic report.'
    ),
    category: many(CodeableConcept, 'Service category.'),
    code: one(CodeableConcept, 'Name/Code for this diagnostic report.'),
    subject: one(
      Reference,
      'The subject of the report - usually, but not always, the patient. Refers to: Patient, Group, Device, Location.'
    ),
    encounter: one(Reference, 'Health care event when test ordered. Refers to: Encounter.'),
    effectiveDateTime: one(dateTime, 'Clinically relevant time/time-period for report.'),
    effectivePeriod: one(Period, 'Clinically relevant time/time-period for report.'),
    issued: one(instant, 'DateTime this version was made.'),
    performer: many(
      Reference,
      'Responsible Diagnostic Service. Refers to: Practitioner, PractitionerRole, Organization, CareTeam.'
    ),
    resultsInterpreter: many(
      Reference,
      'Primary result interpreter. Refers to: Practitioner, PractitionerRole, Organization, CareTeam.'
    ),
    specimen: many(Reference, 'Specimens this report is based on. Refers to: Specimen.'),
    result: many(Reference, 'Observations. Refers to: Observation.'),
    imagingStudy: many(
      Reference,
      'Reference to full details of imaging associated with the diagnostic report. Refers to: ImagingStudy.'
    ),
    media: many(DiagnosticReportMedia, 'Key images associated with this report.'),
    conclusion: one(string, 'Clinical conclusion (interpretation) of test results.'),
    conclusionCode: many(CodeableConcept, 'Codes for the clinical conclusion of test results.'),
    presentedForm: many(Attachment, 'Entire report as issued.'),
  }),
  {
    required: ['status', 'code'],
    choices: { 'effective[x]': ['effectiveDateTime', 'effectivePeriod'] },
  }
);
