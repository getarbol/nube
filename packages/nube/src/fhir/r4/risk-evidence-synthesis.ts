// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, decimal, integer, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  ContactDetail,
  Identifier,
  Period,
  Reference,
  RelatedArtifact,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** What sample size was involved? */
export interface RiskEvidenceSynthesisSampleSize extends BackboneElement {
  /** Description of sample size. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** How many studies? */
  numberOfStudies?: number;
  /** The id and the extensions of numberOfStudies. */
  _numberOfStudies?: Element;
  /** How many participants? */
  numberOfParticipants?: number;
  /** The id and the extensions of numberOfParticipants. */
  _numberOfParticipants?: Element;
}
/** What sample size was involved? */
export const RiskEvidenceSynthesisSampleSize: FhirSchema<RiskEvidenceSynthesisSampleSize> = backbone(
  'RiskEvidenceSynthesisSampleSize',
  'What sample size was involved?',
  () => ({
    description: one(string, 'Description of sample size.'),
    numberOfStudies: one(integer, 'How many studies?'),
    numberOfParticipants: one(integer, 'How many participants?'),
  })
);

/** How precise the estimate is. */
export interface RiskEvidenceSynthesisRiskEstimatePrecisionEstimate extends BackboneElement {
  /** Type of precision estimate. */
  type?: CodeableConcept;
  /** Level of confidence interval. */
  level?: number;
  /** The id and the extensions of level. */
  _level?: Element;
  /** Lower bound. */
  from?: number;
  /** The id and the extensions of from. */
  _from?: Element;
  /** Upper bound. */
  to?: number;
  /** The id and the extensions of to. */
  _to?: Element;
}
/** How precise the estimate is. */
export const RiskEvidenceSynthesisRiskEstimatePrecisionEstimate: FhirSchema<RiskEvidenceSynthesisRiskEstimatePrecisionEstimate> =
  backbone('RiskEvidenceSynthesisRiskEstimatePrecisionEstimate', 'How precise the estimate is.', () => ({
    type: one(CodeableConcept, 'Type of precision estimate.'),
    level: one(decimal, 'Level of confidence interval.'),
    from: one(decimal, 'Lower bound.'),
    to: one(decimal, 'Upper bound.'),
  }));

/** What was the estimated risk. */
export interface RiskEvidenceSynthesisRiskEstimate extends BackboneElement {
  /** Description of risk estimate. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Type of risk estimate. */
  type?: CodeableConcept;
  /** Point estimate. */
  value?: number;
  /** The id and the extensions of value. */
  _value?: Element;
  /** What unit is the outcome described in? */
  unitOfMeasure?: CodeableConcept;
  /** Sample size for group measured. */
  denominatorCount?: number;
  /** The id and the extensions of denominatorCount. */
  _denominatorCount?: Element;
  /** Number with the outcome. */
  numeratorCount?: number;
  /** The id and the extensions of numeratorCount. */
  _numeratorCount?: Element;
  /** How precise the estimate is. */
  precisionEstimate?: RiskEvidenceSynthesisRiskEstimatePrecisionEstimate[];
}
/** What was the estimated risk. */
export const RiskEvidenceSynthesisRiskEstimate: FhirSchema<RiskEvidenceSynthesisRiskEstimate> = backbone(
  'RiskEvidenceSynthesisRiskEstimate',
  'What was the estimated risk.',
  () => ({
    description: one(string, 'Description of risk estimate.'),
    type: one(CodeableConcept, 'Type of risk estimate.'),
    value: one(decimal, 'Point estimate.'),
    unitOfMeasure: one(CodeableConcept, 'What unit is the outcome described in?'),
    denominatorCount: one(integer, 'Sample size for group measured.'),
    numeratorCount: one(integer, 'Number with the outcome.'),
    precisionEstimate: many(
      RiskEvidenceSynthesisRiskEstimatePrecisionEstimate,
      'How precise the estimate is.'
    ),
  })
);

/** A component that contributes to the overall certainty. */
export interface RiskEvidenceSynthesisCertaintyCertaintySubcomponent extends BackboneElement {
  /** Type of subcomponent of certainty rating. */
  type?: CodeableConcept;
  /** Subcomponent certainty rating. */
  rating?: CodeableConcept[];
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
}
/** A component that contributes to the overall certainty. */
export const RiskEvidenceSynthesisCertaintyCertaintySubcomponent: FhirSchema<RiskEvidenceSynthesisCertaintyCertaintySubcomponent> =
  backbone(
    'RiskEvidenceSynthesisCertaintyCertaintySubcomponent',
    'A component that contributes to the overall certainty.',
    () => ({
      type: one(CodeableConcept, 'Type of subcomponent of certainty rating.'),
      rating: many(CodeableConcept, 'Subcomponent certainty rating.'),
      note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    })
  );

/** How certain is the risk. */
export interface RiskEvidenceSynthesisCertainty extends BackboneElement {
  /** Certainty rating. */
  rating?: CodeableConcept[];
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
  /** A component that contributes to the overall certainty. */
  certaintySubcomponent?: RiskEvidenceSynthesisCertaintyCertaintySubcomponent[];
}
/** How certain is the risk. */
export const RiskEvidenceSynthesisCertainty: FhirSchema<RiskEvidenceSynthesisCertainty> = backbone(
  'RiskEvidenceSynthesisCertainty',
  'How certain is the risk.',
  () => ({
    rating: many(CodeableConcept, 'Certainty rating.'),
    note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    certaintySubcomponent: many(
      RiskEvidenceSynthesisCertaintyCertaintySubcomponent,
      'A component that contributes to the overall certainty.'
    ),
  })
);

/** The RiskEvidenceSynthesis resource describes the likelihood of an outcome in a population plus exposure state where the risk estimate is derived from a combination of research studies. */
export interface RiskEvidenceSynthesis extends DomainResource {
  /** Which resource it is. */
  resourceType: 'RiskEvidenceSynthesis';
  /** Canonical identifier for this risk evidence synthesis, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the risk evidence synthesis. */
  identifier?: Identifier[];
  /** Business version of the risk evidence synthesis. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this risk evidence synthesis (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this risk evidence synthesis (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this risk evidence synthesis. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Date last changed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Natural language description of the risk evidence synthesis. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for risk evidence synthesis (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the risk evidence synthesis was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the risk evidence synthesis was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the risk evidence synthesis is expected to be used. */
  effectivePeriod?: Period;
  /** The category of the EffectEvidenceSynthesis, such as Education, Treatment, Assessment, etc. */
  topic?: CodeableConcept[];
  /** Who authored the content. */
  author?: ContactDetail[];
  /** Who edited the content. */
  editor?: ContactDetail[];
  /** Who reviewed the content. */
  reviewer?: ContactDetail[];
  /** Who endorsed the content. */
  endorser?: ContactDetail[];
  /** Additional documentation, citations, etc. */
  relatedArtifact?: RelatedArtifact[];
  /** Type of synthesis. */
  synthesisType?: CodeableConcept;
  /** Type of study. */
  studyType?: CodeableConcept;
  /** What population? Refers to: EvidenceVariable. */
  population: Reference;
  /** What exposure? Refers to: EvidenceVariable. */
  exposure?: Reference;
  /** What outcome? Refers to: EvidenceVariable. */
  outcome: Reference;
  /** What sample size was involved? */
  sampleSize?: RiskEvidenceSynthesisSampleSize;
  /** What was the estimated risk. */
  riskEstimate?: RiskEvidenceSynthesisRiskEstimate;
  /** How certain is the risk. */
  certainty?: RiskEvidenceSynthesisCertainty[];
}
/** The RiskEvidenceSynthesis resource describes the likelihood of an outcome in a population plus exposure state where the risk estimate is derived from a combination of research studies. */
export const RiskEvidenceSynthesis: FhirSchema<RiskEvidenceSynthesis> = domainResource(
  'RiskEvidenceSynthesis',
  'The RiskEvidenceSynthesis resource describes the likelihood of an outcome in a population plus exposure state where the risk estimate is derived from a combination of research studies.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this risk evidence synthesis, represented as a URI (globally unique).'
    ),
    identifier: many(Identifier, 'Additional identifier for the risk evidence synthesis.'),
    version: one(string, 'Business version of the risk evidence synthesis.'),
    name: one(string, 'Name for this risk evidence synthesis (computer friendly).'),
    title: one(string, 'Name for this risk evidence synthesis (human friendly).'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The status of this risk evidence synthesis.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the risk evidence synthesis.'),
    note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for risk evidence synthesis (if applicable).'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the risk evidence synthesis was approved by publisher.'),
    lastReviewDate: one(date, 'When the risk evidence synthesis was last reviewed.'),
    effectivePeriod: one(Period, 'When the risk evidence synthesis is expected to be used.'),
    topic: many(
      CodeableConcept,
      'The category of the EffectEvidenceSynthesis, such as Education, Treatment, Assessment, etc.'
    ),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations, etc.'),
    synthesisType: one(CodeableConcept, 'Type of synthesis.'),
    studyType: one(CodeableConcept, 'Type of study.'),
    population: one(Reference, 'What population? Refers to: EvidenceVariable.'),
    exposure: one(Reference, 'What exposure? Refers to: EvidenceVariable.'),
    outcome: one(Reference, 'What outcome? Refers to: EvidenceVariable.'),
    sampleSize: one(RiskEvidenceSynthesisSampleSize, 'What sample size was involved?'),
    riskEstimate: one(RiskEvidenceSynthesisRiskEstimate, 'What was the estimated risk.'),
    certainty: many(RiskEvidenceSynthesisCertainty, 'How certain is the risk.'),
  }),
  { required: ['status', 'population', 'outcome'] }
);
