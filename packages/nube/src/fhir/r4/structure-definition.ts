// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, id, listedCode, many, markdown, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, ElementDefinition, Identifier, UsageContext } from './datatypes';

/** External specification that the content is mapped to. */
export type StructureDefinitionMapping = R4.StructureDefinitionMapping;
export const StructureDefinitionMapping: FhirSchema<StructureDefinitionMapping> = backbone("StructureDefinitionMapping", "External specification that the content is mapped to.", () => ({
  identity: required(one(id, "Internal id when this mapping is used.")),
  uri: one(uri, "Identifies what this mapping refers to."),
  name: one(string, "Names what this mapping refers to."),
  comment: one(string, "Versions, Issues, Scope limitations etc."),
}));

/** If an extension, where it can be used in instances. */
export type StructureDefinitionContext = R4.StructureDefinitionContext;
export const StructureDefinitionContext: FhirSchema<StructureDefinitionContext> = backbone("StructureDefinitionContext", "If an extension, where it can be used in instances.", () => ({
  type: required(one(listedCode("fhirpath", "element", "extension"), "Defines how to interpret the expression that defines what the context of the extension is.")),
  expression: required(one(string, "Where the extension can be used in instances.")),
}));

/** Snapshot view of the structure. */
export type StructureDefinitionSnapshot = R4.StructureDefinitionSnapshot;
export const StructureDefinitionSnapshot: FhirSchema<StructureDefinitionSnapshot> = backbone("StructureDefinitionSnapshot", "Snapshot view of the structure.", () => ({
  element: required(many(ElementDefinition, "Definition of elements in the resource (if no StructureDefinition).")),
}));

/** Differential view of the structure. */
export type StructureDefinitionDifferential = R4.StructureDefinitionDifferential;
export const StructureDefinitionDifferential: FhirSchema<StructureDefinitionDifferential> = backbone("StructureDefinitionDifferential", "Differential view of the structure.", () => ({
  element: required(many(ElementDefinition, "Definition of elements in the resource (if no StructureDefinition).")),
}));

/** A definition of a FHIR structure. */
export type StructureDefinition = R4.StructureDefinition;
export const StructureDefinition: FhirSchema<StructureDefinition> = domainResource("StructureDefinition", "A definition of a FHIR structure.", () => ({
  url: required(one(uri, "Canonical identifier for this structure definition, represented as a URI (globally unique).")),
  identifier: many(Identifier, "Additional identifier for the structure definition."),
  version: one(string, "Business version of the structure definition."),
  name: required(one(string, "Name for this structure definition (computer friendly).")),
  title: one(string, "Name for this structure definition (human friendly)."),
  status: required(one(listedCode("draft", "active", "retired", "unknown"), "The status of this structure definition.")),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the structure definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for structure definition (if applicable)."),
  purpose: one(markdown, "Why this structure definition is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  keyword: many(Coding, "Assist with indexing and finding."),
  fhirVersion: one(listedCode("0.01", "0.05", "0.06", "0.11", "0.0.80", "0.0.81", "0.0.82", "0.4.0", "0.5.0", "1.0.0", "1.0.1", "1.0.2", "1.1.0", "1.4.0", "1.6.0", "1.8.0", "3.0.0", "3.0.1", "3.3.0", "3.5.0", "4.0.0", "4.0.1"), "FHIR Version this StructureDefinition targets."),
  mapping: many(StructureDefinitionMapping),
  kind: required(one(listedCode("primitive-type", "complex-type", "resource", "logical"), "Defines the kind of structure that this definition is describing.")),
  abstract: required(one(boolean, "Whether the structure is abstract.")),
  context: many(StructureDefinitionContext),
  contextInvariant: many(string, "FHIRPath invariants - when the extension can be used."),
  type: required(one(uri, "Type defined or constrained by this structure.")),
  baseDefinition: one(canonical, "Definition that this type is constrained/specialized from. Refers to: StructureDefinition."),
  derivation: one(listedCode("specialization", "constraint"), "How the type relates to the baseDefinition."),
  snapshot: one(StructureDefinitionSnapshot),
  differential: one(StructureDefinitionDifferential),
}));

