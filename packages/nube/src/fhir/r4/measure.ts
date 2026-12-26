// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  bound,
  canonical,
  date,
  dateTime,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  ContactDetail,
  Expression,
  Identifier,
  Period,
  Reference,
  RelatedArtifact,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Population criteria. */
export interface MeasureGroupPopulation extends BackboneElement {
  /** The type of population criteria. */
  code?: CodeableConcept;
  /** The human readable description of this population criteria. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The criteria that defines this population. */
  criteria: Expression;
}
/** Population criteria. */
export const MeasureGroupPopulation: FhirSchema<MeasureGroupPopulation> = backbone(
  'MeasureGroupPopulation',
  'Population criteria.',
  () => ({
    code: one(CodeableConcept, 'The type of population criteria.'),
    description: one(string, 'The human readable description of this population criteria.'),
    criteria: one(Expression, 'The criteria that defines this population.'),
  }),
  { required: ['criteria'] }
);

/** Stratifier criteria component for the measure. */
export interface MeasureGroupStratifierComponent extends BackboneElement {
  /** Meaning of the stratifier component. */
  code?: CodeableConcept;
  /** The human readable description of this stratifier component. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Component of how the measure should be stratified. */
  criteria: Expression;
}
/** Stratifier criteria component for the measure. */
export const MeasureGroupStratifierComponent: FhirSchema<MeasureGroupStratifierComponent> = backbone(
  'MeasureGroupStratifierComponent',
  'Stratifier criteria component for the measure.',
  () => ({
    code: one(CodeableConcept, 'Meaning of the stratifier component.'),
    description: one(string, 'The human readable description of this stratifier component.'),
    criteria: one(Expression, 'Component of how the measure should be stratified.'),
  }),
  { required: ['criteria'] }
);

/** Stratifier criteria for the measure. */
export interface MeasureGroupStratifier extends BackboneElement {
  /** Meaning of the stratifier. */
  code?: CodeableConcept;
  /** The human readable description of this stratifier. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** How the measure should be stratified. */
  criteria?: Expression;
  /** Stratifier criteria component for the measure. */
  component?: MeasureGroupStratifierComponent[];
}
/** Stratifier criteria for the measure. */
export const MeasureGroupStratifier: FhirSchema<MeasureGroupStratifier> = backbone(
  'MeasureGroupStratifier',
  'Stratifier criteria for the measure.',
  () => ({
    code: one(CodeableConcept, 'Meaning of the stratifier.'),
    description: one(string, 'The human readable description of this stratifier.'),
    criteria: one(Expression, 'How the measure should be stratified.'),
    component: many(MeasureGroupStratifierComponent, 'Stratifier criteria component for the measure.'),
  })
);

/** Population criteria group. */
export interface MeasureGroup extends BackboneElement {
  /** Meaning of the group. */
  code?: CodeableConcept;
  /** Summary description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Population criteria. */
  population?: MeasureGroupPopulation[];
  /** Stratifier criteria for the measure. */
  stratifier?: MeasureGroupStratifier[];
}
/** Population criteria group. */
export const MeasureGroup: FhirSchema<MeasureGroup> = backbone(
  'MeasureGroup',
  'Population criteria group.',
  () => ({
    code: one(CodeableConcept, 'Meaning of the group.'),
    description: one(string, 'Summary description.'),
    population: many(MeasureGroupPopulation, 'Population criteria.'),
    stratifier: many(MeasureGroupStratifier, 'Stratifier criteria for the measure.'),
  })
);

/** What other data should be reported with the measure. */
export interface MeasureSupplementalData extends BackboneElement {
  /** Meaning of the supplemental data. */
  code?: CodeableConcept;
  /** An indicator of the intended usage for the supplemental data element. */
  usage?: CodeableConcept[];
  /** The human readable description of this supplemental data. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Expression describing additional data to be reported. */
  criteria: Expression;
}
/** What other data should be reported with the measure. */
export const MeasureSupplementalData: FhirSchema<MeasureSupplementalData> = backbone(
  'MeasureSupplementalData',
  'What other data should be reported with the measure.',
  () => ({
    code: one(CodeableConcept, 'Meaning of the supplemental data.'),
    usage: many(CodeableConcept, 'An indicator of the intended usage for the supplemental data element.'),
    description: one(string, 'The human readable description of this supplemental data.'),
    criteria: one(Expression, 'Expression describing additional data to be reported.'),
  }),
  { required: ['criteria'] }
);

/** The Measure resource provides the definition of a quality measure. */
export interface Measure extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Measure';
  /** Canonical identifier for this measure, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the measure. */
  identifier?: Identifier[];
  /** Business version of the measure. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this measure (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this measure (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Subordinate title of the measure. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** The status of this measure. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group. */
  subjectCodeableConcept?: CodeableConcept;
  /** E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group. */
  subjectReference?: Reference;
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
  /** Natural language description of the measure. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for measure (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this measure is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Describes the clinical usage of the measure. */
  usage?: string;
  /** The id and the extensions of usage. */
  _usage?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the measure was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the measure was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the measure is expected to be used. */
  effectivePeriod?: Period;
  /** The category of the measure, such as Education, Treatment, Assessment, etc. */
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
  /** Logic used by the measure. Refers to: Library. */
  library?: string[];
  /** The id and the extensions of library. */
  _library?: (Element | null)[];
  /** Disclaimer for use of the measure or its referenced content. */
  disclaimer?: string;
  /** The id and the extensions of disclaimer. */
  _disclaimer?: Element;
  /** Indicates how the calculation is performed for the measure, including proportion, ratio, continuous-variable, and cohort. */
  scoring?: CodeableConcept;
  /** If this is a composite measure, the scoring method used to combine the component measures to determine the composite score. */
  compositeScoring?: CodeableConcept;
  /** Indicates whether the measure is used to examine a process, an outcome over time, a patient-reported outcome, or a structure measure such as utilization. */
  type?: CodeableConcept[];
  /** How risk adjustment is applied for this measure. */
  riskAdjustment?: string;
  /** The id and the extensions of riskAdjustment. */
  _riskAdjustment?: Element;
  /** How is rate aggregation performed for this measure. */
  rateAggregation?: string;
  /** The id and the extensions of rateAggregation. */
  _rateAggregation?: Element;
  /** Detailed description of why the measure exists. */
  rationale?: string;
  /** The id and the extensions of rationale. */
  _rationale?: Element;
  /** Summary of clinical guidelines. */
  clinicalRecommendationStatement?: string;
  /** The id and the extensions of clinicalRecommendationStatement. */
  _clinicalRecommendationStatement?: Element;
  /** Information on whether an increase or decrease in score is the preferred result (e.g., a higher score indicates better quality OR a lower score indicates better quality OR quality is within a range). */
  improvementNotation?: CodeableConcept;
  /** Defined terms used in the measure documentation. */
  definition?: string[];
  /** The id and the extensions of definition. */
  _definition?: (Element | null)[];
  /** Additional guidance for implementers. */
  guidance?: string;
  /** The id and the extensions of guidance. */
  _guidance?: Element;
  /** Population criteria group. */
  group?: MeasureGroup[];
  /** What other data should be reported with the measure. */
  supplementalData?: MeasureSupplementalData[];
}
/** The Measure resource provides the definition of a quality measure. */
export const Measure: FhirSchema<Measure> = domainResource(
  'Measure',
  'The Measure resource provides the definition of a quality measure.',
  () => ({
    url: one(uri, 'Canonical identifier for this measure, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the measure.'),
    version: one(string, 'Business version of the measure.'),
    name: one(string, 'Name for this measure (computer friendly).'),
    title: one(string, 'Name for this measure (human friendly).'),
    subtitle: one(string, 'Subordinate title of the measure.'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this measure.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    subjectCodeableConcept: one(
      CodeableConcept,
      'E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group.'
    ),
    subjectReference: one(
      Reference,
      'E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the measure.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for measure (if applicable).'),
    purpose: one(markdown, 'Why this measure is defined.'),
    usage: one(string, 'Describes the clinical usage of the measure.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the measure was approved by publisher.'),
    lastReviewDate: one(date, 'When the measure was last reviewed.'),
    effectivePeriod: one(Period, 'When the measure is expected to be used.'),
    topic: many(
      CodeableConcept,
      'The category of the measure, such as Education, Treatment, Assessment, etc.'
    ),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations, etc.'),
    library: many(canonical, 'Logic used by the measure. Refers to: Library.'),
    disclaimer: one(markdown, 'Disclaimer for use of the measure or its referenced content.'),
    scoring: one(
      CodeableConcept,
      'Indicates how the calculation is performed for the measure, including proportion, ratio, continuous-variable, and cohort.'
    ),
    compositeScoring: one(
      CodeableConcept,
      'If this is a composite measure, the scoring method used to combine the component measures to determine the composite score.'
    ),
    type: many(
      CodeableConcept,
      'Indicates whether the measure is used to examine a process, an outcome over time, a patient-reported outcome, or a structure measure such as utilization.'
    ),
    riskAdjustment: one(string, 'How risk adjustment is applied for this measure.'),
    rateAggregation: one(string, 'How is rate aggregation performed for this measure.'),
    rationale: one(markdown, 'Detailed description of why the measure exists.'),
    clinicalRecommendationStatement: one(markdown, 'Summary of clinical guidelines.'),
    improvementNotation: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/measure-improvement-notation': ['increase', 'decrease'],
      }),
      'Information on whether an increase or decrease in score is the preferred result (e.g., a higher score indicates better quality OR a lower score indicates better quality OR quality is within a range).'
    ),
    definition: many(markdown, 'Defined terms used in the measure documentation.'),
    guidance: one(markdown, 'Additional guidance for implementers.'),
    group: many(MeasureGroup, 'Population criteria group.'),
    supplementalData: many(MeasureSupplementalData, 'What other data should be reported with the measure.'),
  }),
  {
    required: ['status'],
    choices: { 'subject[x]': ['subjectCodeableConcept', 'subjectReference'] },
  }
);
