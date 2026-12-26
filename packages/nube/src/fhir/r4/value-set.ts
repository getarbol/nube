// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  code,
  collection,
  date,
  dateTime,
  decimal,
  integer,
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Additional representations for this concept. */
export interface ValueSetComposeIncludeConceptDesignation extends BackboneElement {
  /** Human language of the designation. */
  language?: string;
  /** The id and the extensions of language. */
  _language?: Element;
  /** Types of uses of designations. */
  use?: Coding;
  /** The text value for this designation. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Additional representations for this concept. */
export const ValueSetComposeIncludeConceptDesignation: FhirSchema<ValueSetComposeIncludeConceptDesignation> =
  backbone(
    'ValueSetComposeIncludeConceptDesignation',
    'Additional representations for this concept.',
    () => ({
      language: one(code, 'Human language of the designation.'),
      use: one(Coding, 'Types of uses of designations.'),
      value: one(string, 'The text value for this designation.'),
    }),
    { required: ['value'] }
  );

/** A concept defined in the system. */
export interface ValueSetComposeIncludeConcept extends BackboneElement {
  /** Code or expression from system. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Text to display for this code for this value set in this valueset. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** Additional representations for this concept. */
  designation?: ValueSetComposeIncludeConceptDesignation[];
}
/** A concept defined in the system. */
export const ValueSetComposeIncludeConcept: FhirSchema<ValueSetComposeIncludeConcept> = backbone(
  'ValueSetComposeIncludeConcept',
  'A concept defined in the system.',
  () => ({
    code: one(code, 'Code or expression from system.'),
    display: one(string, 'Text to display for this code for this value set in this valueset.'),
    designation: many(
      ValueSetComposeIncludeConceptDesignation,
      'Additional representations for this concept.'
    ),
  }),
  { required: ['code'] }
);

/** Select codes/concepts by their properties (including relationships). */
export interface ValueSetComposeIncludeFilter extends BackboneElement {
  /** A property/filter defined by the code system. */
  property: string;
  /** The id and the extensions of property. */
  _property?: Element;
  /** The kind of operation to perform as a part of the filter criteria. */
  op: '=' | 'is-a' | 'descendent-of' | 'is-not-a' | 'regex' | 'in' | 'not-in' | 'generalizes' | 'exists';
  /** The id and the extensions of op. */
  _op?: Element;
  /** Code from the system, or regex criteria, or boolean value for exists. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Select codes/concepts by their properties (including relationships). */
export const ValueSetComposeIncludeFilter: FhirSchema<ValueSetComposeIncludeFilter> = backbone(
  'ValueSetComposeIncludeFilter',
  'Select codes/concepts by their properties (including relationships).',
  () => ({
    property: one(code, 'A property/filter defined by the code system.'),
    op: one(
      oneOf('=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'exists'),
      'The kind of operation to perform as a part of the filter criteria.'
    ),
    value: one(string, 'Code from the system, or regex criteria, or boolean value for exists.'),
  }),
  { required: ['property', 'op', 'value'] }
);

/** Include one or more codes from a code system or other value set(s). */
export interface ValueSetComposeInclude extends BackboneElement {
  /** The system the codes come from. */
  system?: string;
  /** The id and the extensions of system. */
  _system?: Element;
  /** Specific version of the code system referred to. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** A concept defined in the system. */
  concept?: ValueSetComposeIncludeConcept[];
  /** Select codes/concepts by their properties (including relationships). */
  filter?: ValueSetComposeIncludeFilter[];
  /** Select the contents included in this value set. Refers to: ValueSet. */
  valueSet?: string[];
  /** The id and the extensions of valueSet. */
  _valueSet?: (Element | null)[];
}
/** Include one or more codes from a code system or other value set(s). */
export const ValueSetComposeInclude: FhirSchema<ValueSetComposeInclude> = backbone(
  'ValueSetComposeInclude',
  'Include one or more codes from a code system or other value set(s).',
  () => ({
    system: one(uri, 'The system the codes come from.'),
    version: one(string, 'Specific version of the code system referred to.'),
    concept: many(ValueSetComposeIncludeConcept, 'A concept defined in the system.'),
    filter: many(
      ValueSetComposeIncludeFilter,
      'Select codes/concepts by their properties (including relationships).'
    ),
    valueSet: many(canonical, 'Select the contents included in this value set. Refers to: ValueSet.'),
  })
);

/** Content logical definition of the value set (CLD). */
export interface ValueSetCompose extends BackboneElement {
  /** Fixed date for references with no specified version (transitive). */
  lockedDate?: string;
  /** The id and the extensions of lockedDate. */
  _lockedDate?: Element;
  /** Whether inactive codes are in the value set. */
  inactive?: boolean;
  /** The id and the extensions of inactive. */
  _inactive?: Element;
  /** Include one or more codes from a code system or other value set(s). */
  include: ValueSetComposeInclude[];
  /** Explicitly exclude codes from a code system or other value sets. */
  exclude?: ValueSetComposeInclude[];
}
/** Content logical definition of the value set (CLD). */
export const ValueSetCompose: FhirSchema<ValueSetCompose> = backbone(
  'ValueSetCompose',
  'Content logical definition of the value set (CLD).',
  () => ({
    lockedDate: one(date, 'Fixed date for references with no specified version (transitive).'),
    inactive: one(boolean, 'Whether inactive codes are in the value set.'),
    include: many(
      ValueSetComposeInclude,
      'Include one or more codes from a code system or other value set(s).'
    ),
    exclude: many(ValueSetComposeInclude, 'Explicitly exclude codes from a code system or other value sets.'),
  }),
  { required: ['include'] }
);

/** Parameter that controlled the expansion process. */
export interface ValueSetExpansionParameter extends BackboneElement {
  /** Name as assigned by the client or server. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Value of the named parameter. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Value of the named parameter. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Value of the named parameter. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Value of the named parameter. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Value of the named parameter. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Value of the named parameter. */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** Value of the named parameter. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
}
/** Parameter that controlled the expansion process. */
export const ValueSetExpansionParameter: FhirSchema<ValueSetExpansionParameter> = backbone(
  'ValueSetExpansionParameter',
  'Parameter that controlled the expansion process.',
  () => ({
    name: one(string, 'Name as assigned by the client or server.'),
    valueString: one(string, 'Value of the named parameter.'),
    valueBoolean: one(boolean, 'Value of the named parameter.'),
    valueInteger: one(integer, 'Value of the named parameter.'),
    valueDecimal: one(decimal, 'Value of the named parameter.'),
    valueUri: one(uri, 'Value of the named parameter.'),
    valueCode: one(code, 'Value of the named parameter.'),
    valueDateTime: one(dateTime, 'Value of the named parameter.'),
  }),
  {
    required: ['name'],
    choices: {
      'value[x]': [
        'valueString',
        'valueBoolean',
        'valueInteger',
        'valueDecimal',
        'valueUri',
        'valueCode',
        'valueDateTime',
      ],
    },
  }
);

/** Codes in the value set. */
export interface ValueSetExpansionContains extends BackboneElement {
  /** System value for the code. */
  system?: string;
  /** The id and the extensions of system. */
  _system?: Element;
  /** If user cannot select this entry. */
  abstract?: boolean;
  /** The id and the extensions of abstract. */
  _abstract?: Element;
  /** If concept is inactive in the code system. */
  inactive?: boolean;
  /** The id and the extensions of inactive. */
  _inactive?: Element;
  /** Version in which this code/display is defined. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Code - if blank, this is not a selectable code. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** User display for the concept. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** Additional representations for this item. */
  designation?: ValueSetComposeIncludeConceptDesignation[];
  /** Codes contained under this entry. */
  contains?: ValueSetExpansionContains[];
}
/** Codes in the value set. */
export const ValueSetExpansionContains: FhirSchema<ValueSetExpansionContains> = backbone(
  'ValueSetExpansionContains',
  'Codes in the value set.',
  () => ({
    system: one(uri, 'System value for the code.'),
    abstract: one(boolean, 'If user cannot select this entry.'),
    inactive: one(boolean, 'If concept is inactive in the code system.'),
    version: one(string, 'Version in which this code/display is defined.'),
    code: one(code, 'Code - if blank, this is not a selectable code.'),
    display: one(string, 'User display for the concept.'),
    designation: many(ValueSetComposeIncludeConceptDesignation, 'Additional representations for this item.'),
    contains: many(itself('ValueSetExpansionContains'), 'Codes contained under this entry.'),
  })
);

/** Used when the value set is "expanded". */
export interface ValueSetExpansion extends BackboneElement {
  /** Identifies the value set expansion (business identifier). */
  identifier?: string;
  /** The id and the extensions of identifier. */
  _identifier?: Element;
  /** Time ValueSet expansion happened. */
  timestamp: string;
  /** The id and the extensions of timestamp. */
  _timestamp?: Element;
  /** Total number of codes in the expansion. */
  total?: number;
  /** The id and the extensions of total. */
  _total?: Element;
  /** Offset at which this resource starts. */
  offset?: number;
  /** The id and the extensions of offset. */
  _offset?: Element;
  /** Parameter that controlled the expansion process. */
  parameter?: ValueSetExpansionParameter[];
  /** Codes in the value set. */
  contains?: ValueSetExpansionContains[];
}
/** Used when the value set is "expanded". */
export const ValueSetExpansion: FhirSchema<ValueSetExpansion> = backbone(
  'ValueSetExpansion',
  'Used when the value set is "expanded".',
  () => ({
    identifier: one(uri, 'Identifies the value set expansion (business identifier).'),
    timestamp: one(dateTime, 'Time ValueSet expansion happened.'),
    total: one(integer, 'Total number of codes in the expansion.'),
    offset: one(integer, 'Offset at which this resource starts.'),
    parameter: many(ValueSetExpansionParameter, 'Parameter that controlled the expansion process.'),
    contains: collection(ValueSetExpansionContains, 'Codes in the value set.'),
  }),
  { required: ['timestamp'] }
);

/** A ValueSet resource instance specifies a set of codes drawn from one or more code systems, intended for use in a particular context. */
export interface ValueSet extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ValueSet';
  /** Canonical identifier for this value set, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the value set (business identifier). */
  identifier?: Identifier[];
  /** Business version of the value set. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this value set (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this value set (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this value set. */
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
  /** Natural language description of the value set. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for value set (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Indicates whether or not any change to the content logical definition may occur. */
  immutable?: boolean;
  /** The id and the extensions of immutable. */
  _immutable?: Element;
  /** Why this value set is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** Content logical definition of the value set (CLD). */
  compose?: ValueSetCompose;
  /** Used when the value set is "expanded". */
  expansion?: ValueSetExpansion;
}
/** A ValueSet resource instance specifies a set of codes drawn from one or more code systems, intended for use in a particular context. */
export const ValueSet: FhirSchema<ValueSet> = domainResource(
  'ValueSet',
  'A ValueSet resource instance specifies a set of codes drawn from one or more code systems, intended for use in a particular context.',
  () => ({
    url: one(uri, 'Canonical identifier for this value set, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the value set (business identifier).'),
    version: one(string, 'Business version of the value set.'),
    name: one(string, 'Name for this value set (computer friendly).'),
    title: one(string, 'Name for this value set (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this value set.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the value set.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for value set (if applicable).'),
    immutable: one(
      boolean,
      'Indicates whether or not any change to the content logical definition may occur.'
    ),
    purpose: one(markdown, 'Why this value set is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    compose: one(ValueSetCompose, 'Content logical definition of the value set (CLD).'),
    expansion: one(ValueSetExpansion, 'Used when the value set is "expanded".'),
  }),
  { required: ['status'] }
);
