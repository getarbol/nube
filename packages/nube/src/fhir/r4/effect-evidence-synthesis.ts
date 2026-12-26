// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, decimal, integer, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactDetail, Identifier, Period, Reference, RelatedArtifact, UsageContext } from './datatypes';

/** What sample size was involved? */
export type EffectEvidenceSynthesisSampleSize = R4.EffectEvidenceSynthesisSampleSize;
export const EffectEvidenceSynthesisSampleSize: FhirSchema<EffectEvidenceSynthesisSampleSize> = backbone("EffectEvidenceSynthesisSampleSize", "What sample size was involved?", () => ({
  description: one(string, "Description of sample size."),
  numberOfStudies: one(integer, "How many studies?"),
  numberOfParticipants: one(integer, "How many participants?"),
}));

/** What was the result per exposure? */
export type EffectEvidenceSynthesisResultsByExposure = R4.EffectEvidenceSynthesisResultsByExposure;
export const EffectEvidenceSynthesisResultsByExposure: FhirSchema<EffectEvidenceSynthesisResultsByExposure> = backbone("EffectEvidenceSynthesisResultsByExposure", "What was the result per exposure?", () => ({
  description: one(string, "Description of results by exposure."),
  exposureState: one(oneOf("exposure", "exposure-alternative"), "Whether these results are for the exposure state or alternative exposure state."),
  variantState: one(CodeableConcept, "Variant exposure states."),
  riskEvidenceSynthesis: one(Reference, "Risk evidence synthesis. Refers to: RiskEvidenceSynthesis."),
}), { required: ["riskEvidenceSynthesis"] });

/** How precise the estimate is. */
export type EffectEvidenceSynthesisEffectEstimatePrecisionEstimate = R4.EffectEvidenceSynthesisEffectEstimatePrecisionEstimate;
export const EffectEvidenceSynthesisEffectEstimatePrecisionEstimate: FhirSchema<EffectEvidenceSynthesisEffectEstimatePrecisionEstimate> = backbone("EffectEvidenceSynthesisEffectEstimatePrecisionEstimate", "How precise the estimate is.", () => ({
  type: one(CodeableConcept, "Type of precision estimate."),
  level: one(decimal, "Level of confidence interval."),
  from: one(decimal, "Lower bound."),
  to: one(decimal, "Upper bound."),
}));

/** What was the estimated effect. */
export type EffectEvidenceSynthesisEffectEstimate = R4.EffectEvidenceSynthesisEffectEstimate;
export const EffectEvidenceSynthesisEffectEstimate: FhirSchema<EffectEvidenceSynthesisEffectEstimate> = backbone("EffectEvidenceSynthesisEffectEstimate", "What was the estimated effect.", () => ({
  description: one(string, "Description of effect estimate."),
  type: one(CodeableConcept, "Type of efffect estimate."),
  variantState: one(CodeableConcept, "Variant exposure states."),
  value: one(decimal, "Point estimate."),
  unitOfMeasure: one(CodeableConcept, "What unit is the outcome described in?"),
  precisionEstimate: many(EffectEvidenceSynthesisEffectEstimatePrecisionEstimate, "How precise the estimate is."),
}));

/** A component that contributes to the overall certainty. */
export type EffectEvidenceSynthesisCertaintyCertaintySubcomponent = R4.EffectEvidenceSynthesisCertaintyCertaintySubcomponent;
export const EffectEvidenceSynthesisCertaintyCertaintySubcomponent: FhirSchema<EffectEvidenceSynthesisCertaintyCertaintySubcomponent> = backbone("EffectEvidenceSynthesisCertaintyCertaintySubcomponent", "A component that contributes to the overall certainty.", () => ({
  type: one(CodeableConcept, "Type of subcomponent of certainty rating."),
  rating: many(CodeableConcept, "Subcomponent certainty rating."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
}));

/** How certain is the effect. */
export type EffectEvidenceSynthesisCertainty = R4.EffectEvidenceSynthesisCertainty;
export const EffectEvidenceSynthesisCertainty: FhirSchema<EffectEvidenceSynthesisCertainty> = backbone("EffectEvidenceSynthesisCertainty", "How certain is the effect.", () => ({
  rating: many(CodeableConcept, "Certainty rating."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
  certaintySubcomponent: many(EffectEvidenceSynthesisCertaintyCertaintySubcomponent, "A component that contributes to the overall certainty."),
}));

/** The EffectEvidenceSynthesis resource describes the difference in an outcome between exposures states in a population where the effect estimate is derived from a combination of research studies. */
export type EffectEvidenceSynthesis = R4.EffectEvidenceSynthesis;
export const EffectEvidenceSynthesis: FhirSchema<EffectEvidenceSynthesis> = domainResource("EffectEvidenceSynthesis", "The EffectEvidenceSynthesis resource describes the difference in an outcome between exposures states in a population where the effect estimate is derived from a combination of research studies.", () => ({
  url: one(uri, "Canonical identifier for this effect evidence synthesis, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the effect evidence synthesis."),
  version: one(string, "Business version of the effect evidence synthesis."),
  name: one(string, "Name for this effect evidence synthesis (computer friendly)."),
  title: one(string, "Name for this effect evidence synthesis (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this effect evidence synthesis."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the effect evidence synthesis."),
  note: many(Annotation, "Used for footnotes or explanatory notes."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for effect evidence synthesis (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the effect evidence synthesis was approved by publisher."),
  lastReviewDate: one(date, "When the effect evidence synthesis was last reviewed."),
  effectivePeriod: one(Period, "When the effect evidence synthesis is expected to be used."),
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
  exposureAlternative: one(Reference, "What comparison exposure? Refers to: EvidenceVariable."),
  outcome: one(Reference, "What outcome? Refers to: EvidenceVariable."),
  sampleSize: one(EffectEvidenceSynthesisSampleSize, "What sample size was involved?"),
  resultsByExposure: many(EffectEvidenceSynthesisResultsByExposure, "What was the result per exposure?"),
  effectEstimate: many(EffectEvidenceSynthesisEffectEstimate, "What was the estimated effect."),
  certainty: many(EffectEvidenceSynthesisCertainty, "How certain is the effect."),
}), { required: ["status", "population", "exposure", "exposureAlternative", "outcome"] });

