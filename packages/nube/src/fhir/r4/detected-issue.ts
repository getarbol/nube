// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** Supporting evidence. */
export type DetectedIssueEvidence = R4.DetectedIssueEvidence;
export const DetectedIssueEvidence: FhirSchema<DetectedIssueEvidence> = backbone("DetectedIssueEvidence", "Supporting evidence.", () => ({
  code: many(CodeableConcept, "Manifestation."),
  detail: many(Reference, "Supporting information."),
}));

/** Step taken to address. */
export type DetectedIssueMitigation = R4.DetectedIssueMitigation;
export const DetectedIssueMitigation: FhirSchema<DetectedIssueMitigation> = backbone("DetectedIssueMitigation", "Step taken to address.", () => ({
  action: one(CodeableConcept, "What mitigation?"),
  date: one(dateTime, "Date committed."),
  author: one(Reference, "Who is committing? Refers to: Practitioner, PractitionerRole."),
}), { required: ["action"] });

/** Indicates an actual or potential clinical issue with or between one or more active or proposed clinical actions for a patient; e.g. Drug-drug interaction, Ineffective treatment frequency, Procedure-condition conflict, etc. */
export type DetectedIssue = R4.DetectedIssue;
export const DetectedIssue: FhirSchema<DetectedIssue> = domainResource("DetectedIssue", "Indicates an actual or potential clinical issue with or between one or more active or proposed clinical actions for a patient; e.g. Drug-drug interaction, Ineffective treatment frequency, Procedure-condition conflict, etc.", () => ({
  identifier: many(Identifier, "Unique id for the detected issue."),
  status: one(oneOf("registered", "preliminary", "final", "amended", "corrected", "cancelled", "entered-in-error", "unknown"), "Indicates the status of the detected issue."),
  code: one(CodeableConcept, "Issue Category, e.g. drug-drug, duplicate therapy, etc."),
  severity: one(oneOf("high", "moderate", "low"), "Indicates the degree of importance associated with the identified issue based on the potential impact on the patient."),
  patient: one(Reference, "Associated patient. Refers to: Patient."),
  identifiedDateTime: one(dateTime, "When identified."),
  identifiedPeriod: one(Period, "When identified."),
  author: one(Reference, "The provider or device that identified the issue. Refers to: Practitioner, PractitionerRole, Device."),
  implicated: many(Reference, "Problem resource."),
  evidence: many(DetectedIssueEvidence, "Supporting evidence."),
  detail: one(string, "Description and context."),
  reference: one(uri, "Authority for issue."),
  mitigation: many(DetectedIssueMitigation, "Step taken to address."),
}), { required: ["status"], choices: { "identified[x]": ["identifiedDateTime", "identifiedPeriod"] } });

