// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { TSchema } from 'typebox';

import { base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid } from '../fields';

/** The fields of a value of a primitive type, each with the schema of that type. */
export const PRIMITIVE_VALUES: Readonly<Record<string, TSchema>> = {
  valueBase64Binary: base64Binary, valueBoolean: boolean, valueCanonical: canonical, valueCode: code, valueDate: date, valueDateTime: dateTime, valueDecimal: decimal, valueId: id, valueInstant: instant, valueInteger: integer, valueMarkdown: markdown, valueOid: oid, valuePositiveInt: positiveInt, valueString: string, valueTime: time, valueUnsignedInt: unsignedInt, valueUri: uri, valueUrl: url, valueUuid: uuid,
};
/** The fields of a value of any other type. */
export const VALUES: ReadonlySet<string> = new Set(["valueAddress", "valueAge", "valueAnnotation", "valueAttachment", "valueCodeableConcept", "valueCoding", "valueContactPoint", "valueCount", "valueDistance", "valueDuration", "valueHumanName", "valueIdentifier", "valueMoney", "valuePeriod", "valueQuantity", "valueRange", "valueRatio", "valueReference", "valueSampledData", "valueSignature", "valueTiming", "valueContactDetail", "valueContributor", "valueDataRequirement", "valueExpression", "valueParameterDefinition", "valueRelatedArtifact", "valueTriggerDefinition", "valueUsageContext", "valueDosage", "valueMeta"]);
