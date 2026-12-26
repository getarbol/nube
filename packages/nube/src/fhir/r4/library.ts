// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Attachment,
  CodeableConcept,
  ContactDetail,
  DataRequirement,
  Identifier,
  ParameterDefinition,
  Period,
  Reference,
  RelatedArtifact,
  UsageContext,
} from './datatypes';

/** The Library resource is a general-purpose container for knowledge asset definitions. */
export interface Library extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Library';
  /** Canonical identifier for this library, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the library. */
  identifier?: Identifier[];
  /** Business version of the library. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this library (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this library (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Subordinate title of the library. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** The status of this library. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Identifies the type of library such as a Logic Library, Model Definition, Asset Collection, or Module Definition. */
  type: CodeableConcept;
  /** Type of individual the library content is focused on. Refers to: Group. */
  subjectCodeableConcept?: CodeableConcept;
  /** Type of individual the library content is focused on. Refers to: Group. */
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
  /** Natural language description of the library. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for library (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this library is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Describes the clinical usage of the library. */
  usage?: string;
  /** The id and the extensions of usage. */
  _usage?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the library was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the library was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the library is expected to be used. */
  effectivePeriod?: Period;
  /** E.g. Education, Treatment, Assessment, etc. */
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
  /** Parameters defined by the library. */
  parameter?: ParameterDefinition[];
  /** What data is referenced by this library. */
  dataRequirement?: DataRequirement[];
  /** Contents of the library, either embedded or referenced. */
  content?: Attachment[];
}
/** The Library resource is a general-purpose container for knowledge asset definitions. */
export const Library: FhirSchema<Library> = domainResource(
  'Library',
  'The Library resource is a general-purpose container for knowledge asset definitions.',
  () => ({
    url: one(uri, 'Canonical identifier for this library, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the library.'),
    version: one(string, 'Business version of the library.'),
    name: one(string, 'Name for this library (computer friendly).'),
    title: one(string, 'Name for this library (human friendly).'),
    subtitle: one(string, 'Subordinate title of the library.'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this library.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    type: one(
      CodeableConcept,
      'Identifies the type of library such as a Logic Library, Model Definition, Asset Collection, or Module Definition.'
    ),
    subjectCodeableConcept: one(
      CodeableConcept,
      'Type of individual the library content is focused on. Refers to: Group.'
    ),
    subjectReference: one(
      Reference,
      'Type of individual the library content is focused on. Refers to: Group.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the library.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for library (if applicable).'),
    purpose: one(markdown, 'Why this library is defined.'),
    usage: one(string, 'Describes the clinical usage of the library.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the library was approved by publisher.'),
    lastReviewDate: one(date, 'When the library was last reviewed.'),
    effectivePeriod: one(Period, 'When the library is expected to be used.'),
    topic: many(CodeableConcept, 'E.g. Education, Treatment, Assessment, etc.'),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations, etc.'),
    parameter: many(ParameterDefinition, 'Parameters defined by the library.'),
    dataRequirement: many(DataRequirement, 'What data is referenced by this library.'),
    content: many(Attachment, 'Contents of the library, either embedded or referenced.'),
  }),
  {
    required: ['status', 'type'],
    choices: { 'subject[x]': ['subjectCodeableConcept', 'subjectReference'] },
  }
);
