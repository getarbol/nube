// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { TSchema } from 'typebox';

import type { Element } from '../extension';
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
  markdown,
  oid,
  positiveInt,
  string,
  time,
  unsignedInt,
  uri,
  url,
  uuid,
} from '../fields';
import type {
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

/** What every element may say of itself. */
export interface BaseElement {
  /** Its id inside the resource. */
  id?: string;
  /** What an extension adds to it. */
  extension?: Extension[];
}
/** What every part of a resource may say of itself. */
export interface BackboneElement extends BaseElement {
  /** What an extension adds that changes what it means. Whoever does not know one must not use it. */
  modifierExtension?: Extension[];
}
/** Something FHIR has no field for: the URL that says what it is, and either its value or extensions of its own. */
export interface Extension extends BaseElement {
  /** The URL of its definition, which says what it means and of which type its value is. */
  url: string;
  /** Its value, of type base64Binary. */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
  /** Its value, of type boolean. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Its value, of type canonical. */
  valueCanonical?: string;
  /** The id and the extensions of valueCanonical. */
  _valueCanonical?: Element;
  /** Its value, of type code. */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** Its value, of type date. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Its value, of type dateTime. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Its value, of type decimal. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Its value, of type id. */
  valueId?: string;
  /** The id and the extensions of valueId. */
  _valueId?: Element;
  /** Its value, of type instant. */
  valueInstant?: string;
  /** The id and the extensions of valueInstant. */
  _valueInstant?: Element;
  /** Its value, of type integer. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Its value, of type markdown. */
  valueMarkdown?: string;
  /** The id and the extensions of valueMarkdown. */
  _valueMarkdown?: Element;
  /** Its value, of type oid. */
  valueOid?: string;
  /** The id and the extensions of valueOid. */
  _valueOid?: Element;
  /** Its value, of type positiveInt. */
  valuePositiveInt?: number;
  /** The id and the extensions of valuePositiveInt. */
  _valuePositiveInt?: Element;
  /** Its value, of type string. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Its value, of type time. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Its value, of type unsignedInt. */
  valueUnsignedInt?: number;
  /** The id and the extensions of valueUnsignedInt. */
  _valueUnsignedInt?: Element;
  /** Its value, of type uri. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Its value, of type url. */
  valueUrl?: string;
  /** The id and the extensions of valueUrl. */
  _valueUrl?: Element;
  /** Its value, of type uuid. */
  valueUuid?: string;
  /** The id and the extensions of valueUuid. */
  _valueUuid?: Element;
  /** Its value, of type Address. */
  valueAddress?: Address;
  /** Its value, of type Age. */
  valueAge?: Quantity;
  /** Its value, of type Annotation. */
  valueAnnotation?: Annotation;
  /** Its value, of type Attachment. */
  valueAttachment?: Attachment;
  /** Its value, of type CodeableConcept. */
  valueCodeableConcept?: CodeableConcept;
  /** Its value, of type Coding. */
  valueCoding?: Coding;
  /** Its value, of type ContactPoint. */
  valueContactPoint?: ContactPoint;
  /** Its value, of type Count. */
  valueCount?: Quantity;
  /** Its value, of type Distance. */
  valueDistance?: Quantity;
  /** Its value, of type Duration. */
  valueDuration?: Quantity;
  /** Its value, of type HumanName. */
  valueHumanName?: HumanName;
  /** Its value, of type Identifier. */
  valueIdentifier?: Identifier;
  /** Its value, of type Money. */
  valueMoney?: Money;
  /** Its value, of type Period. */
  valuePeriod?: Period;
  /** Its value, of type Quantity. */
  valueQuantity?: Quantity;
  /** Its value, of type Range. */
  valueRange?: Range;
  /** Its value, of type Ratio. */
  valueRatio?: Ratio;
  /** Its value, of type Reference. */
  valueReference?: Reference;
  /** Its value, of type SampledData. */
  valueSampledData?: SampledData;
  /** Its value, of type Signature. */
  valueSignature?: Signature;
  /** Its value, of type Timing. */
  valueTiming?: Timing;
  /** Its value, of type ContactDetail. */
  valueContactDetail?: ContactDetail;
  /** Its value, of type Contributor. */
  valueContributor?: Contributor;
  /** Its value, of type DataRequirement. */
  valueDataRequirement?: DataRequirement;
  /** Its value, of type Expression. */
  valueExpression?: Expression;
  /** Its value, of type ParameterDefinition. */
  valueParameterDefinition?: ParameterDefinition;
  /** Its value, of type RelatedArtifact. */
  valueRelatedArtifact?: RelatedArtifact;
  /** Its value, of type TriggerDefinition. */
  valueTriggerDefinition?: TriggerDefinition;
  /** Its value, of type UsageContext. */
  valueUsageContext?: UsageContext;
  /** Its value, of type Dosage. */
  valueDosage?: Dosage;
  /** Its value, of type Meta. */
  valueMeta?: Meta;
}
/** The fields of a value of a primitive type, each with the schema of that type. */
export const PRIMITIVE_VALUES: Readonly<Record<string, TSchema>> = {
  valueBase64Binary: base64Binary,
  valueBoolean: boolean,
  valueCanonical: canonical,
  valueCode: code,
  valueDate: date,
  valueDateTime: dateTime,
  valueDecimal: decimal,
  valueId: id,
  valueInstant: instant,
  valueInteger: integer,
  valueMarkdown: markdown,
  valueOid: oid,
  valuePositiveInt: positiveInt,
  valueString: string,
  valueTime: time,
  valueUnsignedInt: unsignedInt,
  valueUri: uri,
  valueUrl: url,
  valueUuid: uuid,
};
/** The fields of a value of any other type. */
export const VALUES: ReadonlySet<string> = new Set([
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
]);
