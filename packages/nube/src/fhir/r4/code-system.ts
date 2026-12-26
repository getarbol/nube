// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, collection, dateTime, decimal, integer, itself, many, markdown, one, oneOf, string, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, UsageContext } from './datatypes';

/** Filter that can be used in a value set. */
export type CodeSystemFilter = R4.CodeSystemFilter;
export const CodeSystemFilter: FhirSchema<CodeSystemFilter> = backbone("CodeSystemFilter", "Filter that can be used in a value set.", () => ({
  code: one(code, "Code that identifies the filter."),
  description: one(string, "How or why the filter is used."),
  operator: many(oneOf("=", "is-a", "descendent-of", "is-not-a", "regex", "in", "not-in", "generalizes", "exists"), "A list of operators that can be used with the filter."),
  value: one(string, "What to use for the value."),
}), { required: ["code", "operator", "value"] });

/** Additional information supplied about each concept. */
export type CodeSystemProperty = R4.CodeSystemProperty;
export const CodeSystemProperty: FhirSchema<CodeSystemProperty> = backbone("CodeSystemProperty", "Additional information supplied about each concept.", () => ({
  code: one(code, "Identifies the property on the concepts, and when referred to in operations."),
  uri: one(uri, "Formal identifier for the property."),
  description: one(string, "Why the property is defined, and/or what it conveys."),
  type: one(oneOf("code", "Coding", "string", "integer", "boolean", "dateTime", "decimal"), "The type of the property value."),
}), { required: ["code", "type"] });

/** Additional representations for the concept. */
export type CodeSystemConceptDesignation = R4.CodeSystemConceptDesignation;
export const CodeSystemConceptDesignation: FhirSchema<CodeSystemConceptDesignation> = backbone("CodeSystemConceptDesignation", "Additional representations for the concept.", () => ({
  language: one(code, "Human language of the designation."),
  use: one(Coding, "Details how this designation would be used."),
  value: one(string, "The text value for this designation."),
}), { required: ["value"] });

/** Property value for the concept. */
export type CodeSystemConceptProperty = R4.CodeSystemConceptProperty;
export const CodeSystemConceptProperty: FhirSchema<CodeSystemConceptProperty> = backbone("CodeSystemConceptProperty", "Property value for the concept.", () => ({
  code: one(code, "Reference to CodeSystem.property.code."),
  valueCode: one(code, "Value of the property for this concept."),
  valueCoding: one(Coding, "Value of the property for this concept."),
  valueString: one(string, "Value of the property for this concept."),
  valueInteger: one(integer, "Value of the property for this concept."),
  valueBoolean: one(boolean, "Value of the property for this concept."),
  valueDateTime: one(dateTime, "Value of the property for this concept."),
  valueDecimal: one(decimal, "Value of the property for this concept."),
}), { required: ["code"], requiredChoices: { "value[x]": ["valueCode", "valueCoding", "valueString", "valueInteger", "valueBoolean", "valueDateTime", "valueDecimal"] } });

/** Concepts in the code system. */
export type CodeSystemConcept = R4.CodeSystemConcept;
export const CodeSystemConcept: FhirSchema<CodeSystemConcept> = backbone("CodeSystemConcept", "Concepts in the code system.", () => ({
  code: one(code, "Code that identifies concept."),
  display: one(string, "Text to display to the user."),
  definition: one(string, "Formal definition."),
  designation: many(CodeSystemConceptDesignation, "Additional representations for the concept."),
  property: many(CodeSystemConceptProperty, "Property value for the concept."),
  concept: many(itself("CodeSystemConcept"), "Child Concepts (is-a/contains/categorizes)."),
}), { required: ["code"] });

/** The CodeSystem resource is used to declare the existence of and describe a code system or code system supplement and its key properties, and optionally define a part or all of its content. */
export type CodeSystem = R4.CodeSystem;
export const CodeSystem: FhirSchema<CodeSystem> = domainResource("CodeSystem", "The CodeSystem resource is used to declare the existence of and describe a code system or code system supplement and its key properties, and optionally define a part or all of its content.", () => ({
  url: one(uri, "Canonical identifier for this code system, represented as a URI (globally unique) (Coding.system)."),
  identifier: many(Identifier, "Additional identifier for the code system (business identifier)."),
  version: one(string, "Business version of the code system (Coding.version)."),
  name: one(string, "Name for this code system (computer friendly)."),
  title: one(string, "Name for this code system (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The date (and optionally time) when the code system resource was created or revised."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the code system."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for code system (if applicable)."),
  purpose: one(markdown, "Why this code system is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  caseSensitive: one(boolean, "If code comparison is case sensitive."),
  valueSet: one(canonical, "Canonical reference to the value set with entire code system. Refers to: ValueSet."),
  hierarchyMeaning: one(oneOf("grouped-by", "is-a", "part-of", "classified-with"), "The meaning of the hierarchy of concepts as represented in this resource."),
  compositional: one(boolean, "If code system defines a compositional grammar."),
  versionNeeded: one(boolean, "If definitions are not stable."),
  content: one(oneOf("not-present", "example", "fragment", "complete", "supplement"), "The extent of the content of the code system (the concepts and codes it defines) are represented in this resource instance."),
  supplements: one(canonical, "Canonical URL of Code System this adds designations and properties to. Refers to: CodeSystem."),
  count: one(unsignedInt, "Total concepts in the code system."),
  filter: many(CodeSystemFilter, "Filter that can be used in a value set."),
  property: many(CodeSystemProperty, "Additional information supplied about each concept."),
  concept: collection(CodeSystemConcept, "Concepts in the code system."),
}), { required: ["status", "content"] });

