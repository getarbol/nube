// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, id, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  Coding,
  ContactDetail,
  ElementDefinition,
  Identifier,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** External specification that the content is mapped to. */
export interface StructureDefinitionMapping extends BackboneElement {
  /** Internal id when this mapping is used. */
  identity: string;
  /** The id and the extensions of identity. */
  _identity?: Element;
  /** Identifies what this mapping refers to. */
  uri?: string;
  /** The id and the extensions of uri. */
  _uri?: Element;
  /** Names what this mapping refers to. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Versions, Issues, Scope limitations etc. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
}
/** External specification that the content is mapped to. */
export const StructureDefinitionMapping: FhirSchema<StructureDefinitionMapping> = backbone(
  'StructureDefinitionMapping',
  'External specification that the content is mapped to.',
  () => ({
    identity: one(id, 'Internal id when this mapping is used.'),
    uri: one(uri, 'Identifies what this mapping refers to.'),
    name: one(string, 'Names what this mapping refers to.'),
    comment: one(string, 'Versions, Issues, Scope limitations etc.'),
  }),
  { required: ['identity'] }
);

/** If an extension, where it can be used in instances. */
export interface StructureDefinitionContext extends BackboneElement {
  /** Defines how to interpret the expression that defines what the context of the extension is. */
  type: 'fhirpath' | 'element' | 'extension';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Where the extension can be used in instances. */
  expression: string;
  /** The id and the extensions of expression. */
  _expression?: Element;
}
/** If an extension, where it can be used in instances. */
export const StructureDefinitionContext: FhirSchema<StructureDefinitionContext> = backbone(
  'StructureDefinitionContext',
  'If an extension, where it can be used in instances.',
  () => ({
    type: one(
      oneOf('fhirpath', 'element', 'extension'),
      'Defines how to interpret the expression that defines what the context of the extension is.'
    ),
    expression: one(string, 'Where the extension can be used in instances.'),
  }),
  { required: ['type', 'expression'] }
);

/** Snapshot view of the structure. */
export interface StructureDefinitionSnapshot extends BackboneElement {
  /** Definition of elements in the resource (if no StructureDefinition). */
  element: ElementDefinition[];
}
/** Snapshot view of the structure. */
export const StructureDefinitionSnapshot: FhirSchema<StructureDefinitionSnapshot> = backbone(
  'StructureDefinitionSnapshot',
  'Snapshot view of the structure.',
  () => ({
    element: many(ElementDefinition, 'Definition of elements in the resource (if no StructureDefinition).'),
  }),
  { required: ['element'] }
);

/** Differential view of the structure. */
export interface StructureDefinitionDifferential extends BackboneElement {
  /** Definition of elements in the resource (if no StructureDefinition). */
  element: ElementDefinition[];
}
/** Differential view of the structure. */
export const StructureDefinitionDifferential: FhirSchema<StructureDefinitionDifferential> = backbone(
  'StructureDefinitionDifferential',
  'Differential view of the structure.',
  () => ({
    element: many(ElementDefinition, 'Definition of elements in the resource (if no StructureDefinition).'),
  }),
  { required: ['element'] }
);

/** A definition of a FHIR structure. */
export interface StructureDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'StructureDefinition';
  /** Canonical identifier for this structure definition, represented as a URI (globally unique). */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the structure definition. */
  identifier?: Identifier[];
  /** Business version of the structure definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this structure definition (computer friendly). */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this structure definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this structure definition. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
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
  /** Natural language description of the structure definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for structure definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this structure definition is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** Assist with indexing and finding. */
  keyword?: Coding[];
  /** FHIR Version this StructureDefinition targets. */
  fhirVersion?:
    | '0.01'
    | '0.05'
    | '0.06'
    | '0.11'
    | '0.0.80'
    | '0.0.81'
    | '0.0.82'
    | '0.4.0'
    | '0.5.0'
    | '1.0.0'
    | '1.0.1'
    | '1.0.2'
    | '1.1.0'
    | '1.4.0'
    | '1.6.0'
    | '1.8.0'
    | '3.0.0'
    | '3.0.1'
    | '3.3.0'
    | '3.5.0'
    | '4.0.0'
    | '4.0.1';
  /** The id and the extensions of fhirVersion. */
  _fhirVersion?: Element;
  /** External specification that the content is mapped to. */
  mapping?: StructureDefinitionMapping[];
  /** Defines the kind of structure that this definition is describing. */
  kind: 'primitive-type' | 'complex-type' | 'resource' | 'logical';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Whether the structure is abstract. */
  abstract: boolean;
  /** The id and the extensions of abstract. */
  _abstract?: Element;
  /** If an extension, where it can be used in instances. */
  context?: StructureDefinitionContext[];
  /** FHIRPath invariants - when the extension can be used. */
  contextInvariant?: string[];
  /** The id and the extensions of contextInvariant. */
  _contextInvariant?: (Element | null)[];
  /** Type defined or constrained by this structure. */
  type: string;
  /** The id and the extensions of type. */
  _type?: Element;
  /** Definition that this type is constrained/specialized from. Refers to: StructureDefinition. */
  baseDefinition?: string;
  /** The id and the extensions of baseDefinition. */
  _baseDefinition?: Element;
  /** How the type relates to the baseDefinition. */
  derivation?: 'specialization' | 'constraint';
  /** The id and the extensions of derivation. */
  _derivation?: Element;
  /** Snapshot view of the structure. */
  snapshot?: StructureDefinitionSnapshot;
  /** Differential view of the structure. */
  differential?: StructureDefinitionDifferential;
}
/** A definition of a FHIR structure. */
export const StructureDefinition: FhirSchema<StructureDefinition> = domainResource(
  'StructureDefinition',
  'A definition of a FHIR structure.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this structure definition, represented as a URI (globally unique).'
    ),
    identifier: many(Identifier, 'Additional identifier for the structure definition.'),
    version: one(string, 'Business version of the structure definition.'),
    name: one(string, 'Name for this structure definition (computer friendly).'),
    title: one(string, 'Name for this structure definition (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this structure definition.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the structure definition.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for structure definition (if applicable).'),
    purpose: one(markdown, 'Why this structure definition is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    keyword: many(Coding, 'Assist with indexing and finding.'),
    fhirVersion: one(
      oneOf(
        '0.01',
        '0.05',
        '0.06',
        '0.11',
        '0.0.80',
        '0.0.81',
        '0.0.82',
        '0.4.0',
        '0.5.0',
        '1.0.0',
        '1.0.1',
        '1.0.2',
        '1.1.0',
        '1.4.0',
        '1.6.0',
        '1.8.0',
        '3.0.0',
        '3.0.1',
        '3.3.0',
        '3.5.0',
        '4.0.0',
        '4.0.1'
      ),
      'FHIR Version this StructureDefinition targets.'
    ),
    mapping: many(StructureDefinitionMapping, 'External specification that the content is mapped to.'),
    kind: one(
      oneOf('primitive-type', 'complex-type', 'resource', 'logical'),
      'Defines the kind of structure that this definition is describing.'
    ),
    abstract: one(boolean, 'Whether the structure is abstract.'),
    context: many(StructureDefinitionContext, 'If an extension, where it can be used in instances.'),
    contextInvariant: many(string, 'FHIRPath invariants - when the extension can be used.'),
    type: one(uri, 'Type defined or constrained by this structure.'),
    baseDefinition: one(
      canonical,
      'Definition that this type is constrained/specialized from. Refers to: StructureDefinition.'
    ),
    derivation: one(oneOf('specialization', 'constraint'), 'How the type relates to the baseDefinition.'),
    snapshot: one(StructureDefinitionSnapshot, 'Snapshot view of the structure.'),
    differential: one(StructureDefinitionDifferential, 'Differential view of the structure.'),
  }),
  { required: ['url', 'name', 'status', 'kind', 'abstract', 'type'] }
);
