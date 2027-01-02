// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, canonical, choice, code, date, dateTime, decimal, id, instant, integer, itself, many, markdown, oid, one, positiveInt, required, string, time, unsignedInt, uri, url, uuid } from '../fields';
import { Resource, baseResource } from '../resource';
import { Address, Annotation, Attachment, CodeableConcept, Coding, ContactDetail, ContactPoint, Contributor, DataRequirement, Dosage, Expression, HumanName, Identifier, Meta, Money, ParameterDefinition, Period, Quantity, Range, Ratio, Reference, RelatedArtifact, SampledData, Signature, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** Operation Parameter. */
export type ParametersParameter = R4.ParametersParameter;
export const ParametersParameter: FhirSchema<ParametersParameter> = backbone("ParametersParameter", "Operation Parameter.", () => ({
  name: required(one(string, "Name from the definition.")),
  value: choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "If parameter is a data type."),
  resource: one(Resource, "If parameter is a whole resource."),
  part: many(itself("ParametersParameter"), "Named part of a multi-part parameter."),
}));

/** This resource is a non-persisted resource used to pass information into and back from an operation. */
export type Parameters = R4.Parameters;
export const Parameters: FhirSchema<Parameters> = baseResource("Parameters", "This resource is a non-persisted resource used to pass information into and back from an operation.", () => ({
  parameter: many(ParametersParameter),
}));

