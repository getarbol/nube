// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, instant, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** Key images associated with this report. */
export type DiagnosticReportMedia = R4.DiagnosticReportMedia;
export const DiagnosticReportMedia: FhirSchema<DiagnosticReportMedia> = backbone("DiagnosticReportMedia", "Key images associated with this report.", () => ({
  comment: one(string, "Comment about the image (e.g. explanation)."),
  link: one(Reference, "Reference to the image source. Refers to: Media."),
}), { required: ["link"] });

/** The findings and interpretation of diagnostic tests performed on patients, groups of patients, devices, and locations, and/or specimens derived from these. */
export type DiagnosticReport = R4.DiagnosticReport;
export const DiagnosticReport: FhirSchema<DiagnosticReport> = domainResource("DiagnosticReport", "The findings and interpretation of diagnostic tests performed on patients, groups of patients, devices, and locations, and/or specimens derived from these.", () => ({
  identifier: many(Identifier, "Business identifier for report."),
  basedOn: many(Reference, "What was requested. Refers to: CarePlan, ImmunizationRecommendation, MedicationRequest, NutritionOrder, ServiceRequest."),
  status: one(oneOf("registered", "partial", "preliminary", "final", "amended", "corrected", "appended", "cancelled", "entered-in-error", "unknown"), "The status of the diagnostic report."),
  category: many(CodeableConcept, "Service category."),
  code: one(CodeableConcept, "Name/Code for this diagnostic report."),
  subject: one(Reference, "The subject of the report - usually, but not always, the patient. Refers to: Patient, Group, Device, Location."),
  encounter: one(Reference, "Health care event when test ordered. Refers to: Encounter."),
  effectiveDateTime: one(dateTime, "Clinically relevant time/time-period for report."),
  effectivePeriod: one(Period, "Clinically relevant time/time-period for report."),
  issued: one(instant, "DateTime this version was made."),
  performer: many(Reference, "Responsible Diagnostic Service. Refers to: Practitioner, PractitionerRole, Organization, CareTeam."),
  resultsInterpreter: many(Reference, "Primary result interpreter. Refers to: Practitioner, PractitionerRole, Organization, CareTeam."),
  specimen: many(Reference, "Specimens this report is based on. Refers to: Specimen."),
  result: many(Reference, "Observations. Refers to: Observation."),
  imagingStudy: many(Reference, "Reference to full details of imaging associated with the diagnostic report. Refers to: ImagingStudy."),
  media: many(DiagnosticReportMedia, "Key images associated with this report."),
  conclusion: one(string, "Clinical conclusion (interpretation) of test results."),
  conclusionCode: many(CodeableConcept, "Codes for the clinical conclusion of test results."),
  presentedForm: many(Attachment, "Entire report as issued."),
}), { required: ["status", "code"], choices: { "effective[x]": ["effectiveDateTime", "effectivePeriod"] } });

