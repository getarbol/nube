// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  base64Binary,
  boolean,
  canonical,
  code,
  date,
  dateTime,
  decimal,
  id,
  instant,
  integer,
  itself,
  many,
  markdown,
  oid,
  one,
  positiveInt,
  string,
  time,
  unsignedInt,
  uri,
  url,
  uuid,
} from '../fields';
import { Resource, baseResource } from '../resource';
import type { BaseResource } from '../resource';
import {
  Address,
  Annotation,
  Attachment,
  CodeableConcept,
  Coding,
  ContactDetail,
  ContactPoint,
  Contributor,
  DataRequirement,
  Dosage,
  Expression,
  HumanName,
  Identifier,
  Meta,
  Money,
  ParameterDefinition,
  Period,
  Quantity,
  Range,
  Ratio,
  Reference,
  RelatedArtifact,
  SampledData,
  Signature,
  Timing,
  TriggerDefinition,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';
import type { Resource as AnyResource } from './index';

/** Operation Parameter. */
export interface ParametersParameter extends BackboneElement {
  /** Name from the definition. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** If parameter is a data type. */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
  /** If parameter is a data type. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** If parameter is a data type. */
  valueCanonical?: string;
  /** The id and the extensions of valueCanonical. */
  _valueCanonical?: Element;
  /** If parameter is a data type. */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** If parameter is a data type. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** If parameter is a data type. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** If parameter is a data type. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** If parameter is a data type. */
  valueId?: string;
  /** The id and the extensions of valueId. */
  _valueId?: Element;
  /** If parameter is a data type. */
  valueInstant?: string;
  /** The id and the extensions of valueInstant. */
  _valueInstant?: Element;
  /** If parameter is a data type. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** If parameter is a data type. */
  valueMarkdown?: string;
  /** The id and the extensions of valueMarkdown. */
  _valueMarkdown?: Element;
  /** If parameter is a data type. */
  valueOid?: string;
  /** The id and the extensions of valueOid. */
  _valueOid?: Element;
  /** If parameter is a data type. */
  valuePositiveInt?: number;
  /** The id and the extensions of valuePositiveInt. */
  _valuePositiveInt?: Element;
  /** If parameter is a data type. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** If parameter is a data type. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** If parameter is a data type. */
  valueUnsignedInt?: number;
  /** The id and the extensions of valueUnsignedInt. */
  _valueUnsignedInt?: Element;
  /** If parameter is a data type. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** If parameter is a data type. */
  valueUrl?: string;
  /** The id and the extensions of valueUrl. */
  _valueUrl?: Element;
  /** If parameter is a data type. */
  valueUuid?: string;
  /** The id and the extensions of valueUuid. */
  _valueUuid?: Element;
  /** If parameter is a data type. */
  valueAddress?: Address;
  /** If parameter is a data type. */
  valueAge?: Quantity;
  /** If parameter is a data type. */
  valueAnnotation?: Annotation;
  /** If parameter is a data type. */
  valueAttachment?: Attachment;
  /** If parameter is a data type. */
  valueCodeableConcept?: CodeableConcept;
  /** If parameter is a data type. */
  valueCoding?: Coding;
  /** If parameter is a data type. */
  valueContactPoint?: ContactPoint;
  /** If parameter is a data type. */
  valueCount?: Quantity;
  /** If parameter is a data type. */
  valueDistance?: Quantity;
  /** If parameter is a data type. */
  valueDuration?: Quantity;
  /** If parameter is a data type. */
  valueHumanName?: HumanName;
  /** If parameter is a data type. */
  valueIdentifier?: Identifier;
  /** If parameter is a data type. */
  valueMoney?: Money;
  /** If parameter is a data type. */
  valuePeriod?: Period;
  /** If parameter is a data type. */
  valueQuantity?: Quantity;
  /** If parameter is a data type. */
  valueRange?: Range;
  /** If parameter is a data type. */
  valueRatio?: Ratio;
  /** If parameter is a data type. */
  valueReference?: Reference;
  /** If parameter is a data type. */
  valueSampledData?: SampledData;
  /** If parameter is a data type. */
  valueSignature?: Signature;
  /** If parameter is a data type. */
  valueTiming?: Timing;
  /** If parameter is a data type. */
  valueContactDetail?: ContactDetail;
  /** If parameter is a data type. */
  valueContributor?: Contributor;
  /** If parameter is a data type. */
  valueDataRequirement?: DataRequirement;
  /** If parameter is a data type. */
  valueExpression?: Expression;
  /** If parameter is a data type. */
  valueParameterDefinition?: ParameterDefinition;
  /** If parameter is a data type. */
  valueRelatedArtifact?: RelatedArtifact;
  /** If parameter is a data type. */
  valueTriggerDefinition?: TriggerDefinition;
  /** If parameter is a data type. */
  valueUsageContext?: UsageContext;
  /** If parameter is a data type. */
  valueDosage?: Dosage;
  /** If parameter is a data type. */
  valueMeta?: Meta;
  /** If parameter is a whole resource. */
  resource?: AnyResource;
  /** Named part of a multi-part parameter. */
  part?: ParametersParameter[];
}
/** Operation Parameter. */
export const ParametersParameter: FhirSchema<ParametersParameter> = backbone(
  'ParametersParameter',
  'Operation Parameter.',
  () => ({
    name: one(string, 'Name from the definition.'),
    valueBase64Binary: one(base64Binary, 'If parameter is a data type.'),
    valueBoolean: one(boolean, 'If parameter is a data type.'),
    valueCanonical: one(canonical, 'If parameter is a data type.'),
    valueCode: one(code, 'If parameter is a data type.'),
    valueDate: one(date, 'If parameter is a data type.'),
    valueDateTime: one(dateTime, 'If parameter is a data type.'),
    valueDecimal: one(decimal, 'If parameter is a data type.'),
    valueId: one(id, 'If parameter is a data type.'),
    valueInstant: one(instant, 'If parameter is a data type.'),
    valueInteger: one(integer, 'If parameter is a data type.'),
    valueMarkdown: one(markdown, 'If parameter is a data type.'),
    valueOid: one(oid, 'If parameter is a data type.'),
    valuePositiveInt: one(positiveInt, 'If parameter is a data type.'),
    valueString: one(string, 'If parameter is a data type.'),
    valueTime: one(time, 'If parameter is a data type.'),
    valueUnsignedInt: one(unsignedInt, 'If parameter is a data type.'),
    valueUri: one(uri, 'If parameter is a data type.'),
    valueUrl: one(url, 'If parameter is a data type.'),
    valueUuid: one(uuid, 'If parameter is a data type.'),
    valueAddress: one(Address, 'If parameter is a data type.'),
    valueAge: one(Quantity, 'If parameter is a data type.'),
    valueAnnotation: one(Annotation, 'If parameter is a data type.'),
    valueAttachment: one(Attachment, 'If parameter is a data type.'),
    valueCodeableConcept: one(CodeableConcept, 'If parameter is a data type.'),
    valueCoding: one(Coding, 'If parameter is a data type.'),
    valueContactPoint: one(ContactPoint, 'If parameter is a data type.'),
    valueCount: one(Quantity, 'If parameter is a data type.'),
    valueDistance: one(Quantity, 'If parameter is a data type.'),
    valueDuration: one(Quantity, 'If parameter is a data type.'),
    valueHumanName: one(HumanName, 'If parameter is a data type.'),
    valueIdentifier: one(Identifier, 'If parameter is a data type.'),
    valueMoney: one(Money, 'If parameter is a data type.'),
    valuePeriod: one(Period, 'If parameter is a data type.'),
    valueQuantity: one(Quantity, 'If parameter is a data type.'),
    valueRange: one(Range, 'If parameter is a data type.'),
    valueRatio: one(Ratio, 'If parameter is a data type.'),
    valueReference: one(Reference, 'If parameter is a data type.'),
    valueSampledData: one(SampledData, 'If parameter is a data type.'),
    valueSignature: one(Signature, 'If parameter is a data type.'),
    valueTiming: one(Timing, 'If parameter is a data type.'),
    valueContactDetail: one(ContactDetail, 'If parameter is a data type.'),
    valueContributor: one(Contributor, 'If parameter is a data type.'),
    valueDataRequirement: one(DataRequirement, 'If parameter is a data type.'),
    valueExpression: one(Expression, 'If parameter is a data type.'),
    valueParameterDefinition: one(ParameterDefinition, 'If parameter is a data type.'),
    valueRelatedArtifact: one(RelatedArtifact, 'If parameter is a data type.'),
    valueTriggerDefinition: one(TriggerDefinition, 'If parameter is a data type.'),
    valueUsageContext: one(UsageContext, 'If parameter is a data type.'),
    valueDosage: one(Dosage, 'If parameter is a data type.'),
    valueMeta: one(Meta, 'If parameter is a data type.'),
    resource: one(Resource, 'If parameter is a whole resource.'),
    part: many(itself('ParametersParameter'), 'Named part of a multi-part parameter.'),
  }),
  {
    required: ['name'],
    choices: {
      'value[x]': [
        'valueBase64Binary',
        'valueBoolean',
        'valueCanonical',
        'valueCode',
        'valueDate',
        'valueDateTime',
        'valueDecimal',
        'valueId',
        'valueInstant',
        'valueInteger',
        'valueMarkdown',
        'valueOid',
        'valuePositiveInt',
        'valueString',
        'valueTime',
        'valueUnsignedInt',
        'valueUri',
        'valueUrl',
        'valueUuid',
        'valueAddress',
        'valueAge',
        'valueAnnotation',
        'valueAttachment',
        'valueCodeableConcept',
        'valueCoding',
        'valueContactPoint',
        'valueCount',
        'valueDistance',
        'valueDuration',
        'valueHumanName',
        'valueIdentifier',
        'valueMoney',
        'valuePeriod',
        'valueQuantity',
        'valueRange',
        'valueRatio',
        'valueReference',
        'valueSampledData',
        'valueSignature',
        'valueTiming',
        'valueContactDetail',
        'valueContributor',
        'valueDataRequirement',
        'valueExpression',
        'valueParameterDefinition',
        'valueRelatedArtifact',
        'valueTriggerDefinition',
        'valueUsageContext',
        'valueDosage',
        'valueMeta',
      ],
    },
  }
);

/** This resource is a non-persisted resource used to pass information into and back from an operation. */
export interface Parameters extends BaseResource {
  /** Which resource it is. */
  resourceType: 'Parameters';
  /** Operation Parameter. */
  parameter?: ParametersParameter[];
}
/** This resource is a non-persisted resource used to pass information into and back from an operation. */
export const Parameters: FhirSchema<Parameters> = baseResource(
  'Parameters',
  'This resource is a non-persisted resource used to pass information into and back from an operation.',
  () => ({
    parameter: many(ParametersParameter, 'Operation Parameter.'),
  })
);
