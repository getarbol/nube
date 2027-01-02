// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, canonical, choice, code, date, dateTime, decimal, id, instant, integer, itself, listedCode, many, markdown, oid, one, positiveInt, required, string, time, unsignedInt, uri, url, uuid } from '../fields';
import { domainResource } from '../resource';
import { Address, Annotation, Attachment, CodeableConcept, Coding, ContactDetail, ContactPoint, Contributor, DataRequirement, Dosage, Expression, HumanName, Identifier, Meta, Money, ParameterDefinition, Period, Quantity, Range, Ratio, Reference, RelatedArtifact, SampledData, Signature, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** Structure Definition used by this map. */
export type StructureMapStructure = R4.StructureMapStructure;
export const StructureMapStructure: FhirSchema<StructureMapStructure> = backbone("StructureMapStructure", "Structure Definition used by this map.", () => ({
  url: required(one(canonical, "Canonical reference to structure definition. Refers to: StructureDefinition.")),
  mode: required(one(listedCode("source", "queried", "target", "produced"), "How the referenced structure is used in this mapping.")),
  alias: one(string, "Name for type in this map."),
  documentation: one(string, "Documentation on use of structure."),
}));

/** Named instance provided when invoking the map. */
export type StructureMapGroupInput = R4.StructureMapGroupInput;
export const StructureMapGroupInput: FhirSchema<StructureMapGroupInput> = backbone("StructureMapGroupInput", "Named instance provided when invoking the map.", () => ({
  name: required(one(id, "Name for this instance of data.")),
  type: one(string, "Type for this instance of data."),
  mode: required(one(listedCode("source", "target"), "Mode for this instance of data.")),
  documentation: one(string, "Documentation for this instance of data."),
}));

/** Source inputs to the mapping. */
export type StructureMapGroupRuleSource = R4.StructureMapGroupRuleSource;
export const StructureMapGroupRuleSource: FhirSchema<StructureMapGroupRuleSource> = backbone("StructureMapGroupRuleSource", "Source inputs to the mapping.", () => ({
  context: required(one(id, "Type or variable this rule applies to.")),
  min: one(integer, "Specified minimum cardinality."),
  max: one(string, "Specified maximum cardinality (number or *)."),
  type: one(string, "Rule only applies if source has this type."),
  defaultValue: choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Default value if no value exists."),
  element: one(string, "Optional field for this source."),
  listMode: one(listedCode("first", "not_first", "last", "not_last", "only_one"), "How to handle the list mode for this element."),
  variable: one(id, "Named context for field, if a field is specified."),
  condition: one(string, "FHIRPath expression - must be true or the rule does not apply."),
  check: one(string, "FHIRPath expression - must be true or the mapping engine throws an error instead of completing."),
  logMessage: one(string, "Message to put in log if source exists (FHIRPath)."),
}));

/** Parameters to the transform. */
export type StructureMapGroupRuleTargetParameter = R4.StructureMapGroupRuleTargetParameter;
export const StructureMapGroupRuleTargetParameter: FhirSchema<StructureMapGroupRuleTargetParameter> = backbone("StructureMapGroupRuleTargetParameter", "Parameters to the transform.", () => ({
  value: required(choice({ id, string, boolean, integer, decimal }, "Parameter value - variable or literal.")),
}));

/** Content to create because of this mapping rule. */
export type StructureMapGroupRuleTarget = R4.StructureMapGroupRuleTarget;
export const StructureMapGroupRuleTarget: FhirSchema<StructureMapGroupRuleTarget> = backbone("StructureMapGroupRuleTarget", "Content to create because of this mapping rule.", () => ({
  context: one(id, "Type or variable this rule applies to."),
  contextType: one(listedCode("type", "variable"), "How to interpret the context."),
  element: one(string, "Field to create in the context."),
  variable: one(id, "Named context for field, if desired, and a field is specified."),
  listMode: many(listedCode("first", "share", "last", "collate"), "If field is a list, how to manage the list."),
  listRuleId: one(id, "Internal rule reference for shared list items."),
  transform: one(listedCode("create", "copy", "truncate", "escape", "cast", "append", "translate", "reference", "dateOp", "uuid", "pointer", "evaluate", "cc", "c", "qty", "id", "cp"), "How the data is copied / created."),
  parameter: many(StructureMapGroupRuleTargetParameter),
}));

/** Which other rules to apply in the context of this rule. */
export type StructureMapGroupRuleDependent = R4.StructureMapGroupRuleDependent;
export const StructureMapGroupRuleDependent: FhirSchema<StructureMapGroupRuleDependent> = backbone("StructureMapGroupRuleDependent", "Which other rules to apply in the context of this rule.", () => ({
  name: required(one(id, "Name of a rule or group to apply.")),
  variable: required(many(string, "Variable to pass to the rule or group.")),
}));

/** Transform Rule from source to target. */
export type StructureMapGroupRule = R4.StructureMapGroupRule;
export const StructureMapGroupRule: FhirSchema<StructureMapGroupRule> = backbone("StructureMapGroupRule", "Transform Rule from source to target.", () => ({
  name: required(one(id, "Name of the rule for internal references.")),
  source: required(many(StructureMapGroupRuleSource)),
  target: many(StructureMapGroupRuleTarget),
  rule: many(itself("StructureMapGroupRule"), "Rules contained in this rule."),
  dependent: many(StructureMapGroupRuleDependent),
  documentation: one(string, "Documentation for this instance of data."),
}));

/** Named sections for reader convenience. */
export type StructureMapGroup = R4.StructureMapGroup;
export const StructureMapGroup: FhirSchema<StructureMapGroup> = backbone("StructureMapGroup", "Named sections for reader convenience.", () => ({
  name: required(one(id, "Human-readable label.")),
  extends: one(id, "Another group that this group adds rules to."),
  typeMode: required(one(listedCode("none", "types", "type-and-types"), "If this is the default rule set to apply for the source type or this combination of types.")),
  documentation: one(string, "Additional description/explanation for group."),
  input: required(many(StructureMapGroupInput)),
  rule: required(many(StructureMapGroupRule)),
}));

/** A Map of relationships between 2 structures that can be used to transform data. */
export type StructureMap = R4.StructureMap;
export const StructureMap: FhirSchema<StructureMap> = domainResource("StructureMap", "A Map of relationships between 2 structures that can be used to transform data.", () => ({
  url: required(one(uri, "Canonical identifier for this structure map, represented as a URI (globally unique).")),
  identifier: many(Identifier, "Additional identifier for the structure map."),
  version: one(string, "Business version of the structure map."),
  name: required(one(string, "Name for this structure map (computer friendly).")),
  title: one(string, "Name for this structure map (human friendly)."),
  status: required(one(listedCode("draft", "active", "retired", "unknown"), "The status of this structure map.")),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the structure map."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for structure map (if applicable)."),
  purpose: one(markdown, "Why this structure map is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  structure: many(StructureMapStructure),
  import: many(canonical, "Other maps used by this map (canonical URLs). Refers to: StructureMap."),
  group: required(many(StructureMapGroup)),
}));

