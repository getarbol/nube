// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Identifier, Period, Reference, RelatedArtifact, UsageContext } from './datatypes';

/** The ResearchDefinition resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about. */
export type ResearchDefinition = R4.ResearchDefinition;
export const ResearchDefinition: FhirSchema<ResearchDefinition> = domainResource("ResearchDefinition", "The ResearchDefinition resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about.", () => ({
  url: one(uri, "Canonical identifier for this research definition, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the research definition."),
  version: one(string, "Business version of the research definition."),
  name: one(string, "Name for this research definition (computer friendly)."),
  title: one(string, "Name for this research definition (human friendly)."),
  shortTitle: one(string, "Title for use in informal contexts."),
  subtitle: one(string, "Subordinate title of the ResearchDefinition."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this research definition."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  subjectCodeableConcept: one(CodeableConcept, "E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group."),
  subjectReference: one(Reference, "E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the research definition."),
  comment: many(string, "Used for footnotes or explanatory notes."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for research definition (if applicable)."),
  purpose: one(markdown, "Why this research definition is defined."),
  usage: one(string, "Describes the clinical usage of the ResearchDefinition."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the research definition was approved by publisher."),
  lastReviewDate: one(date, "When the research definition was last reviewed."),
  effectivePeriod: one(Period, "When the research definition is expected to be used."),
  topic: many(CodeableConcept, "The category of the ResearchDefinition, such as Education, Treatment, Assessment, etc."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations, etc."),
  library: many(canonical, "Logic used by the ResearchDefinition. Refers to: Library."),
  population: one(Reference, "What population? Refers to: ResearchElementDefinition."),
  exposure: one(Reference, "What exposure? Refers to: ResearchElementDefinition."),
  exposureAlternative: one(Reference, "What alternative exposure state? Refers to: ResearchElementDefinition."),
  outcome: one(Reference, "What outcome? Refers to: ResearchElementDefinition."),
}), { required: ["status", "population"], choices: { "subject[x]": ["subjectCodeableConcept", "subjectReference"] } });

