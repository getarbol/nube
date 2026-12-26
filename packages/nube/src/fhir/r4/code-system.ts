// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  code,
  collection,
  dateTime,
  decimal,
  integer,
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  unsignedInt,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Filter that can be used in a value set. */
export interface CodeSystemFilter extends BackboneElement {
  /** Code that identifies the filter. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** How or why the filter is used. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** A list of operators that can be used with the filter. */
  operator: (
    | '='
    | 'is-a'
    | 'descendent-of'
    | 'is-not-a'
    | 'regex'
    | 'in'
    | 'not-in'
    | 'generalizes'
    | 'exists'
  )[];
  /** The id and the extensions of operator. */
  _operator?: (Element | null)[];
  /** What to use for the value. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Filter that can be used in a value set. */
export const CodeSystemFilter: FhirSchema<CodeSystemFilter> = backbone(
  'CodeSystemFilter',
  'Filter that can be used in a value set.',
  () => ({
    code: one(code, 'Code that identifies the filter.'),
    description: one(string, 'How or why the filter is used.'),
    operator: many(
      oneOf('=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'exists'),
      'A list of operators that can be used with the filter.'
    ),
    value: one(string, 'What to use for the value.'),
  }),
  { required: ['code', 'operator', 'value'] }
);

/** Additional information supplied about each concept. */
export interface CodeSystemProperty extends BackboneElement {
  /** Identifies the property on the concepts, and when referred to in operations. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Formal identifier for the property. */
  uri?: string;
  /** The id and the extensions of uri. */
  _uri?: Element;
  /** Why the property is defined, and/or what it conveys. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The type of the property value. */
  type: 'code' | 'Coding' | 'string' | 'integer' | 'boolean' | 'dateTime' | 'decimal';
  /** The id and the extensions of type. */
  _type?: Element;
}
/** Additional information supplied about each concept. */
export const CodeSystemProperty: FhirSchema<CodeSystemProperty> = backbone(
  'CodeSystemProperty',
  'Additional information supplied about each concept.',
  () => ({
    code: one(code, 'Identifies the property on the concepts, and when referred to in operations.'),
    uri: one(uri, 'Formal identifier for the property.'),
    description: one(string, 'Why the property is defined, and/or what it conveys.'),
    type: one(
      oneOf('code', 'Coding', 'string', 'integer', 'boolean', 'dateTime', 'decimal'),
      'The type of the property value.'
    ),
  }),
  { required: ['code', 'type'] }
);

/** Additional representations for the concept. */
export interface CodeSystemConceptDesignation extends BackboneElement {
  /** Human language of the designation. */
  language?: string;
  /** The id and the extensions of language. */
  _language?: Element;
  /** Details how this designation would be used. */
  use?: Coding;
  /** The text value for this designation. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Additional representations for the concept. */
export const CodeSystemConceptDesignation: FhirSchema<CodeSystemConceptDesignation> = backbone(
  'CodeSystemConceptDesignation',
  'Additional representations for the concept.',
  () => ({
    language: one(code, 'Human language of the designation.'),
    use: one(Coding, 'Details how this designation would be used.'),
    value: one(string, 'The text value for this designation.'),
  }),
  { required: ['value'] }
);

/** Property value for the concept. */
export interface CodeSystemConceptProperty extends BackboneElement {
  /** Reference to CodeSystem.property.code. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Value of the property for this concept. */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** Value of the property for this concept. */
  valueCoding?: Coding;
  /** Value of the property for this concept. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Value of the property for this concept. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Value of the property for this concept. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Value of the property for this concept. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Value of the property for this concept. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
}
/** Property value for the concept. */
export const CodeSystemConceptProperty: FhirSchema<CodeSystemConceptProperty> = backbone(
  'CodeSystemConceptProperty',
  'Property value for the concept.',
  () => ({
    code: one(code, 'Reference to CodeSystem.property.code.'),
    valueCode: one(code, 'Value of the property for this concept.'),
    valueCoding: one(Coding, 'Value of the property for this concept.'),
    valueString: one(string, 'Value of the property for this concept.'),
    valueInteger: one(integer, 'Value of the property for this concept.'),
    valueBoolean: one(boolean, 'Value of the property for this concept.'),
    valueDateTime: one(dateTime, 'Value of the property for this concept.'),
    valueDecimal: one(decimal, 'Value of the property for this concept.'),
  }),
  {
    required: ['code'],
    requiredChoices: {
      'value[x]': [
        'valueCode',
        'valueCoding',
        'valueString',
        'valueInteger',
        'valueBoolean',
        'valueDateTime',
        'valueDecimal',
      ],
    },
  }
);

/** Concepts in the code system. */
export interface CodeSystemConcept extends BackboneElement {
  /** Code that identifies concept. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Text to display to the user. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** Formal definition. */
  definition?: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
  /** Additional representations for the concept. */
  designation?: CodeSystemConceptDesignation[];
  /** Property value for the concept. */
  property?: CodeSystemConceptProperty[];
  /** Child Concepts (is-a/contains/categorizes). */
  concept?: CodeSystemConcept[];
}
/** Concepts in the code system. */
export const CodeSystemConcept: FhirSchema<CodeSystemConcept> = backbone(
  'CodeSystemConcept',
  'Concepts in the code system.',
  () => ({
    code: one(code, 'Code that identifies concept.'),
    display: one(string, 'Text to display to the user.'),
    definition: one(string, 'Formal definition.'),
    designation: many(CodeSystemConceptDesignation, 'Additional representations for the concept.'),
    property: many(CodeSystemConceptProperty, 'Property value for the concept.'),
    concept: many(itself('CodeSystemConcept'), 'Child Concepts (is-a/contains/categorizes).'),
  }),
  { required: ['code'] }
);

/** The CodeSystem resource is used to declare the existence of and describe a code system or code system supplement and its key properties, and optionally define a part or all of its content. */
export interface CodeSystem extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CodeSystem';
  /** Canonical identifier for this code system, represented as a URI (globally unique) (Coding.system). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the code system (business identifier). */
  identifier?: Identifier[];
  /** Business version of the code system (Coding.version). */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this code system (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this code system (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The date (and optionally time) when the code system resource was created or revised. */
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
  /** Natural language description of the code system. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for code system (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this code system is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** If code comparison is case sensitive. */
  caseSensitive?: boolean;
  /** The id and the extensions of caseSensitive. */
  _caseSensitive?: Element;
  /** Canonical reference to the value set with entire code system. Refers to: ValueSet. */
  valueSet?: string;
  /** The id and the extensions of valueSet. */
  _valueSet?: Element;
  /** The meaning of the hierarchy of concepts as represented in this resource. */
  hierarchyMeaning?: 'grouped-by' | 'is-a' | 'part-of' | 'classified-with';
  /** The id and the extensions of hierarchyMeaning. */
  _hierarchyMeaning?: Element;
  /** If code system defines a compositional grammar. */
  compositional?: boolean;
  /** The id and the extensions of compositional. */
  _compositional?: Element;
  /** If definitions are not stable. */
  versionNeeded?: boolean;
  /** The id and the extensions of versionNeeded. */
  _versionNeeded?: Element;
  /** The extent of the content of the code system (the concepts and codes it defines) are represented in this resource instance. */
  content: 'not-present' | 'example' | 'fragment' | 'complete' | 'supplement';
  /** The id and the extensions of content. */
  _content?: Element;
  /** Canonical URL of Code System this adds designations and properties to. Refers to: CodeSystem. */
  supplements?: string;
  /** The id and the extensions of supplements. */
  _supplements?: Element;
  /** Total concepts in the code system. */
  count?: number;
  /** The id and the extensions of count. */
  _count?: Element;
  /** Filter that can be used in a value set. */
  filter?: CodeSystemFilter[];
  /** Additional information supplied about each concept. */
  property?: CodeSystemProperty[];
  /** Concepts in the code system. */
  concept?: CodeSystemConcept[];
}
/** The CodeSystem resource is used to declare the existence of and describe a code system or code system supplement and its key properties, and optionally define a part or all of its content. */
export const CodeSystem: FhirSchema<CodeSystem> = domainResource(
  'CodeSystem',
  'The CodeSystem resource is used to declare the existence of and describe a code system or code system supplement and its key properties, and optionally define a part or all of its content.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this code system, represented as a URI (globally unique) (Coding.system).'
    ),
    identifier: many(Identifier, 'Additional identifier for the code system (business identifier).'),
    version: one(string, 'Business version of the code system (Coding.version).'),
    name: one(string, 'Name for this code system (computer friendly).'),
    title: one(string, 'Name for this code system (human friendly).'),
    status: one(
      oneOf('draft', 'active', 'retired', 'unknown'),
      'The date (and optionally time) when the code system resource was created or revised.'
    ),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the code system.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for code system (if applicable).'),
    purpose: one(markdown, 'Why this code system is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    caseSensitive: one(boolean, 'If code comparison is case sensitive.'),
    valueSet: one(
      canonical,
      'Canonical reference to the value set with entire code system. Refers to: ValueSet.'
    ),
    hierarchyMeaning: one(
      oneOf('grouped-by', 'is-a', 'part-of', 'classified-with'),
      'The meaning of the hierarchy of concepts as represented in this resource.'
    ),
    compositional: one(boolean, 'If code system defines a compositional grammar.'),
    versionNeeded: one(boolean, 'If definitions are not stable.'),
    content: one(
      oneOf('not-present', 'example', 'fragment', 'complete', 'supplement'),
      'The extent of the content of the code system (the concepts and codes it defines) are represented in this resource instance.'
    ),
    supplements: one(
      canonical,
      'Canonical URL of Code System this adds designations and properties to. Refers to: CodeSystem.'
    ),
    count: one(unsignedInt, 'Total concepts in the code system.'),
    filter: many(CodeSystemFilter, 'Filter that can be used in a value set.'),
    property: many(CodeSystemProperty, 'Additional information supplied about each concept.'),
    concept: collection(CodeSystemConcept, 'Concepts in the code system.'),
  }),
  { required: ['status', 'content'] }
);
