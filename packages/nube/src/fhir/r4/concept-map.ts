// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Identifier, UsageContext } from './datatypes';

/** Other elements required for this mapping (from context). */
export type ConceptMapGroupElementTargetDependsOn = R4.ConceptMapGroupElementTargetDependsOn;
export const ConceptMapGroupElementTargetDependsOn: FhirSchema<ConceptMapGroupElementTargetDependsOn> = backbone("ConceptMapGroupElementTargetDependsOn", "Other elements required for this mapping (from context).", () => ({
  property: one(uri, "Reference to property mapping depends on."),
  system: one(canonical, "Code System (if necessary). Refers to: CodeSystem."),
  value: one(string, "Value of the referenced element."),
  display: one(string, "Display for the code (if value is a code)."),
}), { required: ["property", "value"] });

/** Concept in target system for element. */
export type ConceptMapGroupElementTarget = R4.ConceptMapGroupElementTarget;
export const ConceptMapGroupElementTarget: FhirSchema<ConceptMapGroupElementTarget> = backbone("ConceptMapGroupElementTarget", "Concept in target system for element.", () => ({
  code: one(code, "Code that identifies the target element."),
  display: one(string, "Display for the code."),
  equivalence: one(oneOf("relatedto", "equivalent", "equal", "wider", "subsumes", "narrower", "specializes", "inexact", "unmatched", "disjoint"), "The equivalence between the source and target concepts (counting for the dependencies and products)."),
  comment: one(string, "Description of status/issues in mapping."),
  dependsOn: many(ConceptMapGroupElementTargetDependsOn, "Other elements required for this mapping (from context)."),
  product: many(ConceptMapGroupElementTargetDependsOn, "Other concepts that this mapping also produces."),
}), { required: ["equivalence"] });

/** Mappings for a concept from the source set. */
export type ConceptMapGroupElement = R4.ConceptMapGroupElement;
export const ConceptMapGroupElement: FhirSchema<ConceptMapGroupElement> = backbone("ConceptMapGroupElement", "Mappings for a concept from the source set.", () => ({
  code: one(code, "Identifies element being mapped."),
  display: one(string, "Display for the code."),
  target: many(ConceptMapGroupElementTarget, "Concept in target system for element."),
}));

/** What to do when there is no mapping for the source concept. */
export type ConceptMapGroupUnmapped = R4.ConceptMapGroupUnmapped;
export const ConceptMapGroupUnmapped: FhirSchema<ConceptMapGroupUnmapped> = backbone("ConceptMapGroupUnmapped", "What to do when there is no mapping for the source concept.", () => ({
  mode: one(oneOf("provided", "fixed", "other-map"), "Defines which action to take if there is no match for the source concept in the target system designated for the group."),
  code: one(code, "Fixed code when mode = fixed."),
  display: one(string, "Display for the code."),
  url: one(canonical, "canonical reference to an additional ConceptMap to use for mapping if the source concept is unmapped. Refers to: ConceptMap."),
}), { required: ["mode"] });

/** Same source and target systems. */
export type ConceptMapGroup = R4.ConceptMapGroup;
export const ConceptMapGroup: FhirSchema<ConceptMapGroup> = backbone("ConceptMapGroup", "Same source and target systems.", () => ({
  source: one(uri, "Source system where concepts to be mapped are defined."),
  sourceVersion: one(string, "Specific version of the code system."),
  target: one(uri, "Target system that the concepts are to be mapped to."),
  targetVersion: one(string, "Specific version of the code system."),
  element: many(ConceptMapGroupElement, "Mappings for a concept from the source set."),
  unmapped: one(ConceptMapGroupUnmapped, "What to do when there is no mapping for the source concept."),
}), { required: ["element"] });

/** A statement of relationships from one set of concepts to one or more other concepts - either concepts in code systems, or data element/data element concepts, or classes in class models. */
export type ConceptMap = R4.ConceptMap;
export const ConceptMap: FhirSchema<ConceptMap> = domainResource("ConceptMap", "A statement of relationships from one set of concepts to one or more other concepts - either concepts in code systems, or data element/data element concepts, or classes in class models.", () => ({
  url: one(uri, "Canonical identifier for this concept map, represented as a URI (globally unique)."),
  identifier: one(Identifier, "Additional identifier for the concept map."),
  version: one(string, "Business version of the concept map."),
  name: one(string, "Name for this concept map (computer friendly)."),
  title: one(string, "Name for this concept map (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this concept map."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the concept map."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for concept map (if applicable)."),
  purpose: one(markdown, "Why this concept map is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  sourceUri: one(uri, "The source value set that contains the concepts that are being mapped. Refers to: ValueSet."),
  sourceCanonical: one(canonical, "The source value set that contains the concepts that are being mapped. Refers to: ValueSet."),
  targetUri: one(uri, "The target value set which provides context for the mappings. Refers to: ValueSet."),
  targetCanonical: one(canonical, "The target value set which provides context for the mappings. Refers to: ValueSet."),
  group: many(ConceptMapGroup, "Same source and target systems."),
}), { required: ["status"], choices: { "source[x]": ["sourceUri", "sourceCanonical"], "target[x]": ["targetUri", "targetCanonical"] } });

