// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  ContactDetail,
  DataRequirement,
  Expression,
  Identifier,
  Period,
  Quantity,
  Reference,
  RelatedArtifact,
  Timing,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** What defines the members of the research element. */
export interface ResearchElementDefinitionCharacteristic extends BackboneElement {
  /** What code or expression defines members? Refers to: ValueSet. */
  definitionCodeableConcept?: CodeableConcept;
  /** What code or expression defines members? Refers to: ValueSet. */
  definitionCanonical?: string;
  /** The id and the extensions of definitionCanonical. */
  _definitionCanonical?: Element;
  /** What code or expression defines members? Refers to: ValueSet. */
  definitionExpression?: Expression;
  /** What code or expression defines members? Refers to: ValueSet. */
  definitionDataRequirement?: DataRequirement;
  /** What code/value pairs define members? */
  usageContext?: UsageContext[];
  /** Whether the characteristic includes or excludes members. */
  exclude?: boolean;
  /** The id and the extensions of exclude. */
  _exclude?: Element;
  /** What unit is the outcome described in? */
  unitOfMeasure?: CodeableConcept;
  /** What time period does the study cover. */
  studyEffectiveDescription?: string;
  /** The id and the extensions of studyEffectiveDescription. */
  _studyEffectiveDescription?: Element;
  /** What time period does the study cover. */
  studyEffectiveDateTime?: string;
  /** The id and the extensions of studyEffectiveDateTime. */
  _studyEffectiveDateTime?: Element;
  /** What time period does the study cover. */
  studyEffectivePeriod?: Period;
  /** What time period does the study cover. */
  studyEffectiveDuration?: Quantity;
  /** What time period does the study cover. */
  studyEffectiveTiming?: Timing;
  /** Observation time from study start. */
  studyEffectiveTimeFromStart?: Quantity;
  /** Indicates how elements are aggregated within the study effective period. */
  studyEffectiveGroupMeasure?:
    | 'mean'
    | 'median'
    | 'mean-of-mean'
    | 'mean-of-median'
    | 'median-of-mean'
    | 'median-of-median';
  /** The id and the extensions of studyEffectiveGroupMeasure. */
  _studyEffectiveGroupMeasure?: Element;
  /** What time period do participants cover. */
  participantEffectiveDescription?: string;
  /** The id and the extensions of participantEffectiveDescription. */
  _participantEffectiveDescription?: Element;
  /** What time period do participants cover. */
  participantEffectiveDateTime?: string;
  /** The id and the extensions of participantEffectiveDateTime. */
  _participantEffectiveDateTime?: Element;
  /** What time period do participants cover. */
  participantEffectivePeriod?: Period;
  /** What time period do participants cover. */
  participantEffectiveDuration?: Quantity;
  /** What time period do participants cover. */
  participantEffectiveTiming?: Timing;
  /** Observation time from study start. */
  participantEffectiveTimeFromStart?: Quantity;
  /** Indicates how elements are aggregated within the study effective period. */
  participantEffectiveGroupMeasure?:
    | 'mean'
    | 'median'
    | 'mean-of-mean'
    | 'mean-of-median'
    | 'median-of-mean'
    | 'median-of-median';
  /** The id and the extensions of participantEffectiveGroupMeasure. */
  _participantEffectiveGroupMeasure?: Element;
}
/** What defines the members of the research element. */
export const ResearchElementDefinitionCharacteristic: FhirSchema<ResearchElementDefinitionCharacteristic> =
  backbone(
    'ResearchElementDefinitionCharacteristic',
    'What defines the members of the research element.',
    () => ({
      definitionCodeableConcept: one(
        CodeableConcept,
        'What code or expression defines members? Refers to: ValueSet.'
      ),
      definitionCanonical: one(canonical, 'What code or expression defines members? Refers to: ValueSet.'),
      definitionExpression: one(Expression, 'What code or expression defines members? Refers to: ValueSet.'),
      definitionDataRequirement: one(
        DataRequirement,
        'What code or expression defines members? Refers to: ValueSet.'
      ),
      usageContext: many(UsageContext, 'What code/value pairs define members?'),
      exclude: one(boolean, 'Whether the characteristic includes or excludes members.'),
      unitOfMeasure: one(CodeableConcept, 'What unit is the outcome described in?'),
      studyEffectiveDescription: one(string, 'What time period does the study cover.'),
      studyEffectiveDateTime: one(dateTime, 'What time period does the study cover.'),
      studyEffectivePeriod: one(Period, 'What time period does the study cover.'),
      studyEffectiveDuration: one(Quantity, 'What time period does the study cover.'),
      studyEffectiveTiming: one(Timing, 'What time period does the study cover.'),
      studyEffectiveTimeFromStart: one(Quantity, 'Observation time from study start.'),
      studyEffectiveGroupMeasure: one(
        oneOf('mean', 'median', 'mean-of-mean', 'mean-of-median', 'median-of-mean', 'median-of-median'),
        'Indicates how elements are aggregated within the study effective period.'
      ),
      participantEffectiveDescription: one(string, 'What time period do participants cover.'),
      participantEffectiveDateTime: one(dateTime, 'What time period do participants cover.'),
      participantEffectivePeriod: one(Period, 'What time period do participants cover.'),
      participantEffectiveDuration: one(Quantity, 'What time period do participants cover.'),
      participantEffectiveTiming: one(Timing, 'What time period do participants cover.'),
      participantEffectiveTimeFromStart: one(Quantity, 'Observation time from study start.'),
      participantEffectiveGroupMeasure: one(
        oneOf('mean', 'median', 'mean-of-mean', 'mean-of-median', 'median-of-mean', 'median-of-median'),
        'Indicates how elements are aggregated within the study effective period.'
      ),
    }),
    {
      choices: {
        'studyEffective[x]': [
          'studyEffectiveDateTime',
          'studyEffectivePeriod',
          'studyEffectiveDuration',
          'studyEffectiveTiming',
        ],
        'participantEffective[x]': [
          'participantEffectiveDateTime',
          'participantEffectivePeriod',
          'participantEffectiveDuration',
          'participantEffectiveTiming',
        ],
      },
      requiredChoices: {
        'definition[x]': [
          'definitionCodeableConcept',
          'definitionCanonical',
          'definitionExpression',
          'definitionDataRequirement',
        ],
      },
    }
  );

/** The ResearchElementDefinition resource describes a "PICO" element that knowledge (evidence, assertion, recommendation) is about. */
export interface ResearchElementDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ResearchElementDefinition';
  /** Canonical identifier for this research element definition, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the research element definition. */
  identifier?: Identifier[];
  /** Business version of the research element definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this research element definition (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this research element definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Title for use in informal contexts. */
  shortTitle?: string;
  /** The id and the extensions of shortTitle. */
  _shortTitle?: Element;
  /** Subordinate title of the ResearchElementDefinition. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** The status of this research element definition. */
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
  /** Natural language description of the research element definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Used for footnotes or explanatory notes. */
  comment?: string[];
  /** The id and the extensions of comment. */
  _comment?: (Element | null)[];
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for research element definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this research element definition is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Describes the clinical usage of the ResearchElementDefinition. */
  usage?: string;
  /** The id and the extensions of usage. */
  _usage?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the research element definition was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the research element definition was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the research element definition is expected to be used. */
  effectivePeriod?: Period;
  /** The category of the ResearchElementDefinition, such as Education, Treatment, Assessment, etc. */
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
  /** Logic used by the ResearchElementDefinition. Refers to: Library. */
  library?: string[];
  /** The id and the extensions of library. */
  _library?: (Element | null)[];
  /** The type of research element, a population, an exposure, or an outcome. */
  type: 'population' | 'exposure' | 'outcome';
  /** The id and the extensions of type. */
  _type?: Element;
  /** The type of the outcome (e.g. Dichotomous, Continuous, or Descriptive). */
  variableType?: 'dichotomous' | 'continuous' | 'descriptive';
  /** The id and the extensions of variableType. */
  _variableType?: Element;
  /** What defines the members of the research element. */
  characteristic: ResearchElementDefinitionCharacteristic[];
}
/** The ResearchElementDefinition resource describes a "PICO" element that knowledge (evidence, assertion, recommendation) is about. */
export const ResearchElementDefinition: FhirSchema<ResearchElementDefinition> = domainResource(
  'ResearchElementDefinition',
  'The ResearchElementDefinition resource describes a "PICO" element that knowledge (evidence, assertion, recommendation) is about.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this research element definition, represented as a URI (globally unique).'
    ),
    identifier: many(Identifier, 'Additional identifier for the research element definition.'),
    version: one(string, 'Business version of the research element definition.'),
    name: one(string, 'Name for this research element definition (computer friendly).'),
    title: one(string, 'Name for this research element definition (human friendly).'),
    shortTitle: one(string, 'Title for use in informal contexts.'),
    subtitle: one(string, 'Subordinate title of the ResearchElementDefinition.'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The status of this research element definition.'
    ),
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
    description: one(markdown, 'Natural language description of the research element definition.'),
    comment: many(string, 'Used for footnotes or explanatory notes.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(
      CodeableConcept,
      'Intended jurisdiction for research element definition (if applicable).'
    ),
    purpose: one(markdown, 'Why this research element definition is defined.'),
    usage: one(string, 'Describes the clinical usage of the ResearchElementDefinition.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the research element definition was approved by publisher.'),
    lastReviewDate: one(date, 'When the research element definition was last reviewed.'),
    effectivePeriod: one(Period, 'When the research element definition is expected to be used.'),
    topic: many(
      CodeableConcept,
      'The category of the ResearchElementDefinition, such as Education, Treatment, Assessment, etc.'
    ),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations, etc.'),
    library: many(canonical, 'Logic used by the ResearchElementDefinition. Refers to: Library.'),
    type: one(
      oneOf('population', 'exposure', 'outcome'),
      'The type of research element, a population, an exposure, or an outcome.'
    ),
    variableType: one(
      oneOf('dichotomous', 'continuous', 'descriptive'),
      'The type of the outcome (e.g. Dichotomous, Continuous, or Descriptive).'
    ),
    characteristic: many(
      ResearchElementDefinitionCharacteristic,
      'What defines the members of the research element.'
    ),
  }),
  {
    required: ['status', 'type', 'characteristic'],
    choices: { 'subject[x]': ['subjectCodeableConcept', 'subjectReference'] },
  }
);
