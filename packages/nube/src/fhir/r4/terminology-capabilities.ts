// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, many, markdown, one, oneOf, string, uri, url } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, UsageContext } from './datatypes';

/** Software that is covered by this terminology capability statement. */
export type TerminologyCapabilitiesSoftware = R4.TerminologyCapabilitiesSoftware;
export const TerminologyCapabilitiesSoftware: FhirSchema<TerminologyCapabilitiesSoftware> = backbone("TerminologyCapabilitiesSoftware", "Software that is covered by this terminology capability statement.", () => ({
  name: one(string, "A name the software is known by."),
  version: one(string, "Version covered by this statement."),
}), { required: ["name"] });

/** If this describes a specific instance. */
export type TerminologyCapabilitiesImplementation = R4.TerminologyCapabilitiesImplementation;
export const TerminologyCapabilitiesImplementation: FhirSchema<TerminologyCapabilitiesImplementation> = backbone("TerminologyCapabilitiesImplementation", "If this describes a specific instance.", () => ({
  description: one(string, "Describes this specific instance."),
  url: one(url, "Base URL for the implementation."),
}), { required: ["description"] });

/** Filter Properties supported. */
export type TerminologyCapabilitiesCodeSystemVersionFilter = R4.TerminologyCapabilitiesCodeSystemVersionFilter;
export const TerminologyCapabilitiesCodeSystemVersionFilter: FhirSchema<TerminologyCapabilitiesCodeSystemVersionFilter> = backbone("TerminologyCapabilitiesCodeSystemVersionFilter", "Filter Properties supported.", () => ({
  code: one(code, "Code of the property supported."),
  op: many(code, "Operations supported for the property."),
}), { required: ["code", "op"] });

/** Version of Code System supported. */
export type TerminologyCapabilitiesCodeSystemVersion = R4.TerminologyCapabilitiesCodeSystemVersion;
export const TerminologyCapabilitiesCodeSystemVersion: FhirSchema<TerminologyCapabilitiesCodeSystemVersion> = backbone("TerminologyCapabilitiesCodeSystemVersion", "Version of Code System supported.", () => ({
  code: one(string, "Version identifier for this version."),
  isDefault: one(boolean, "If this is the default version for this code system."),
  compositional: one(boolean, "If compositional grammar is supported."),
  language: many(code, "Language Displays supported."),
  filter: many(TerminologyCapabilitiesCodeSystemVersionFilter, "Filter Properties supported."),
  property: many(code, "Properties supported for $lookup."),
}));

/** A code system supported by the server. */
export type TerminologyCapabilitiesCodeSystem = R4.TerminologyCapabilitiesCodeSystem;
export const TerminologyCapabilitiesCodeSystem: FhirSchema<TerminologyCapabilitiesCodeSystem> = backbone("TerminologyCapabilitiesCodeSystem", "A code system supported by the server.", () => ({
  uri: one(canonical, "URI for the Code System. Refers to: CodeSystem."),
  version: many(TerminologyCapabilitiesCodeSystemVersion, "Version of Code System supported."),
  subsumption: one(boolean, "Whether subsumption is supported."),
}));

/** Supported expansion parameter. */
export type TerminologyCapabilitiesExpansionParameter = R4.TerminologyCapabilitiesExpansionParameter;
export const TerminologyCapabilitiesExpansionParameter: FhirSchema<TerminologyCapabilitiesExpansionParameter> = backbone("TerminologyCapabilitiesExpansionParameter", "Supported expansion parameter.", () => ({
  name: one(code, "Expansion Parameter name."),
  documentation: one(string, "Description of support for parameter."),
}), { required: ["name"] });

/** Information about the ValueSet/$expand operation. */
export type TerminologyCapabilitiesExpansion = R4.TerminologyCapabilitiesExpansion;
export const TerminologyCapabilitiesExpansion: FhirSchema<TerminologyCapabilitiesExpansion> = backbone("TerminologyCapabilitiesExpansion", "Information about the ValueSet/$expand operation.", () => ({
  hierarchical: one(boolean, "Whether the server can return nested value sets."),
  paging: one(boolean, "Whether the server supports paging on expansion."),
  incomplete: one(boolean, "Allow request for incomplete expansions?"),
  parameter: many(TerminologyCapabilitiesExpansionParameter, "Supported expansion parameter."),
  textFilter: one(markdown, "Documentation about text searching works."),
}));

/** Information about the ValueSet/$validate-code operation. */
export type TerminologyCapabilitiesValidateCode = R4.TerminologyCapabilitiesValidateCode;
export const TerminologyCapabilitiesValidateCode: FhirSchema<TerminologyCapabilitiesValidateCode> = backbone("TerminologyCapabilitiesValidateCode", "Information about the ValueSet/$validate-code operation.", () => ({
  translations: one(boolean, "Whether translations are validated."),
}), { required: ["translations"] });

/** Information about the ConceptMap/$translate operation. */
export type TerminologyCapabilitiesTranslation = R4.TerminologyCapabilitiesTranslation;
export const TerminologyCapabilitiesTranslation: FhirSchema<TerminologyCapabilitiesTranslation> = backbone("TerminologyCapabilitiesTranslation", "Information about the ConceptMap/$translate operation.", () => ({
  needsMap: one(boolean, "Whether the client must identify the map."),
}), { required: ["needsMap"] });

/** Information about the ConceptMap/$closure operation. */
export type TerminologyCapabilitiesClosure = R4.TerminologyCapabilitiesClosure;
export const TerminologyCapabilitiesClosure: FhirSchema<TerminologyCapabilitiesClosure> = backbone("TerminologyCapabilitiesClosure", "Information about the ConceptMap/$closure operation.", () => ({
  translation: one(boolean, "If cross-system closure is supported."),
}));

/** A TerminologyCapabilities resource documents a set of capabilities (behaviors) of a FHIR Terminology Server that may be used as a statement of actual server functionality or a statement of required or desired server implementation. */
export type TerminologyCapabilities = R4.TerminologyCapabilities;
export const TerminologyCapabilities: FhirSchema<TerminologyCapabilities> = domainResource("TerminologyCapabilities", "A TerminologyCapabilities resource documents a set of capabilities (behaviors) of a FHIR Terminology Server that may be used as a statement of actual server functionality or a statement of required or desired server implementation.", () => ({
  url: one(uri, "Canonical identifier for this terminology capabilities, represented as a URI (globally unique)."),
  version: one(string, "Business version of the terminology capabilities."),
  name: one(string, "Name for this terminology capabilities (computer friendly)."),
  title: one(string, "Name for this terminology capabilities (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this terminology capabilities."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the terminology capabilities."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for terminology capabilities (if applicable)."),
  purpose: one(markdown, "Why this terminology capabilities is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  kind: one(oneOf("instance", "capability", "requirements"), "The way that this statement is intended to be used, to describe an actual running instance of software, a particular product (kind, not instance of software) or a class of implementation (e.g. a desired purchase)."),
  software: one(TerminologyCapabilitiesSoftware, "Software that is covered by this terminology capability statement."),
  implementation: one(TerminologyCapabilitiesImplementation, "If this describes a specific instance."),
  lockedDate: one(boolean, "Whether lockedDate is supported."),
  codeSystem: many(TerminologyCapabilitiesCodeSystem, "A code system supported by the server."),
  expansion: one(TerminologyCapabilitiesExpansion, "Information about the ValueSet/$expand operation."),
  codeSearch: one(oneOf("explicit", "all"), "The degree to which the server supports the code search parameter on ValueSet, if it is supported."),
  validateCode: one(TerminologyCapabilitiesValidateCode, "Information about the ValueSet/$validate-code operation."),
  translation: one(TerminologyCapabilitiesTranslation, "Information about the ConceptMap/$translate operation."),
  closure: one(TerminologyCapabilitiesClosure, "Information about the ConceptMap/$closure operation."),
}), { required: ["status", "date", "kind"] });

