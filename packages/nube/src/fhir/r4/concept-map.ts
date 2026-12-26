// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ContactDetail, Identifier, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Other elements required for this mapping (from context). */
export interface ConceptMapGroupElementTargetDependsOn extends BackboneElement {
  /** Reference to property mapping depends on. */
  property: string;
  /** The id and the extensions of property. */
  _property?: Element;
  /** Code System (if necessary). Refers to: CodeSystem. */
  system?: string;
  /** The id and the extensions of system. */
  _system?: Element;
  /** Value of the referenced element. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
  /** Display for the code (if value is a code). */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
}
/** Other elements required for this mapping (from context). */
export const ConceptMapGroupElementTargetDependsOn: FhirSchema<ConceptMapGroupElementTargetDependsOn> =
  backbone(
    'ConceptMapGroupElementTargetDependsOn',
    'Other elements required for this mapping (from context).',
    () => ({
      property: one(uri, 'Reference to property mapping depends on.'),
      system: one(canonical, 'Code System (if necessary). Refers to: CodeSystem.'),
      value: one(string, 'Value of the referenced element.'),
      display: one(string, 'Display for the code (if value is a code).'),
    }),
    { required: ['property', 'value'] }
  );

/** Concept in target system for element. */
export interface ConceptMapGroupElementTarget extends BackboneElement {
  /** Code that identifies the target element. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Display for the code. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** The equivalence between the source and target concepts (counting for the dependencies and products). */
  equivalence:
    | 'relatedto'
    | 'equivalent'
    | 'equal'
    | 'wider'
    | 'subsumes'
    | 'narrower'
    | 'specializes'
    | 'inexact'
    | 'unmatched'
    | 'disjoint';
  /** The id and the extensions of equivalence. */
  _equivalence?: Element;
  /** Description of status/issues in mapping. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Other elements required for this mapping (from context). */
  dependsOn?: ConceptMapGroupElementTargetDependsOn[];
  /** Other concepts that this mapping also produces. */
  product?: ConceptMapGroupElementTargetDependsOn[];
}
/** Concept in target system for element. */
export const ConceptMapGroupElementTarget: FhirSchema<ConceptMapGroupElementTarget> = backbone(
  'ConceptMapGroupElementTarget',
  'Concept in target system for element.',
  () => ({
    code: one(code, 'Code that identifies the target element.'),
    display: one(string, 'Display for the code.'),
    equivalence: one(
      oneOf(
        'relatedto',
        'equivalent',
        'equal',
        'wider',
        'subsumes',
        'narrower',
        'specializes',
        'inexact',
        'unmatched',
        'disjoint'
      ),
      'The equivalence between the source and target concepts (counting for the dependencies and products).'
    ),
    comment: one(string, 'Description of status/issues in mapping.'),
    dependsOn: many(
      ConceptMapGroupElementTargetDependsOn,
      'Other elements required for this mapping (from context).'
    ),
    product: many(ConceptMapGroupElementTargetDependsOn, 'Other concepts that this mapping also produces.'),
  }),
  { required: ['equivalence'] }
);

/** Mappings for a concept from the source set. */
export interface ConceptMapGroupElement extends BackboneElement {
  /** Identifies element being mapped. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Display for the code. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** Concept in target system for element. */
  target?: ConceptMapGroupElementTarget[];
}
/** Mappings for a concept from the source set. */
export const ConceptMapGroupElement: FhirSchema<ConceptMapGroupElement> = backbone(
  'ConceptMapGroupElement',
  'Mappings for a concept from the source set.',
  () => ({
    code: one(code, 'Identifies element being mapped.'),
    display: one(string, 'Display for the code.'),
    target: many(ConceptMapGroupElementTarget, 'Concept in target system for element.'),
  })
);

/** What to do when there is no mapping for the source concept. */
export interface ConceptMapGroupUnmapped extends BackboneElement {
  /** Defines which action to take if there is no match for the source concept in the target system designated for the group. */
  mode: 'provided' | 'fixed' | 'other-map';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Fixed code when mode = fixed. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Display for the code. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** canonical reference to an additional ConceptMap to use for mapping if the source concept is unmapped. Refers to: ConceptMap. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
}
/** What to do when there is no mapping for the source concept. */
export const ConceptMapGroupUnmapped: FhirSchema<ConceptMapGroupUnmapped> = backbone(
  'ConceptMapGroupUnmapped',
  'What to do when there is no mapping for the source concept.',
  () => ({
    mode: one(
      oneOf('provided', 'fixed', 'other-map'),
      'Defines which action to take if there is no match for the source concept in the target system designated for the group.'
    ),
    code: one(code, 'Fixed code when mode = fixed.'),
    display: one(string, 'Display for the code.'),
    url: one(
      canonical,
      'canonical reference to an additional ConceptMap to use for mapping if the source concept is unmapped. Refers to: ConceptMap.'
    ),
  }),
  { required: ['mode'] }
);

/** Same source and target systems. */
export interface ConceptMapGroup extends BackboneElement {
  /** Source system where concepts to be mapped are defined. */
  source?: string;
  /** The id and the extensions of source. */
  _source?: Element;
  /** Specific version of the code system. */
  sourceVersion?: string;
  /** The id and the extensions of sourceVersion. */
  _sourceVersion?: Element;
  /** Target system that the concepts are to be mapped to. */
  target?: string;
  /** The id and the extensions of target. */
  _target?: Element;
  /** Specific version of the code system. */
  targetVersion?: string;
  /** The id and the extensions of targetVersion. */
  _targetVersion?: Element;
  /** Mappings for a concept from the source set. */
  element: ConceptMapGroupElement[];
  /** What to do when there is no mapping for the source concept. */
  unmapped?: ConceptMapGroupUnmapped;
}
/** Same source and target systems. */
export const ConceptMapGroup: FhirSchema<ConceptMapGroup> = backbone(
  'ConceptMapGroup',
  'Same source and target systems.',
  () => ({
    source: one(uri, 'Source system where concepts to be mapped are defined.'),
    sourceVersion: one(string, 'Specific version of the code system.'),
    target: one(uri, 'Target system that the concepts are to be mapped to.'),
    targetVersion: one(string, 'Specific version of the code system.'),
    element: many(ConceptMapGroupElement, 'Mappings for a concept from the source set.'),
    unmapped: one(ConceptMapGroupUnmapped, 'What to do when there is no mapping for the source concept.'),
  }),
  { required: ['element'] }
);

/** A statement of relationships from one set of concepts to one or more other concepts - either concepts in code systems, or data element/data element concepts, or classes in class models. */
export interface ConceptMap extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ConceptMap';
  /** Canonical identifier for this concept map, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the concept map. */
  identifier?: Identifier;
  /** Business version of the concept map. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this concept map (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this concept map (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this concept map. */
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
  /** Natural language description of the concept map. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for concept map (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this concept map is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** The source value set that contains the concepts that are being mapped. Refers to: ValueSet. */
  sourceUri?: string;
  /** The id and the extensions of sourceUri. */
  _sourceUri?: Element;
  /** The source value set that contains the concepts that are being mapped. Refers to: ValueSet. */
  sourceCanonical?: string;
  /** The id and the extensions of sourceCanonical. */
  _sourceCanonical?: Element;
  /** The target value set which provides context for the mappings. Refers to: ValueSet. */
  targetUri?: string;
  /** The id and the extensions of targetUri. */
  _targetUri?: Element;
  /** The target value set which provides context for the mappings. Refers to: ValueSet. */
  targetCanonical?: string;
  /** The id and the extensions of targetCanonical. */
  _targetCanonical?: Element;
  /** Same source and target systems. */
  group?: ConceptMapGroup[];
}
/** A statement of relationships from one set of concepts to one or more other concepts - either concepts in code systems, or data element/data element concepts, or classes in class models. */
export const ConceptMap: FhirSchema<ConceptMap> = domainResource(
  'ConceptMap',
  'A statement of relationships from one set of concepts to one or more other concepts - either concepts in code systems, or data element/data element concepts, or classes in class models.',
  () => ({
    url: one(uri, 'Canonical identifier for this concept map, represented as a URI (globally unique).'),
    identifier: one(Identifier, 'Additional identifier for the concept map.'),
    version: one(string, 'Business version of the concept map.'),
    name: one(string, 'Name for this concept map (computer friendly).'),
    title: one(string, 'Name for this concept map (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this concept map.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the concept map.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for concept map (if applicable).'),
    purpose: one(markdown, 'Why this concept map is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    sourceUri: one(
      uri,
      'The source value set that contains the concepts that are being mapped. Refers to: ValueSet.'
    ),
    sourceCanonical: one(
      canonical,
      'The source value set that contains the concepts that are being mapped. Refers to: ValueSet.'
    ),
    targetUri: one(uri, 'The target value set which provides context for the mappings. Refers to: ValueSet.'),
    targetCanonical: one(
      canonical,
      'The target value set which provides context for the mappings. Refers to: ValueSet.'
    ),
    group: many(ConceptMapGroup, 'Same source and target systems.'),
  }),
  {
    required: ['status'],
    choices: {
      'source[x]': ['sourceUri', 'sourceCanonical'],
      'target[x]': ['targetUri', 'targetCanonical'],
    },
  }
);
