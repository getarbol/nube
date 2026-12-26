// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, one, oneOf, positiveInt, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Reference } from './datatypes';

/** Who performed event. */
export type ImmunizationPerformer = R4.ImmunizationPerformer;
export const ImmunizationPerformer: FhirSchema<ImmunizationPerformer> = backbone("ImmunizationPerformer", "Who performed event.", () => ({
  function: one(CodeableConcept, "What type of performance was done."),
  actor: one(Reference, "Individual or organization who was performing. Refers to: Practitioner, PractitionerRole, Organization."),
}), { required: ["actor"] });

/** Educational material presented to patient. */
export type ImmunizationEducation = R4.ImmunizationEducation;
export const ImmunizationEducation: FhirSchema<ImmunizationEducation> = backbone("ImmunizationEducation", "Educational material presented to patient.", () => ({
  documentType: one(string, "Educational material document identifier."),
  reference: one(uri, "Educational material reference pointer."),
  publicationDate: one(dateTime, "Educational material publication date."),
  presentationDate: one(dateTime, "Educational material presentation date."),
}));

/** Details of a reaction that follows immunization. */
export type ImmunizationReaction = R4.ImmunizationReaction;
export const ImmunizationReaction: FhirSchema<ImmunizationReaction> = backbone("ImmunizationReaction", "Details of a reaction that follows immunization.", () => ({
  date: one(dateTime, "When reaction started."),
  detail: one(Reference, "Additional information on reaction. Refers to: Observation."),
  reported: one(boolean, "Indicates self-reported reaction."),
}));

/** Protocol followed by the provider. */
export type ImmunizationProtocolApplied = R4.ImmunizationProtocolApplied;
export const ImmunizationProtocolApplied: FhirSchema<ImmunizationProtocolApplied> = backbone("ImmunizationProtocolApplied", "Protocol followed by the provider.", () => ({
  series: one(string, "Name of vaccine series."),
  authority: one(Reference, "Who is responsible for publishing the recommendations. Refers to: Organization."),
  targetDisease: many(CodeableConcept, "Vaccine preventatable disease being targetted."),
  doseNumberPositiveInt: one(positiveInt, "Dose number within series."),
  doseNumberString: one(string, "Dose number within series."),
  seriesDosesPositiveInt: one(positiveInt, "Recommended number of doses for immunity."),
  seriesDosesString: one(string, "Recommended number of doses for immunity."),
}), { choices: { "seriesDoses[x]": ["seriesDosesPositiveInt", "seriesDosesString"] }, requiredChoices: { "doseNumber[x]": ["doseNumberPositiveInt", "doseNumberString"] } });

/** Describes the event of a patient being administered a vaccine or a record of an immunization as reported by a patient, a clinician or another party. */
export type Immunization = R4.Immunization;
export const Immunization: FhirSchema<Immunization> = domainResource("Immunization", "Describes the event of a patient being administered a vaccine or a record of an immunization as reported by a patient, a clinician or another party.", () => ({
  identifier: many(Identifier, "Business identifier."),
  status: one(oneOf("completed", "entered-in-error", "not-done"), "Indicates the current status of the immunization event."),
  statusReason: one(CodeableConcept, "Reason not done."),
  vaccineCode: one(CodeableConcept, "Vaccine product administered."),
  patient: one(Reference, "Who was immunized. Refers to: Patient."),
  encounter: one(Reference, "Encounter immunization was part of. Refers to: Encounter."),
  occurrenceDateTime: one(dateTime, "Vaccine administration date."),
  occurrenceString: one(string, "Vaccine administration date."),
  recorded: one(dateTime, "When the immunization was first captured in the subject's record."),
  primarySource: one(boolean, "Indicates context the data was recorded in."),
  reportOrigin: one(CodeableConcept, "Indicates the source of a secondarily reported record."),
  location: one(Reference, "Where immunization occurred. Refers to: Location."),
  manufacturer: one(Reference, "Vaccine manufacturer. Refers to: Organization."),
  lotNumber: one(string, "Vaccine lot number."),
  expirationDate: one(date, "Vaccine expiration date."),
  site: one(CodeableConcept, "Body site vaccine was administered."),
  route: one(CodeableConcept, "How vaccine entered body."),
  doseQuantity: one(Quantity, "Amount of vaccine administered."),
  performer: many(ImmunizationPerformer, "Who performed event."),
  note: many(Annotation, "Additional immunization notes."),
  reasonCode: many(CodeableConcept, "Why immunization occurred."),
  reasonReference: many(Reference, "Why immunization occurred. Refers to: Condition, Observation, DiagnosticReport."),
  isSubpotent: one(boolean, "Dose potency."),
  subpotentReason: many(CodeableConcept, "Reason for being subpotent."),
  education: many(ImmunizationEducation, "Educational material presented to patient."),
  programEligibility: many(CodeableConcept, "Patient eligibility for a vaccination program."),
  fundingSource: one(CodeableConcept, "Funding source for the vaccine."),
  reaction: many(ImmunizationReaction, "Details of a reaction that follows immunization."),
  protocolApplied: many(ImmunizationProtocolApplied, "Protocol followed by the provider."),
}), { required: ["status", "vaccineCode", "patient"], requiredChoices: { "occurrence[x]": ["occurrenceDateTime", "occurrenceString"] } });

