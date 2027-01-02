// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, choice, date, dateTime, listedCode, many, markdown, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactDetail, DataRequirement, Expression, Identifier, Period, Quantity, Reference, RelatedArtifact, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** What defines the members of the evidence element. */
export type EvidenceVariableCharacteristic = R4.EvidenceVariableCharacteristic;
export const EvidenceVariableCharacteristic: FhirSchema<EvidenceVariableCharacteristic> = backbone("EvidenceVariableCharacteristic", "What defines the members of the evidence element.", () => ({
  description: one(string, "Natural language description of the characteristic."),
  definition: required(choice({ Reference, canonical, CodeableConcept, Expression, DataRequirement, TriggerDefinition }, "What code or expression defines members? Refers to: Group, ActivityDefinition.")),
  usageContext: many(UsageContext, "What code/value pairs define members?"),
  exclude: one(boolean, "Whether the characteristic includes or excludes members."),
  participantEffective: choice({ dateTime, Period, Duration: Quantity, Timing }, "What time period do participants cover."),
  timeFromStart: one(Quantity, "Observation time from study start."),
  groupMeasure: one(listedCode("mean", "median", "mean-of-mean", "mean-of-median", "median-of-mean", "median-of-median"), "Indicates how elements are aggregated within the study effective period."),
}));

/** The EvidenceVariable resource describes a "PICO" element that knowledge (evidence, assertion, recommendation) is about. */
export type EvidenceVariable = R4.EvidenceVariable;
export const EvidenceVariable: FhirSchema<EvidenceVariable> = domainResource("EvidenceVariable", "The EvidenceVariable resource describes a \"PICO\" element that knowledge (evidence, assertion, recommendation) is about.", () => ({
  url: one(uri, "Canonical identifier for this evidence variable, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the evidence variable."),
  version: one(string, "Business version of the evidence variable."),
  name: one(string, "Name for this evidence variable (computer friendly)."),
  title: one(string, "Name for this evidence variable (human friendly)."),
  shortTitle: one(string, "Title for use in informal contexts."),
  subtitle: one(string, "Subordinate title of the EvidenceVariable."),
  status: required(one(listedCode("draft", "active", "retired", "unknown"), "The status of this evidence variable.")),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the evidence variable."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for evidence variable (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the evidence variable was approved by publisher."),
  lastReviewDate: one(date, "When the evidence variable was last reviewed."),
  effectivePeriod: one(Period, "When the evidence variable is expected to be used."),
  topic: many(CodeableConcept, "The category of the EvidenceVariable, such as Education, Treatment, Assessment, etc."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations, etc."),
  type: one(listedCode("dichotomous", "continuous", "descriptive"), "The type of evidence element, a population, an exposure, or an outcome."),
  characteristic: required(many(EvidenceVariableCharacteristic)),
}));

