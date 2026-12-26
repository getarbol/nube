// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, itself, many, markdown, oid, one, oneOf, positiveInt, string, time, unsignedInt, uri, url, uuid } from '../fields';
import { domainResource } from '../resource';
import { Address, Annotation, Attachment, CodeableConcept, Coding, ContactDetail, ContactPoint, Contributor, DataRequirement, Dosage, Expression, HumanName, Identifier, Meta, Money, ParameterDefinition, Period, Quantity, Range, Ratio, Reference, RelatedArtifact, SampledData, Signature, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** Structure Definition used by this map. */
export type StructureMapStructure = R4.StructureMapStructure;
export const StructureMapStructure: FhirSchema<StructureMapStructure> = backbone("StructureMapStructure", "Structure Definition used by this map.", () => ({
  url: one(canonical, "Canonical reference to structure definition. Refers to: StructureDefinition."),
  mode: one(oneOf("source", "queried", "target", "produced"), "How the referenced structure is used in this mapping."),
  alias: one(string, "Name for type in this map."),
  documentation: one(string, "Documentation on use of structure."),
}), { required: ["url", "mode"] });

/** Named instance provided when invoking the map. */
export type StructureMapGroupInput = R4.StructureMapGroupInput;
export const StructureMapGroupInput: FhirSchema<StructureMapGroupInput> = backbone("StructureMapGroupInput", "Named instance provided when invoking the map.", () => ({
  name: one(id, "Name for this instance of data."),
  type: one(string, "Type for this instance of data."),
  mode: one(oneOf("source", "target"), "Mode for this instance of data."),
  documentation: one(string, "Documentation for this instance of data."),
}), { required: ["name", "mode"] });

/** Source inputs to the mapping. */
export type StructureMapGroupRuleSource = R4.StructureMapGroupRuleSource;
export const StructureMapGroupRuleSource: FhirSchema<StructureMapGroupRuleSource> = backbone("StructureMapGroupRuleSource", "Source inputs to the mapping.", () => ({
  context: one(id, "Type or variable this rule applies to."),
  min: one(integer, "Specified minimum cardinality."),
  max: one(string, "Specified maximum cardinality (number or *)."),
  type: one(string, "Rule only applies if source has this type."),
  defaultValueBase64Binary: one(base64Binary, "Default value if no value exists."),
  defaultValueBoolean: one(boolean, "Default value if no value exists."),
  defaultValueCanonical: one(canonical, "Default value if no value exists."),
  defaultValueCode: one(code, "Default value if no value exists."),
  defaultValueDate: one(date, "Default value if no value exists."),
  defaultValueDateTime: one(dateTime, "Default value if no value exists."),
  defaultValueDecimal: one(decimal, "Default value if no value exists."),
  defaultValueId: one(id, "Default value if no value exists."),
  defaultValueInstant: one(instant, "Default value if no value exists."),
  defaultValueInteger: one(integer, "Default value if no value exists."),
  defaultValueMarkdown: one(markdown, "Default value if no value exists."),
  defaultValueOid: one(oid, "Default value if no value exists."),
  defaultValuePositiveInt: one(positiveInt, "Default value if no value exists."),
  defaultValueString: one(string, "Default value if no value exists."),
  defaultValueTime: one(time, "Default value if no value exists."),
  defaultValueUnsignedInt: one(unsignedInt, "Default value if no value exists."),
  defaultValueUri: one(uri, "Default value if no value exists."),
  defaultValueUrl: one(url, "Default value if no value exists."),
  defaultValueUuid: one(uuid, "Default value if no value exists."),
  defaultValueAddress: one(Address, "Default value if no value exists."),
  defaultValueAge: one(Quantity, "Default value if no value exists."),
  defaultValueAnnotation: one(Annotation, "Default value if no value exists."),
  defaultValueAttachment: one(Attachment, "Default value if no value exists."),
  defaultValueCodeableConcept: one(CodeableConcept, "Default value if no value exists."),
  defaultValueCoding: one(Coding, "Default value if no value exists."),
  defaultValueContactPoint: one(ContactPoint, "Default value if no value exists."),
  defaultValueCount: one(Quantity, "Default value if no value exists."),
  defaultValueDistance: one(Quantity, "Default value if no value exists."),
  defaultValueDuration: one(Quantity, "Default value if no value exists."),
  defaultValueHumanName: one(HumanName, "Default value if no value exists."),
  defaultValueIdentifier: one(Identifier, "Default value if no value exists."),
  defaultValueMoney: one(Money, "Default value if no value exists."),
  defaultValuePeriod: one(Period, "Default value if no value exists."),
  defaultValueQuantity: one(Quantity, "Default value if no value exists."),
  defaultValueRange: one(Range, "Default value if no value exists."),
  defaultValueRatio: one(Ratio, "Default value if no value exists."),
  defaultValueReference: one(Reference, "Default value if no value exists."),
  defaultValueSampledData: one(SampledData, "Default value if no value exists."),
  defaultValueSignature: one(Signature, "Default value if no value exists."),
  defaultValueTiming: one(Timing, "Default value if no value exists."),
  defaultValueContactDetail: one(ContactDetail, "Default value if no value exists."),
  defaultValueContributor: one(Contributor, "Default value if no value exists."),
  defaultValueDataRequirement: one(DataRequirement, "Default value if no value exists."),
  defaultValueExpression: one(Expression, "Default value if no value exists."),
  defaultValueParameterDefinition: one(ParameterDefinition, "Default value if no value exists."),
  defaultValueRelatedArtifact: one(RelatedArtifact, "Default value if no value exists."),
  defaultValueTriggerDefinition: one(TriggerDefinition, "Default value if no value exists."),
  defaultValueUsageContext: one(UsageContext, "Default value if no value exists."),
  defaultValueDosage: one(Dosage, "Default value if no value exists."),
  defaultValueMeta: one(Meta, "Default value if no value exists."),
  element: one(string, "Optional field for this source."),
  listMode: one(oneOf("first", "not_first", "last", "not_last", "only_one"), "How to handle the list mode for this element."),
  variable: one(id, "Named context for field, if a field is specified."),
  condition: one(string, "FHIRPath expression - must be true or the rule does not apply."),
  check: one(string, "FHIRPath expression - must be true or the mapping engine throws an error instead of completing."),
  logMessage: one(string, "Message to put in log if source exists (FHIRPath)."),
}), { required: ["context"], choices: { "defaultValue[x]": ["defaultValueBase64Binary", "defaultValueBoolean", "defaultValueCanonical", "defaultValueCode", "defaultValueDate", "defaultValueDateTime", "defaultValueDecimal", "defaultValueId", "defaultValueInstant", "defaultValueInteger", "defaultValueMarkdown", "defaultValueOid", "defaultValuePositiveInt", "defaultValueString", "defaultValueTime", "defaultValueUnsignedInt", "defaultValueUri", "defaultValueUrl", "defaultValueUuid", "defaultValueAddress", "defaultValueAge", "defaultValueAnnotation", "defaultValueAttachment", "defaultValueCodeableConcept", "defaultValueCoding", "defaultValueContactPoint", "defaultValueCount", "defaultValueDistance", "defaultValueDuration", "defaultValueHumanName", "defaultValueIdentifier", "defaultValueMoney", "defaultValuePeriod", "defaultValueQuantity", "defaultValueRange", "defaultValueRatio", "defaultValueReference", "defaultValueSampledData", "defaultValueSignature", "defaultValueTiming", "defaultValueContactDetail", "defaultValueContributor", "defaultValueDataRequirement", "defaultValueExpression", "defaultValueParameterDefinition", "defaultValueRelatedArtifact", "defaultValueTriggerDefinition", "defaultValueUsageContext", "defaultValueDosage", "defaultValueMeta"] } });

/** Parameters to the transform. */
export type StructureMapGroupRuleTargetParameter = R4.StructureMapGroupRuleTargetParameter;
export const StructureMapGroupRuleTargetParameter: FhirSchema<StructureMapGroupRuleTargetParameter> = backbone("StructureMapGroupRuleTargetParameter", "Parameters to the transform.", () => ({
  valueId: one(id, "Parameter value - variable or literal."),
  valueString: one(string, "Parameter value - variable or literal."),
  valueBoolean: one(boolean, "Parameter value - variable or literal."),
  valueInteger: one(integer, "Parameter value - variable or literal."),
  valueDecimal: one(decimal, "Parameter value - variable or literal."),
}), { requiredChoices: { "value[x]": ["valueId", "valueString", "valueBoolean", "valueInteger", "valueDecimal"] } });

/** Content to create because of this mapping rule. */
export type StructureMapGroupRuleTarget = R4.StructureMapGroupRuleTarget;
export const StructureMapGroupRuleTarget: FhirSchema<StructureMapGroupRuleTarget> = backbone("StructureMapGroupRuleTarget", "Content to create because of this mapping rule.", () => ({
  context: one(id, "Type or variable this rule applies to."),
  contextType: one(oneOf("type", "variable"), "How to interpret the context."),
  element: one(string, "Field to create in the context."),
  variable: one(id, "Named context for field, if desired, and a field is specified."),
  listMode: many(oneOf("first", "share", "last", "collate"), "If field is a list, how to manage the list."),
  listRuleId: one(id, "Internal rule reference for shared list items."),
  transform: one(oneOf("create", "copy", "truncate", "escape", "cast", "append", "translate", "reference", "dateOp", "uuid", "pointer", "evaluate", "cc", "c", "qty", "id", "cp"), "How the data is copied / created."),
  parameter: many(StructureMapGroupRuleTargetParameter, "Parameters to the transform."),
}));

/** Which other rules to apply in the context of this rule. */
export type StructureMapGroupRuleDependent = R4.StructureMapGroupRuleDependent;
export const StructureMapGroupRuleDependent: FhirSchema<StructureMapGroupRuleDependent> = backbone("StructureMapGroupRuleDependent", "Which other rules to apply in the context of this rule.", () => ({
  name: one(id, "Name of a rule or group to apply."),
  variable: many(string, "Variable to pass to the rule or group."),
}), { required: ["name", "variable"] });

/** Transform Rule from source to target. */
export type StructureMapGroupRule = R4.StructureMapGroupRule;
export const StructureMapGroupRule: FhirSchema<StructureMapGroupRule> = backbone("StructureMapGroupRule", "Transform Rule from source to target.", () => ({
  name: one(id, "Name of the rule for internal references."),
  source: many(StructureMapGroupRuleSource, "Source inputs to the mapping."),
  target: many(StructureMapGroupRuleTarget, "Content to create because of this mapping rule."),
  rule: many(itself("StructureMapGroupRule"), "Rules contained in this rule."),
  dependent: many(StructureMapGroupRuleDependent, "Which other rules to apply in the context of this rule."),
  documentation: one(string, "Documentation for this instance of data."),
}), { required: ["name", "source"] });

/** Named sections for reader convenience. */
export type StructureMapGroup = R4.StructureMapGroup;
export const StructureMapGroup: FhirSchema<StructureMapGroup> = backbone("StructureMapGroup", "Named sections for reader convenience.", () => ({
  name: one(id, "Human-readable label."),
  extends: one(id, "Another group that this group adds rules to."),
  typeMode: one(oneOf("none", "types", "type-and-types"), "If this is the default rule set to apply for the source type or this combination of types."),
  documentation: one(string, "Additional description/explanation for group."),
  input: many(StructureMapGroupInput, "Named instance provided when invoking the map."),
  rule: many(StructureMapGroupRule, "Transform Rule from source to target."),
}), { required: ["name", "typeMode", "input", "rule"] });

/** A Map of relationships between 2 structures that can be used to transform data. */
export type StructureMap = R4.StructureMap;
export const StructureMap: FhirSchema<StructureMap> = domainResource("StructureMap", "A Map of relationships between 2 structures that can be used to transform data.", () => ({
  url: one(uri, "Canonical identifier for this structure map, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the structure map."),
  version: one(string, "Business version of the structure map."),
  name: one(string, "Name for this structure map (computer friendly)."),
  title: one(string, "Name for this structure map (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this structure map."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the structure map."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for structure map (if applicable)."),
  purpose: one(markdown, "Why this structure map is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  structure: many(StructureMapStructure, "Structure Definition used by this map."),
  import: many(canonical, "Other maps used by this map (canonical URLs). Refers to: StructureMap."),
  group: many(StructureMapGroup, "Named sections for reader convenience."),
}), { required: ["url", "name", "status", "group"] });

