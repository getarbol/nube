// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, DataRequirement, Expression, Identifier, Period, Quantity, Reference, RelatedArtifact, Timing, UsageContext } from './datatypes';

/** What defines the members of the research element. */
export type ResearchElementDefinitionCharacteristic = R4.ResearchElementDefinitionCharacteristic;
export const ResearchElementDefinitionCharacteristic: FhirSchema<ResearchElementDefinitionCharacteristic> = backbone("ResearchElementDefinitionCharacteristic", "What defines the members of the research element.", () => ({
  definitionCodeableConcept: one(CodeableConcept, "What code or expression defines members? Refers to: ValueSet."),
  definitionCanonical: one(canonical, "What code or expression defines members? Refers to: ValueSet."),
  definitionExpression: one(Expression, "What code or expression defines members? Refers to: ValueSet."),
  definitionDataRequirement: one(DataRequirement, "What code or expression defines members? Refers to: ValueSet."),
  usageContext: many(UsageContext, "What code/value pairs define members?"),
  exclude: one(boolean, "Whether the characteristic includes or excludes members."),
  unitOfMeasure: one(CodeableConcept, "What unit is the outcome described in?"),
  studyEffectiveDescription: one(string, "What time period does the study cover."),
  studyEffectiveDateTime: one(dateTime, "What time period does the study cover."),
  studyEffectivePeriod: one(Period, "What time period does the study cover."),
  studyEffectiveDuration: one(Quantity, "What time period does the study cover."),
  studyEffectiveTiming: one(Timing, "What time period does the study cover."),
  studyEffectiveTimeFromStart: one(Quantity, "Observation time from study start."),
  studyEffectiveGroupMeasure: one(oneOf("mean", "median", "mean-of-mean", "mean-of-median", "median-of-mean", "median-of-median"), "Indicates how elements are aggregated within the study effective period."),
  participantEffectiveDescription: one(string, "What time period do participants cover."),
  participantEffectiveDateTime: one(dateTime, "What time period do participants cover."),
  participantEffectivePeriod: one(Period, "What time period do participants cover."),
  participantEffectiveDuration: one(Quantity, "What time period do participants cover."),
  participantEffectiveTiming: one(Timing, "What time period do participants cover."),
  participantEffectiveTimeFromStart: one(Quantity, "Observation time from study start."),
  participantEffectiveGroupMeasure: one(oneOf("mean", "median", "mean-of-mean", "mean-of-median", "median-of-mean", "median-of-median"), "Indicates how elements are aggregated within the study effective period."),
}), { choices: { "studyEffective[x]": ["studyEffectiveDateTime", "studyEffectivePeriod", "studyEffectiveDuration", "studyEffectiveTiming"], "participantEffective[x]": ["participantEffectiveDateTime", "participantEffectivePeriod", "participantEffectiveDuration", "participantEffectiveTiming"] }, requiredChoices: { "definition[x]": ["definitionCodeableConcept", "definitionCanonical", "definitionExpression", "definitionDataRequirement"] } });

/** The ResearchElementDefinition resource describes a "PICO" element that knowledge (evidence, assertion, recommendation) is about. */
export type ResearchElementDefinition = R4.ResearchElementDefinition;
export const ResearchElementDefinition: FhirSchema<ResearchElementDefinition> = domainResource("ResearchElementDefinition", "The ResearchElementDefinition resource describes a \"PICO\" element that knowledge (evidence, assertion, recommendation) is about.", () => ({
  url: one(uri, "Canonical identifier for this research element definition, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the research element definition."),
  version: one(string, "Business version of the research element definition."),
  name: one(string, "Name for this research element definition (computer friendly)."),
  title: one(string, "Name for this research element definition (human friendly)."),
  shortTitle: one(string, "Title for use in informal contexts."),
  subtitle: one(string, "Subordinate title of the ResearchElementDefinition."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this research element definition."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  subjectCodeableConcept: one(CodeableConcept, "E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group."),
  subjectReference: one(Reference, "E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the research element definition."),
  comment: many(string, "Used for footnotes or explanatory notes."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for research element definition (if applicable)."),
  purpose: one(markdown, "Why this research element definition is defined."),
  usage: one(string, "Describes the clinical usage of the ResearchElementDefinition."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the research element definition was approved by publisher."),
  lastReviewDate: one(date, "When the research element definition was last reviewed."),
  effectivePeriod: one(Period, "When the research element definition is expected to be used."),
  topic: many(CodeableConcept, "The category of the ResearchElementDefinition, such as Education, Treatment, Assessment, etc."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations, etc."),
  library: many(canonical, "Logic used by the ResearchElementDefinition. Refers to: Library."),
  type: one(oneOf("population", "exposure", "outcome"), "The type of research element, a population, an exposure, or an outcome."),
  variableType: one(oneOf("dichotomous", "continuous", "descriptive"), "The type of the outcome (e.g. Dichotomous, Continuous, or Descriptive)."),
  characteristic: many(ResearchElementDefinitionCharacteristic, "What defines the members of the research element."),
}), { required: ["status", "type", "characteristic"], choices: { "subject[x]": ["subjectCodeableConcept", "subjectReference"] } });

