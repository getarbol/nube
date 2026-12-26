// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';

/** Adverse Reaction Events linked to exposure to substance. */
export type AllergyIntoleranceReaction = R4.AllergyIntoleranceReaction;
export const AllergyIntoleranceReaction: FhirSchema<AllergyIntoleranceReaction> = backbone("AllergyIntoleranceReaction", "Adverse Reaction Events linked to exposure to substance.", () => ({
  substance: one(CodeableConcept, "Specific substance or pharmaceutical product considered to be responsible for event."),
  manifestation: many(CodeableConcept, "Clinical symptoms/signs associated with the Event."),
  description: one(string, "Description of the event as a whole."),
  onset: one(dateTime, "Date(/time) when manifestations showed."),
  severity: one(oneOf("mild", "moderate", "severe"), "Clinical assessment of the severity of the reaction event as a whole, potentially considering multiple different manifestations."),
  exposureRoute: one(CodeableConcept, "How the subject was exposed to the substance."),
  note: many(Annotation, "Text about event not captured in other fields."),
}), { required: ["manifestation"] });

/** Risk of harmful or undesirable, physiological response which is unique to an individual and associated with exposure to a substance. */
export type AllergyIntolerance = R4.AllergyIntolerance;
export const AllergyIntolerance: FhirSchema<AllergyIntolerance> = domainResource("AllergyIntolerance", "Risk of harmful or undesirable, physiological response which is unique to an individual and associated with exposure to a substance.", () => ({
  identifier: many(Identifier, "External ids for this item."),
  clinicalStatus: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical": ["active", "inactive", "resolved"] }), "The clinical status of the allergy or intolerance."),
  verificationStatus: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/allergyintolerance-verification": ["unconfirmed", "confirmed", "refuted", "entered-in-error"] }), "Assertion about certainty associated with the propensity, or potential risk, of a reaction to the identified substance (including pharmaceutical product)."),
  type: one(oneOf("allergy", "intolerance"), "Identification of the underlying physiological mechanism for the reaction risk."),
  category: many(oneOf("food", "medication", "environment", "biologic"), "Category of the identified substance."),
  criticality: one(oneOf("low", "high", "unable-to-assess"), "Estimate of the potential clinical harm, or seriousness, of the reaction to the identified substance."),
  code: one(CodeableConcept, "Code that identifies the allergy or intolerance."),
  patient: one(Reference, "Who the sensitivity is for. Refers to: Patient."),
  encounter: one(Reference, "Encounter when the allergy or intolerance was asserted. Refers to: Encounter."),
  onsetDateTime: one(dateTime, "When allergy or intolerance was identified."),
  onsetAge: one(Quantity, "When allergy or intolerance was identified."),
  onsetPeriod: one(Period, "When allergy or intolerance was identified."),
  onsetRange: one(Range, "When allergy or intolerance was identified."),
  onsetString: one(string, "When allergy or intolerance was identified."),
  recordedDate: one(dateTime, "Date first version of the resource instance was recorded."),
  recorder: one(Reference, "Who recorded the sensitivity. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson."),
  asserter: one(Reference, "Source of the information about the allergy. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole."),
  lastOccurrence: one(dateTime, "Date(/time) of last known occurrence of a reaction."),
  note: many(Annotation, "Additional text not captured in other fields."),
  reaction: many(AllergyIntoleranceReaction, "Adverse Reaction Events linked to exposure to substance."),
}), { required: ["patient"], choices: { "onset[x]": ["onsetDateTime", "onsetAge", "onsetPeriod", "onsetRange", "onsetString"] } });

