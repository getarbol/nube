// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, collection, date, dateTime, decimal, integer, itself, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, UsageContext } from './datatypes';

/** Additional representations for this concept. */
export type ValueSetComposeIncludeConceptDesignation = R4.ValueSetComposeIncludeConceptDesignation;
export const ValueSetComposeIncludeConceptDesignation: FhirSchema<ValueSetComposeIncludeConceptDesignation> = backbone("ValueSetComposeIncludeConceptDesignation", "Additional representations for this concept.", () => ({
  language: one(code, "Human language of the designation."),
  use: one(Coding, "Types of uses of designations."),
  value: one(string, "The text value for this designation."),
}), { required: ["value"] });

/** A concept defined in the system. */
export type ValueSetComposeIncludeConcept = R4.ValueSetComposeIncludeConcept;
export const ValueSetComposeIncludeConcept: FhirSchema<ValueSetComposeIncludeConcept> = backbone("ValueSetComposeIncludeConcept", "A concept defined in the system.", () => ({
  code: one(code, "Code or expression from system."),
  display: one(string, "Text to display for this code for this value set in this valueset."),
  designation: many(ValueSetComposeIncludeConceptDesignation, "Additional representations for this concept."),
}), { required: ["code"] });

/** Select codes/concepts by their properties (including relationships). */
export type ValueSetComposeIncludeFilter = R4.ValueSetComposeIncludeFilter;
export const ValueSetComposeIncludeFilter: FhirSchema<ValueSetComposeIncludeFilter> = backbone("ValueSetComposeIncludeFilter", "Select codes/concepts by their properties (including relationships).", () => ({
  property: one(code, "A property/filter defined by the code system."),
  op: one(oneOf("=", "is-a", "descendent-of", "is-not-a", "regex", "in", "not-in", "generalizes", "exists"), "The kind of operation to perform as a part of the filter criteria."),
  value: one(string, "Code from the system, or regex criteria, or boolean value for exists."),
}), { required: ["property", "op", "value"] });

/** Include one or more codes from a code system or other value set(s). */
export type ValueSetComposeInclude = R4.ValueSetComposeInclude;
export const ValueSetComposeInclude: FhirSchema<ValueSetComposeInclude> = backbone("ValueSetComposeInclude", "Include one or more codes from a code system or other value set(s).", () => ({
  system: one(uri, "The system the codes come from."),
  version: one(string, "Specific version of the code system referred to."),
  concept: many(ValueSetComposeIncludeConcept, "A concept defined in the system."),
  filter: many(ValueSetComposeIncludeFilter, "Select codes/concepts by their properties (including relationships)."),
  valueSet: many(canonical, "Select the contents included in this value set. Refers to: ValueSet."),
}));

/** Content logical definition of the value set (CLD). */
export type ValueSetCompose = R4.ValueSetCompose;
export const ValueSetCompose: FhirSchema<ValueSetCompose> = backbone("ValueSetCompose", "Content logical definition of the value set (CLD).", () => ({
  lockedDate: one(date, "Fixed date for references with no specified version (transitive)."),
  inactive: one(boolean, "Whether inactive codes are in the value set."),
  include: many(ValueSetComposeInclude, "Include one or more codes from a code system or other value set(s)."),
  exclude: many(ValueSetComposeInclude, "Explicitly exclude codes from a code system or other value sets."),
}), { required: ["include"] });

/** Parameter that controlled the expansion process. */
export type ValueSetExpansionParameter = R4.ValueSetExpansionParameter;
export const ValueSetExpansionParameter: FhirSchema<ValueSetExpansionParameter> = backbone("ValueSetExpansionParameter", "Parameter that controlled the expansion process.", () => ({
  name: one(string, "Name as assigned by the client or server."),
  valueString: one(string, "Value of the named parameter."),
  valueBoolean: one(boolean, "Value of the named parameter."),
  valueInteger: one(integer, "Value of the named parameter."),
  valueDecimal: one(decimal, "Value of the named parameter."),
  valueUri: one(uri, "Value of the named parameter."),
  valueCode: one(code, "Value of the named parameter."),
  valueDateTime: one(dateTime, "Value of the named parameter."),
}), { required: ["name"], choices: { "value[x]": ["valueString", "valueBoolean", "valueInteger", "valueDecimal", "valueUri", "valueCode", "valueDateTime"] } });

/** Codes in the value set. */
export type ValueSetExpansionContains = R4.ValueSetExpansionContains;
export const ValueSetExpansionContains: FhirSchema<ValueSetExpansionContains> = backbone("ValueSetExpansionContains", "Codes in the value set.", () => ({
  system: one(uri, "System value for the code."),
  abstract: one(boolean, "If user cannot select this entry."),
  inactive: one(boolean, "If concept is inactive in the code system."),
  version: one(string, "Version in which this code/display is defined."),
  code: one(code, "Code - if blank, this is not a selectable code."),
  display: one(string, "User display for the concept."),
  designation: many(ValueSetComposeIncludeConceptDesignation, "Additional representations for this item."),
  contains: many(itself("ValueSetExpansionContains"), "Codes contained under this entry."),
}));

/** Used when the value set is "expanded". */
export type ValueSetExpansion = R4.ValueSetExpansion;
export const ValueSetExpansion: FhirSchema<ValueSetExpansion> = backbone("ValueSetExpansion", "Used when the value set is \"expanded\".", () => ({
  identifier: one(uri, "Identifies the value set expansion (business identifier)."),
  timestamp: one(dateTime, "Time ValueSet expansion happened."),
  total: one(integer, "Total number of codes in the expansion."),
  offset: one(integer, "Offset at which this resource starts."),
  parameter: many(ValueSetExpansionParameter, "Parameter that controlled the expansion process."),
  contains: collection(ValueSetExpansionContains, "Codes in the value set."),
}), { required: ["timestamp"] });

/** A ValueSet resource instance specifies a set of codes drawn from one or more code systems, intended for use in a particular context. */
export type ValueSet = R4.ValueSet;
export const ValueSet: FhirSchema<ValueSet> = domainResource("ValueSet", "A ValueSet resource instance specifies a set of codes drawn from one or more code systems, intended for use in a particular context.", () => ({
  url: one(uri, "Canonical identifier for this value set, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the value set (business identifier)."),
  version: one(string, "Business version of the value set."),
  name: one(string, "Name for this value set (computer friendly)."),
  title: one(string, "Name for this value set (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this value set."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the value set."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for value set (if applicable)."),
  immutable: one(boolean, "Indicates whether or not any change to the content logical definition may occur."),
  purpose: one(markdown, "Why this value set is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  compose: one(ValueSetCompose, "Content logical definition of the value set (CLD)."),
  expansion: one(ValueSetExpansion, "Used when the value set is \"expanded\"."),
}), { required: ["status"] });

