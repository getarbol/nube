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
export interface EffectEvidenceSynthesisSampleSize extends BackboneElement {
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
export const EffectEvidenceSynthesisSampleSize: FhirSchema<EffectEvidenceSynthesisSampleSize> = backbone(
  'EffectEvidenceSynthesisSampleSize',
  'What sample size was involved?',
  () => ({
    description: one(string, 'Description of sample size.'),
    numberOfStudies: one(integer, 'How many studies?'),
    numberOfParticipants: one(integer, 'How many participants?'),
  })
);

/** What was the result per exposure? */
export interface EffectEvidenceSynthesisResultsByExposure extends BackboneElement {
  /** Description of results by exposure. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Whether these results are for the exposure state or alternative exposure state. */
  exposureState?: 'exposure' | 'exposure-alternative';
  /** The id and the extensions of exposureState. */
  _exposureState?: Element;
  /** Variant exposure states. */
  variantState?: CodeableConcept;
  /** Risk evidence synthesis. Refers to: RiskEvidenceSynthesis. */
  riskEvidenceSynthesis: Reference;
}
/** What was the result per exposure? */
export const EffectEvidenceSynthesisResultsByExposure: FhirSchema<EffectEvidenceSynthesisResultsByExposure> =
  backbone(
    'EffectEvidenceSynthesisResultsByExposure',
    'What was the result per exposure?',
    () => ({
      description: one(string, 'Description of results by exposure.'),
      exposureState: one(
        oneOf('exposure', 'exposure-alternative'),
        'Whether these results are for the exposure state or alternative exposure state.'
      ),
      variantState: one(CodeableConcept, 'Variant exposure states.'),
      riskEvidenceSynthesis: one(Reference, 'Risk evidence synthesis. Refers to: RiskEvidenceSynthesis.'),
    }),
    { required: ['riskEvidenceSynthesis'] }
  );

/** How precise the estimate is. */
export interface EffectEvidenceSynthesisEffectEstimatePrecisionEstimate extends BackboneElement {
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
export const EffectEvidenceSynthesisEffectEstimatePrecisionEstimate: FhirSchema<EffectEvidenceSynthesisEffectEstimatePrecisionEstimate> =
  backbone('EffectEvidenceSynthesisEffectEstimatePrecisionEstimate', 'How precise the estimate is.', () => ({
    type: one(CodeableConcept, 'Type of precision estimate.'),
    level: one(decimal, 'Level of confidence interval.'),
    from: one(decimal, 'Lower bound.'),
    to: one(decimal, 'Upper bound.'),
  }));

/** What was the estimated effect. */
export interface EffectEvidenceSynthesisEffectEstimate extends BackboneElement {
  /** Description of effect estimate. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Type of efffect estimate. */
  type?: CodeableConcept;
  /** Variant exposure states. */
  variantState?: CodeableConcept;
  /** Point estimate. */
  value?: number;
  /** The id and the extensions of value. */
  _value?: Element;
  /** What unit is the outcome described in? */
  unitOfMeasure?: CodeableConcept;
  /** How precise the estimate is. */
  precisionEstimate?: EffectEvidenceSynthesisEffectEstimatePrecisionEstimate[];
}
/** What was the estimated effect. */
export const EffectEvidenceSynthesisEffectEstimate: FhirSchema<EffectEvidenceSynthesisEffectEstimate> =
  backbone('EffectEvidenceSynthesisEffectEstimate', 'What was the estimated effect.', () => ({
    description: one(string, 'Description of effect estimate.'),
    type: one(CodeableConcept, 'Type of efffect estimate.'),
    variantState: one(CodeableConcept, 'Variant exposure states.'),
    value: one(decimal, 'Point estimate.'),
    unitOfMeasure: one(CodeableConcept, 'What unit is the outcome described in?'),
    precisionEstimate: many(
      EffectEvidenceSynthesisEffectEstimatePrecisionEstimate,
      'How precise the estimate is.'
    ),
  }));

/** A component that contributes to the overall certainty. */
export interface EffectEvidenceSynthesisCertaintyCertaintySubcomponent extends BackboneElement {
  /** Type of subcomponent of certainty rating. */
  type?: CodeableConcept;
  /** Subcomponent certainty rating. */
  rating?: CodeableConcept[];
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
}
/** A component that contributes to the overall certainty. */
export const EffectEvidenceSynthesisCertaintyCertaintySubcomponent: FhirSchema<EffectEvidenceSynthesisCertaintyCertaintySubcomponent> =
  backbone(
    'EffectEvidenceSynthesisCertaintyCertaintySubcomponent',
    'A component that contributes to the overall certainty.',
    () => ({
      type: one(CodeableConcept, 'Type of subcomponent of certainty rating.'),
      rating: many(CodeableConcept, 'Subcomponent certainty rating.'),
      note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    })
  );

/** How certain is the effect. */
export interface EffectEvidenceSynthesisCertainty extends BackboneElement {
  /** Certainty rating. */
  rating?: CodeableConcept[];
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
  /** A component that contributes to the overall certainty. */
  certaintySubcomponent?: EffectEvidenceSynthesisCertaintyCertaintySubcomponent[];
}
/** How certain is the effect. */
export const EffectEvidenceSynthesisCertainty: FhirSchema<EffectEvidenceSynthesisCertainty> = backbone(
  'EffectEvidenceSynthesisCertainty',
  'How certain is the effect.',
  () => ({
    rating: many(CodeableConcept, 'Certainty rating.'),
    note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    certaintySubcomponent: many(
      EffectEvidenceSynthesisCertaintyCertaintySubcomponent,
      'A component that contributes to the overall certainty.'
    ),
  })
);

/** The EffectEvidenceSynthesis resource describes the difference in an outcome between exposures states in a population where the effect estimate is derived from a combination of research studies. */
export interface EffectEvidenceSynthesis extends DomainResource {
  /** Which resource it is. */
  resourceType: 'EffectEvidenceSynthesis';
  /** Canonical identifier for this effect evidence synthesis, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the effect evidence synthesis. */
  identifier?: Identifier[];
  /** Business version of the effect evidence synthesis. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this effect evidence synthesis (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this effect evidence synthesis (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this effect evidence synthesis. */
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
  /** Natural language description of the effect evidence synthesis. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for effect evidence synthesis (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the effect evidence synthesis was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the effect evidence synthesis was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the effect evidence synthesis is expected to be used. */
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
  exposure: Reference;
  /** What comparison exposure? Refers to: EvidenceVariable. */
  exposureAlternative: Reference;
  /** What outcome? Refers to: EvidenceVariable. */
  outcome: Reference;
  /** What sample size was involved? */
  sampleSize?: EffectEvidenceSynthesisSampleSize;
  /** What was the result per exposure? */
  resultsByExposure?: EffectEvidenceSynthesisResultsByExposure[];
  /** What was the estimated effect. */
  effectEstimate?: EffectEvidenceSynthesisEffectEstimate[];
  /** How certain is the effect. */
  certainty?: EffectEvidenceSynthesisCertainty[];
}
/** The EffectEvidenceSynthesis resource describes the difference in an outcome between exposures states in a population where the effect estimate is derived from a combination of research studies. */
export const EffectEvidenceSynthesis: FhirSchema<EffectEvidenceSynthesis> = domainResource(
  'EffectEvidenceSynthesis',
  'The EffectEvidenceSynthesis resource describes the difference in an outcome between exposures states in a population where the effect estimate is derived from a combination of research studies.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this effect evidence synthesis, represented as a URI (globally unique).'
    ),
    identifier: many(Identifier, 'Additional identifier for the effect evidence synthesis.'),
    version: one(string, 'Business version of the effect evidence synthesis.'),
    name: one(string, 'Name for this effect evidence synthesis (computer friendly).'),
    title: one(string, 'Name for this effect evidence synthesis (human friendly).'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The status of this effect evidence synthesis.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the effect evidence synthesis.'),
    note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(
      CodeableConcept,
      'Intended jurisdiction for effect evidence synthesis (if applicable).'
    ),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the effect evidence synthesis was approved by publisher.'),
    lastReviewDate: one(date, 'When the effect evidence synthesis was last reviewed.'),
    effectivePeriod: one(Period, 'When the effect evidence synthesis is expected to be used.'),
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
    exposureAlternative: one(Reference, 'What comparison exposure? Refers to: EvidenceVariable.'),
    outcome: one(Reference, 'What outcome? Refers to: EvidenceVariable.'),
    sampleSize: one(EffectEvidenceSynthesisSampleSize, 'What sample size was involved?'),
    resultsByExposure: many(EffectEvidenceSynthesisResultsByExposure, 'What was the result per exposure?'),
    effectEstimate: many(EffectEvidenceSynthesisEffectEstimate, 'What was the estimated effect.'),
    certainty: many(EffectEvidenceSynthesisCertainty, 'How certain is the effect.'),
  }),
  { required: ['status', 'population', 'exposure', 'exposureAlternative', 'outcome'] }
);
