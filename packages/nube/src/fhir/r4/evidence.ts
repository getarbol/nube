// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactDetail, Identifier, Period, Reference, RelatedArtifact, UsageContext } from './datatypes';

/** The Evidence resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about. */
export type Evidence = R4.Evidence;
export const Evidence: FhirSchema<Evidence> = domainResource("Evidence", "The Evidence resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about.", () => ({
  url: one(uri, "Canonical identifier for this evidence, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the evidence."),
  version: one(string, "Business version of the evidence."),
  name: one(string, "Name for this evidence (computer friendly)."),
  title: one(string, "Name for this evidence (human friendly)."),
  shortTitle: one(string, "Title for use in informal contexts."),
  subtitle: one(string, "Subordinate title of the Evidence."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this evidence."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the evidence."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for evidence (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the evidence was approved by publisher."),
  lastReviewDate: one(date, "When the evidence was last reviewed."),
  effectivePeriod: one(Period, "When the evidence is expected to be used."),
  topic: many(CodeableConcept, "The category of the Evidence, such as Education, Treatment, Assessment, etc."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations, etc."),
  exposureBackground: one(Reference, "What population? Refers to: EvidenceVariable."),
  exposureVariant: many(Reference, "What exposure? Refers to: EvidenceVariable."),
  outcome: many(Reference, "What outcome? Refers to: EvidenceVariable."),
}), { required: ["status", "exposureBackground"] });

