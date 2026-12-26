// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, decimal, integer, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactDetail, Identifier, Period, Reference, RelatedArtifact, UsageContext } from './datatypes';

/** What sample size was involved? */
export type RiskEvidenceSynthesisSampleSize = R4.RiskEvidenceSynthesisSampleSize;
export const RiskEvidenceSynthesisSampleSize: FhirSchema<RiskEvidenceSynthesisSampleSize> = backbone("RiskEvidenceSynthesisSampleSize", "What sample size was involved?", () => ({
  description: one(string, "Description of sample size."),
  numberOfStudies: one(integer, "How many studies?"),
  numberOfParticipants: one(integer, "How many participants?"),
}));

/** How precise the estimate is. */
export type RiskEvidenceSynthesisRiskEstimatePrecisionEstimate = R4.RiskEvidenceSynthesisRiskEstimatePrecisionEstimate;
export const RiskEvidenceSynthesisRiskEstimatePrecisionEstimate: FhirSchema<RiskEvidenceSynthesisRiskEstimatePrecisionEstimate> = backbone("RiskEvidenceSynthesisRiskEstimatePrecisionEstimate", "How precise the estimate is.", () => ({
  type: one(CodeableConcept, "Type of precision estimate."),
  level: one(decimal, "Level of confidence interval."),
  from: one(decimal, "Lower bound."),
  to: one(decimal, "Upper bound."),
}));

/** What was the estimated risk. */
export type RiskEvidenceSynthesisRiskEstimate = R4.RiskEvidenceSynthesisRiskEstimate;
export const RiskEvidenceSynthesisRiskEstimate: FhirSchema<RiskEvidenceSynthesisRiskEstimate> = backbone("RiskEvidenceSynthesisRiskEstimate", "What was the estimated risk.", () => ({
  description: one(string, "Description of risk estimate."),
  type: one(CodeableConcept, "Type of risk estimate."),
  value: one(decimal, "Point estimate."),
  unitOfMeasure: one(CodeableConcept, "What unit is the outcome described in?"),
  denominatorCount: one(integer, "Sample size for group measured."),
  numeratorCount: one(integer, "Number with the outcome."),
  precisionEstimate: many(RiskEvidenceSynthesisRiskEstimatePrecisionEstimate, "How precise the estimate is."),
}));

/** A component that contributes to the overall certainty. */
export type RiskEvidenceSynthesisCertaintyCertaintySubcomponent = R4.RiskEvidenceSynthesisCertaintyCertaintySubcomponent;
export const RiskEvidenceSynthesisCertaintyCertaintySubcomponent: FhirSchema<RiskEvidenceSynthesisCertaintyCertaintySubcomponent> = backbone("RiskEvidenceSynthesisCertaintyCertaintySubcomponent", "A component that contributes to the overall certainty.", () => ({
  type: one(CodeableConcept, "Type of subcomponent of certainty rating."),
  rating: many(CodeableConcept, "Subcomponent certainty rating."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
}));

/** How certain is the risk. */
export type RiskEvidenceSynthesisCertainty = R4.RiskEvidenceSynthesisCertainty;
export const RiskEvidenceSynthesisCertainty: FhirSchema<RiskEvidenceSynthesisCertainty> = backbone("RiskEvidenceSynthesisCertainty", "How certain is the risk.", () => ({
  rating: many(CodeableConcept, "Certainty rating."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
  certaintySubcomponent: many(RiskEvidenceSynthesisCertaintyCertaintySubcomponent, "A component that contributes to the overall certainty."),
}));

/** The RiskEvidenceSynthesis resource describes the likelihood of an outcome in a population plus exposure state where the risk estimate is derived from a combination of research studies. */
export type RiskEvidenceSynthesis = R4.RiskEvidenceSynthesis;
export const RiskEvidenceSynthesis: FhirSchema<RiskEvidenceSynthesis> = domainResource("RiskEvidenceSynthesis", "The RiskEvidenceSynthesis resource describes the likelihood of an outcome in a population plus exposure state where the risk estimate is derived from a combination of research studies.", () => ({
  url: one(uri, "Canonical identifier for this risk evidence synthesis, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the risk evidence synthesis."),
  version: one(string, "Business version of the risk evidence synthesis."),
  name: one(string, "Name for this risk evidence synthesis (computer friendly)."),
  title: one(string, "Name for this risk evidence synthesis (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this risk evidence synthesis."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the risk evidence synthesis."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for risk evidence synthesis (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the risk evidence synthesis was approved by publisher."),
  lastReviewDate: one(date, "When the risk evidence synthesis was last reviewed."),
  effectivePeriod: one(Period, "When the risk evidence synthesis is expected to be used."),
  topic: many(CodeableConcept, "The category of the EffectEvidenceSynthesis, such as Education, Treatment, Assessment, etc."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations, etc."),
  synthesisType: one(CodeableConcept, "Type of synthesis."),
  studyType: one(CodeableConcept, "Type of study."),
  population: one(Reference, "What population? Refers to: EvidenceVariable."),
  exposure: one(Reference, "What exposure? Refers to: EvidenceVariable."),
  outcome: one(Reference, "What outcome? Refers to: EvidenceVariable."),
  sampleSize: one(RiskEvidenceSynthesisSampleSize, "What sample size was involved?"),
  riskEstimate: one(RiskEvidenceSynthesisRiskEstimate, "What was the estimated risk."),
  certainty: many(RiskEvidenceSynthesisCertainty, "How certain is the risk."),
}), { required: ["status", "population", "outcome"] });

