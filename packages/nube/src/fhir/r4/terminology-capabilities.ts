// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, many, markdown, one, oneOf, string, uri, url } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ContactDetail, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Software that is covered by this terminology capability statement. */
export interface TerminologyCapabilitiesSoftware extends BackboneElement {
  /** A name the software is known by. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Version covered by this statement. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
}
/** Software that is covered by this terminology capability statement. */
export const TerminologyCapabilitiesSoftware: FhirSchema<TerminologyCapabilitiesSoftware> = backbone(
  'TerminologyCapabilitiesSoftware',
  'Software that is covered by this terminology capability statement.',
  () => ({
    name: one(string, 'A name the software is known by.'),
    version: one(string, 'Version covered by this statement.'),
  }),
  { required: ['name'] }
);

/** If this describes a specific instance. */
export interface TerminologyCapabilitiesImplementation extends BackboneElement {
  /** Describes this specific instance. */
  description: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Base URL for the implementation. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
}
/** If this describes a specific instance. */
export const TerminologyCapabilitiesImplementation: FhirSchema<TerminologyCapabilitiesImplementation> =
  backbone(
    'TerminologyCapabilitiesImplementation',
    'If this describes a specific instance.',
    () => ({
      description: one(string, 'Describes this specific instance.'),
      url: one(url, 'Base URL for the implementation.'),
    }),
    { required: ['description'] }
  );

/** Filter Properties supported. */
export interface TerminologyCapabilitiesCodeSystemVersionFilter extends BackboneElement {
  /** Code of the property supported. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Operations supported for the property. */
  op: string[];
  /** The id and the extensions of op. */
  _op?: (Element | null)[];
}
/** Filter Properties supported. */
export const TerminologyCapabilitiesCodeSystemVersionFilter: FhirSchema<TerminologyCapabilitiesCodeSystemVersionFilter> =
  backbone(
    'TerminologyCapabilitiesCodeSystemVersionFilter',
    'Filter Properties supported.',
    () => ({
      code: one(code, 'Code of the property supported.'),
      op: many(code, 'Operations supported for the property.'),
    }),
    { required: ['code', 'op'] }
  );

/** Version of Code System supported. */
export interface TerminologyCapabilitiesCodeSystemVersion extends BackboneElement {
  /** Version identifier for this version. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** If this is the default version for this code system. */
  isDefault?: boolean;
  /** The id and the extensions of isDefault. */
  _isDefault?: Element;
  /** If compositional grammar is supported. */
  compositional?: boolean;
  /** The id and the extensions of compositional. */
  _compositional?: Element;
  /** Language Displays supported. */
  language?: string[];
  /** The id and the extensions of language. */
  _language?: (Element | null)[];
  /** Filter Properties supported. */
  filter?: TerminologyCapabilitiesCodeSystemVersionFilter[];
  /** Properties supported for $lookup. */
  property?: string[];
  /** The id and the extensions of property. */
  _property?: (Element | null)[];
}
/** Version of Code System supported. */
export const TerminologyCapabilitiesCodeSystemVersion: FhirSchema<TerminologyCapabilitiesCodeSystemVersion> =
  backbone('TerminologyCapabilitiesCodeSystemVersion', 'Version of Code System supported.', () => ({
    code: one(string, 'Version identifier for this version.'),
    isDefault: one(boolean, 'If this is the default version for this code system.'),
    compositional: one(boolean, 'If compositional grammar is supported.'),
    language: many(code, 'Language Displays supported.'),
    filter: many(TerminologyCapabilitiesCodeSystemVersionFilter, 'Filter Properties supported.'),
    property: many(code, 'Properties supported for $lookup.'),
  }));

/** A code system supported by the server. */
export interface TerminologyCapabilitiesCodeSystem extends BackboneElement {
  /** URI for the Code System. Refers to: CodeSystem. */
  uri?: string;
  /** The id and the extensions of uri. */
  _uri?: Element;
  /** Version of Code System supported. */
  version?: TerminologyCapabilitiesCodeSystemVersion[];
  /** Whether subsumption is supported. */
  subsumption?: boolean;
  /** The id and the extensions of subsumption. */
  _subsumption?: Element;
}
/** A code system supported by the server. */
export const TerminologyCapabilitiesCodeSystem: FhirSchema<TerminologyCapabilitiesCodeSystem> = backbone(
  'TerminologyCapabilitiesCodeSystem',
  'A code system supported by the server.',
  () => ({
    uri: one(canonical, 'URI for the Code System. Refers to: CodeSystem.'),
    version: many(TerminologyCapabilitiesCodeSystemVersion, 'Version of Code System supported.'),
    subsumption: one(boolean, 'Whether subsumption is supported.'),
  })
);

/** Supported expansion parameter. */
export interface TerminologyCapabilitiesExpansionParameter extends BackboneElement {
  /** Expansion Parameter name. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Description of support for parameter. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** Supported expansion parameter. */
export const TerminologyCapabilitiesExpansionParameter: FhirSchema<TerminologyCapabilitiesExpansionParameter> =
  backbone(
    'TerminologyCapabilitiesExpansionParameter',
    'Supported expansion parameter.',
    () => ({
      name: one(code, 'Expansion Parameter name.'),
      documentation: one(string, 'Description of support for parameter.'),
    }),
    { required: ['name'] }
  );

/** Information about the ValueSet/$expand operation. */
export interface TerminologyCapabilitiesExpansion extends BackboneElement {
  /** Whether the server can return nested value sets. */
  hierarchical?: boolean;
  /** The id and the extensions of hierarchical. */
  _hierarchical?: Element;
  /** Whether the server supports paging on expansion. */
  paging?: boolean;
  /** The id and the extensions of paging. */
  _paging?: Element;
  /** Allow request for incomplete expansions? */
  incomplete?: boolean;
  /** The id and the extensions of incomplete. */
  _incomplete?: Element;
  /** Supported expansion parameter. */
  parameter?: TerminologyCapabilitiesExpansionParameter[];
  /** Documentation about text searching works. */
  textFilter?: string;
  /** The id and the extensions of textFilter. */
  _textFilter?: Element;
}
/** Information about the ValueSet/$expand operation. */
export const TerminologyCapabilitiesExpansion: FhirSchema<TerminologyCapabilitiesExpansion> = backbone(
  'TerminologyCapabilitiesExpansion',
  'Information about the ValueSet/$expand operation.',
  () => ({
    hierarchical: one(boolean, 'Whether the server can return nested value sets.'),
    paging: one(boolean, 'Whether the server supports paging on expansion.'),
    incomplete: one(boolean, 'Allow request for incomplete expansions?'),
    parameter: many(TerminologyCapabilitiesExpansionParameter, 'Supported expansion parameter.'),
    textFilter: one(markdown, 'Documentation about text searching works.'),
  })
);

/** Information about the ValueSet/$validate-code operation. */
export interface TerminologyCapabilitiesValidateCode extends BackboneElement {
  /** Whether translations are validated. */
  translations: boolean;
  /** The id and the extensions of translations. */
  _translations?: Element;
}
/** Information about the ValueSet/$validate-code operation. */
export const TerminologyCapabilitiesValidateCode: FhirSchema<TerminologyCapabilitiesValidateCode> = backbone(
  'TerminologyCapabilitiesValidateCode',
  'Information about the ValueSet/$validate-code operation.',
  () => ({
    translations: one(boolean, 'Whether translations are validated.'),
  }),
  { required: ['translations'] }
);

/** Information about the ConceptMap/$translate operation. */
export interface TerminologyCapabilitiesTranslation extends BackboneElement {
  /** Whether the client must identify the map. */
  needsMap: boolean;
  /** The id and the extensions of needsMap. */
  _needsMap?: Element;
}
/** Information about the ConceptMap/$translate operation. */
export const TerminologyCapabilitiesTranslation: FhirSchema<TerminologyCapabilitiesTranslation> = backbone(
  'TerminologyCapabilitiesTranslation',
  'Information about the ConceptMap/$translate operation.',
  () => ({
    needsMap: one(boolean, 'Whether the client must identify the map.'),
  }),
  { required: ['needsMap'] }
);

/** Information about the ConceptMap/$closure operation. */
export interface TerminologyCapabilitiesClosure extends BackboneElement {
  /** If cross-system closure is supported. */
  translation?: boolean;
  /** The id and the extensions of translation. */
  _translation?: Element;
}
/** Information about the ConceptMap/$closure operation. */
export const TerminologyCapabilitiesClosure: FhirSchema<TerminologyCapabilitiesClosure> = backbone(
  'TerminologyCapabilitiesClosure',
  'Information about the ConceptMap/$closure operation.',
  () => ({
    translation: one(boolean, 'If cross-system closure is supported.'),
  })
);

/** A TerminologyCapabilities resource documents a set of capabilities (behaviors) of a FHIR Terminology Server that may be used as a statement of actual server functionality or a statement of required or desired server implementation. */
export interface TerminologyCapabilities extends DomainResource {
  /** Which resource it is. */
  resourceType: 'TerminologyCapabilities';
  /** Canonical identifier for this terminology capabilities, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Business version of the terminology capabilities. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this terminology capabilities (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this terminology capabilities (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this terminology capabilities. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Date last changed. */
  date: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Natural language description of the terminology capabilities. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for terminology capabilities (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this terminology capabilities is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** The way that this statement is intended to be used, to describe an actual running instance of software, a particular product (kind, not instance of software) or a class of implementation (e.g. a desired purchase). */
  kind: 'instance' | 'capability' | 'requirements';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Software that is covered by this terminology capability statement. */
  software?: TerminologyCapabilitiesSoftware;
  /** If this describes a specific instance. */
  implementation?: TerminologyCapabilitiesImplementation;
  /** Whether lockedDate is supported. */
  lockedDate?: boolean;
  /** The id and the extensions of lockedDate. */
  _lockedDate?: Element;
  /** A code system supported by the server. */
  codeSystem?: TerminologyCapabilitiesCodeSystem[];
  /** Information about the ValueSet/$expand operation. */
  expansion?: TerminologyCapabilitiesExpansion;
  /** The degree to which the server supports the code search parameter on ValueSet, if it is supported. */
  codeSearch?: 'explicit' | 'all';
  /** The id and the extensions of codeSearch. */
  _codeSearch?: Element;
  /** Information about the ValueSet/$validate-code operation. */
  validateCode?: TerminologyCapabilitiesValidateCode;
  /** Information about the ConceptMap/$translate operation. */
  translation?: TerminologyCapabilitiesTranslation;
  /** Information about the ConceptMap/$closure operation. */
  closure?: TerminologyCapabilitiesClosure;
}
/** A TerminologyCapabilities resource documents a set of capabilities (behaviors) of a FHIR Terminology Server that may be used as a statement of actual server functionality or a statement of required or desired server implementation. */
export const TerminologyCapabilities: FhirSchema<TerminologyCapabilities> = domainResource(
  'TerminologyCapabilities',
  'A TerminologyCapabilities resource documents a set of capabilities (behaviors) of a FHIR Terminology Server that may be used as a statement of actual server functionality or a statement of required or desired server implementation.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this terminology capabilities, represented as a URI (globally unique).'
    ),
    version: one(string, 'Business version of the terminology capabilities.'),
    name: one(string, 'Name for this terminology capabilities (computer friendly).'),
    title: one(string, 'Name for this terminology capabilities (human friendly).'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The status of this terminology capabilities.'
    ),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the terminology capabilities.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(
      CodeableConcept,
      'Intended jurisdiction for terminology capabilities (if applicable).'
    ),
    purpose: one(markdown, 'Why this terminology capabilities is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    kind: one(
      oneOf('instance', 'capability', 'requirements'),
      'The way that this statement is intended to be used, to describe an actual running instance of software, a particular product (kind, not instance of software) or a class of implementation (e.g. a desired purchase).'
    ),
    software: one(
      TerminologyCapabilitiesSoftware,
      'Software that is covered by this terminology capability statement.'
    ),
    implementation: one(TerminologyCapabilitiesImplementation, 'If this describes a specific instance.'),
    lockedDate: one(boolean, 'Whether lockedDate is supported.'),
    codeSystem: many(TerminologyCapabilitiesCodeSystem, 'A code system supported by the server.'),
    expansion: one(TerminologyCapabilitiesExpansion, 'Information about the ValueSet/$expand operation.'),
    codeSearch: one(
      oneOf('explicit', 'all'),
      'The degree to which the server supports the code search parameter on ValueSet, if it is supported.'
    ),
    validateCode: one(
      TerminologyCapabilitiesValidateCode,
      'Information about the ValueSet/$validate-code operation.'
    ),
    translation: one(
      TerminologyCapabilitiesTranslation,
      'Information about the ConceptMap/$translate operation.'
    ),
    closure: one(TerminologyCapabilitiesClosure, 'Information about the ConceptMap/$closure operation.'),
  }),
  { required: ['status', 'date', 'kind'] }
);
