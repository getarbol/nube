// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, itself, many, markdown, oid, one, positiveInt, string, time, unsignedInt, uri, url, uuid } from '../fields';
import { Resource, baseResource } from '../resource';
import { Address, Annotation, Attachment, CodeableConcept, Coding, ContactDetail, ContactPoint, Contributor, DataRequirement, Dosage, Expression, HumanName, Identifier, Meta, Money, ParameterDefinition, Period, Quantity, Range, Ratio, Reference, RelatedArtifact, SampledData, Signature, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** Operation Parameter. */
export type ParametersParameter = R4.ParametersParameter;
export const ParametersParameter: FhirSchema<ParametersParameter> = backbone("ParametersParameter", "Operation Parameter.", () => ({
  name: one(string, "Name from the definition."),
  valueBase64Binary: one(base64Binary, "If parameter is a data type."),
  valueBoolean: one(boolean, "If parameter is a data type."),
  valueCanonical: one(canonical, "If parameter is a data type."),
  valueCode: one(code, "If parameter is a data type."),
  valueDate: one(date, "If parameter is a data type."),
  valueDateTime: one(dateTime, "If parameter is a data type."),
  valueDecimal: one(decimal, "If parameter is a data type."),
  valueId: one(id, "If parameter is a data type."),
  valueInstant: one(instant, "If parameter is a data type."),
  valueInteger: one(integer, "If parameter is a data type."),
  valueMarkdown: one(markdown, "If parameter is a data type."),
  valueOid: one(oid, "If parameter is a data type."),
  valuePositiveInt: one(positiveInt, "If parameter is a data type."),
  valueString: one(string, "If parameter is a data type."),
  valueTime: one(time, "If parameter is a data type."),
  valueUnsignedInt: one(unsignedInt, "If parameter is a data type."),
  valueUri: one(uri, "If parameter is a data type."),
  valueUrl: one(url, "If parameter is a data type."),
  valueUuid: one(uuid, "If parameter is a data type."),
  valueAddress: one(Address, "If parameter is a data type."),
  valueAge: one(Quantity, "If parameter is a data type."),
  valueAnnotation: one(Annotation, "If parameter is a data type."),
  valueAttachment: one(Attachment, "If parameter is a data type."),
  valueCodeableConcept: one(CodeableConcept, "If parameter is a data type."),
  valueCoding: one(Coding, "If parameter is a data type."),
  valueContactPoint: one(ContactPoint, "If parameter is a data type."),
  valueCount: one(Quantity, "If parameter is a data type."),
  valueDistance: one(Quantity, "If parameter is a data type."),
  valueDuration: one(Quantity, "If parameter is a data type."),
  valueHumanName: one(HumanName, "If parameter is a data type."),
  valueIdentifier: one(Identifier, "If parameter is a data type."),
  valueMoney: one(Money, "If parameter is a data type."),
  valuePeriod: one(Period, "If parameter is a data type."),
  valueQuantity: one(Quantity, "If parameter is a data type."),
  valueRange: one(Range, "If parameter is a data type."),
  valueRatio: one(Ratio, "If parameter is a data type."),
  valueReference: one(Reference, "If parameter is a data type."),
  valueSampledData: one(SampledData, "If parameter is a data type."),
  valueSignature: one(Signature, "If parameter is a data type."),
  valueTiming: one(Timing, "If parameter is a data type."),
  valueContactDetail: one(ContactDetail, "If parameter is a data type."),
  valueContributor: one(Contributor, "If parameter is a data type."),
  valueDataRequirement: one(DataRequirement, "If parameter is a data type."),
  valueExpression: one(Expression, "If parameter is a data type."),
  valueParameterDefinition: one(ParameterDefinition, "If parameter is a data type."),
  valueRelatedArtifact: one(RelatedArtifact, "If parameter is a data type."),
  valueTriggerDefinition: one(TriggerDefinition, "If parameter is a data type."),
  valueUsageContext: one(UsageContext, "If parameter is a data type."),
  valueDosage: one(Dosage, "If parameter is a data type."),
  valueMeta: one(Meta, "If parameter is a data type."),
  resource: one(Resource, "If parameter is a whole resource."),
  part: many(itself("ParametersParameter"), "Named part of a multi-part parameter."),
}), { required: ["name"], choices: { "value[x]": ["valueBase64Binary", "valueBoolean", "valueCanonical", "valueCode", "valueDate", "valueDateTime", "valueDecimal", "valueId", "valueInstant", "valueInteger", "valueMarkdown", "valueOid", "valuePositiveInt", "valueString", "valueTime", "valueUnsignedInt", "valueUri", "valueUrl", "valueUuid", "valueAddress", "valueAge", "valueAnnotation", "valueAttachment", "valueCodeableConcept", "valueCoding", "valueContactPoint", "valueCount", "valueDistance", "valueDuration", "valueHumanName", "valueIdentifier", "valueMoney", "valuePeriod", "valueQuantity", "valueRange", "valueRatio", "valueReference", "valueSampledData", "valueSignature", "valueTiming", "valueContactDetail", "valueContributor", "valueDataRequirement", "valueExpression", "valueParameterDefinition", "valueRelatedArtifact", "valueTriggerDefinition", "valueUsageContext", "valueDosage", "valueMeta"] } });

/** This resource is a non-persisted resource used to pass information into and back from an operation. */
export type Parameters = R4.Parameters;
export const Parameters: FhirSchema<Parameters> = baseResource("Parameters", "This resource is a non-persisted resource used to pass information into and back from an operation.", () => ({
  parameter: many(ParametersParameter, "Operation Parameter."),
}));

