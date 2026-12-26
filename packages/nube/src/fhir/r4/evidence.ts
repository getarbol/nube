// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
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

/** The Evidence resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about. */
export interface Evidence extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Evidence';
  /** Canonical identifier for this evidence, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the evidence. */
  identifier?: Identifier[];
  /** Business version of the evidence. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this evidence (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this evidence (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Title for use in informal contexts. */
  shortTitle?: string;
  /** The id and the extensions of shortTitle. */
  _shortTitle?: Element;
  /** Subordinate title of the Evidence. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** The status of this evidence. */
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
  /** Natural language description of the evidence. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Used for footnotes or explanatory notes. */
  note?: Annotation[];
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for evidence (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the evidence was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the evidence was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the evidence is expected to be used. */
  effectivePeriod?: Period;
  /** The category of the Evidence, such as Education, Treatment, Assessment, etc. */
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
  /** What population? Refers to: EvidenceVariable. */
  exposureBackground: Reference;
  /** What exposure? Refers to: EvidenceVariable. */
  exposureVariant?: Reference[];
  /** What outcome? Refers to: EvidenceVariable. */
  outcome?: Reference[];
}
/** The Evidence resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about. */
export const Evidence: FhirSchema<Evidence> = domainResource(
  'Evidence',
  'The Evidence resource describes the conditional state (population and any exposures being compared within the population) and outcome (if specified) that the knowledge (evidence, assertion, recommendation) is about.',
  () => ({
    url: one(uri, 'Canonical identifier for this evidence, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the evidence.'),
    version: one(string, 'Business version of the evidence.'),
    name: one(string, 'Name for this evidence (computer friendly).'),
    title: one(string, 'Name for this evidence (human friendly).'),
    shortTitle: one(string, 'Title for use in informal contexts.'),
    subtitle: one(string, 'Subordinate title of the Evidence.'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this evidence.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the evidence.'),
    note: many(Annotation, 'Used for footnotes or explanatory notes.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for evidence (if applicable).'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the evidence was approved by publisher.'),
    lastReviewDate: one(date, 'When the evidence was last reviewed.'),
    effectivePeriod: one(Period, 'When the evidence is expected to be used.'),
    topic: many(
      CodeableConcept,
      'The category of the Evidence, such as Education, Treatment, Assessment, etc.'
    ),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations, etc.'),
    exposureBackground: one(Reference, 'What population? Refers to: EvidenceVariable.'),
    exposureVariant: many(Reference, 'What exposure? Refers to: EvidenceVariable.'),
    outcome: many(Reference, 'What outcome? Refers to: EvidenceVariable.'),
  }),
  { required: ['status', 'exposureBackground'] }
);
