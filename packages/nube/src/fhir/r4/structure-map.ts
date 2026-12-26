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
  oneOf,
  positiveInt,
  string,
  time,
  unsignedInt,
  uri,
  url,
  uuid,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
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

/** Structure Definition used by this map. */
export interface StructureMapStructure extends BackboneElement {
  /** Canonical reference to structure definition. Refers to: StructureDefinition. */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** How the referenced structure is used in this mapping. */
  mode: 'source' | 'queried' | 'target' | 'produced';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Name for type in this map. */
  alias?: string;
  /** The id and the extensions of alias. */
  _alias?: Element;
  /** Documentation on use of structure. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** Structure Definition used by this map. */
export const StructureMapStructure: FhirSchema<StructureMapStructure> = backbone(
  'StructureMapStructure',
  'Structure Definition used by this map.',
  () => ({
    url: one(canonical, 'Canonical reference to structure definition. Refers to: StructureDefinition.'),
    mode: one(
      oneOf('source', 'queried', 'target', 'produced'),
      'How the referenced structure is used in this mapping.'
    ),
    alias: one(string, 'Name for type in this map.'),
    documentation: one(string, 'Documentation on use of structure.'),
  }),
  { required: ['url', 'mode'] }
);

/** Named instance provided when invoking the map. */
export interface StructureMapGroupInput extends BackboneElement {
  /** Name for this instance of data. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Type for this instance of data. */
  type?: string;
  /** The id and the extensions of type. */
  _type?: Element;
  /** Mode for this instance of data. */
  mode: 'source' | 'target';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Documentation for this instance of data. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** Named instance provided when invoking the map. */
export const StructureMapGroupInput: FhirSchema<StructureMapGroupInput> = backbone(
  'StructureMapGroupInput',
  'Named instance provided when invoking the map.',
  () => ({
    name: one(id, 'Name for this instance of data.'),
    type: one(string, 'Type for this instance of data.'),
    mode: one(oneOf('source', 'target'), 'Mode for this instance of data.'),
    documentation: one(string, 'Documentation for this instance of data.'),
  }),
  { required: ['name', 'mode'] }
);

/** Source inputs to the mapping. */
export interface StructureMapGroupRuleSource extends BackboneElement {
  /** Type or variable this rule applies to. */
  context: string;
  /** The id and the extensions of context. */
  _context?: Element;
  /** Specified minimum cardinality. */
  min?: number;
  /** The id and the extensions of min. */
  _min?: Element;
  /** Specified maximum cardinality (number or *). */
  max?: string;
  /** The id and the extensions of max. */
  _max?: Element;
  /** Rule only applies if source has this type. */
  type?: string;
  /** The id and the extensions of type. */
  _type?: Element;
  /** Default value if no value exists. */
  defaultValueBase64Binary?: string;
  /** The id and the extensions of defaultValueBase64Binary. */
  _defaultValueBase64Binary?: Element;
  /** Default value if no value exists. */
  defaultValueBoolean?: boolean;
  /** The id and the extensions of defaultValueBoolean. */
  _defaultValueBoolean?: Element;
  /** Default value if no value exists. */
  defaultValueCanonical?: string;
  /** The id and the extensions of defaultValueCanonical. */
  _defaultValueCanonical?: Element;
  /** Default value if no value exists. */
  defaultValueCode?: string;
  /** The id and the extensions of defaultValueCode. */
  _defaultValueCode?: Element;
  /** Default value if no value exists. */
  defaultValueDate?: string;
  /** The id and the extensions of defaultValueDate. */
  _defaultValueDate?: Element;
  /** Default value if no value exists. */
  defaultValueDateTime?: string;
  /** The id and the extensions of defaultValueDateTime. */
  _defaultValueDateTime?: Element;
  /** Default value if no value exists. */
  defaultValueDecimal?: number;
  /** The id and the extensions of defaultValueDecimal. */
  _defaultValueDecimal?: Element;
  /** Default value if no value exists. */
  defaultValueId?: string;
  /** The id and the extensions of defaultValueId. */
  _defaultValueId?: Element;
  /** Default value if no value exists. */
  defaultValueInstant?: string;
  /** The id and the extensions of defaultValueInstant. */
  _defaultValueInstant?: Element;
  /** Default value if no value exists. */
  defaultValueInteger?: number;
  /** The id and the extensions of defaultValueInteger. */
  _defaultValueInteger?: Element;
  /** Default value if no value exists. */
  defaultValueMarkdown?: string;
  /** The id and the extensions of defaultValueMarkdown. */
  _defaultValueMarkdown?: Element;
  /** Default value if no value exists. */
  defaultValueOid?: string;
  /** The id and the extensions of defaultValueOid. */
  _defaultValueOid?: Element;
  /** Default value if no value exists. */
  defaultValuePositiveInt?: number;
  /** The id and the extensions of defaultValuePositiveInt. */
  _defaultValuePositiveInt?: Element;
  /** Default value if no value exists. */
  defaultValueString?: string;
  /** The id and the extensions of defaultValueString. */
  _defaultValueString?: Element;
  /** Default value if no value exists. */
  defaultValueTime?: string;
  /** The id and the extensions of defaultValueTime. */
  _defaultValueTime?: Element;
  /** Default value if no value exists. */
  defaultValueUnsignedInt?: number;
  /** The id and the extensions of defaultValueUnsignedInt. */
  _defaultValueUnsignedInt?: Element;
  /** Default value if no value exists. */
  defaultValueUri?: string;
  /** The id and the extensions of defaultValueUri. */
  _defaultValueUri?: Element;
  /** Default value if no value exists. */
  defaultValueUrl?: string;
  /** The id and the extensions of defaultValueUrl. */
  _defaultValueUrl?: Element;
  /** Default value if no value exists. */
  defaultValueUuid?: string;
  /** The id and the extensions of defaultValueUuid. */
  _defaultValueUuid?: Element;
  /** Default value if no value exists. */
  defaultValueAddress?: Address;
  /** Default value if no value exists. */
  defaultValueAge?: Quantity;
  /** Default value if no value exists. */
  defaultValueAnnotation?: Annotation;
  /** Default value if no value exists. */
  defaultValueAttachment?: Attachment;
  /** Default value if no value exists. */
  defaultValueCodeableConcept?: CodeableConcept;
  /** Default value if no value exists. */
  defaultValueCoding?: Coding;
  /** Default value if no value exists. */
  defaultValueContactPoint?: ContactPoint;
  /** Default value if no value exists. */
  defaultValueCount?: Quantity;
  /** Default value if no value exists. */
  defaultValueDistance?: Quantity;
  /** Default value if no value exists. */
  defaultValueDuration?: Quantity;
  /** Default value if no value exists. */
  defaultValueHumanName?: HumanName;
  /** Default value if no value exists. */
  defaultValueIdentifier?: Identifier;
  /** Default value if no value exists. */
  defaultValueMoney?: Money;
  /** Default value if no value exists. */
  defaultValuePeriod?: Period;
  /** Default value if no value exists. */
  defaultValueQuantity?: Quantity;
  /** Default value if no value exists. */
  defaultValueRange?: Range;
  /** Default value if no value exists. */
  defaultValueRatio?: Ratio;
  /** Default value if no value exists. */
  defaultValueReference?: Reference;
  /** Default value if no value exists. */
  defaultValueSampledData?: SampledData;
  /** Default value if no value exists. */
  defaultValueSignature?: Signature;
  /** Default value if no value exists. */
  defaultValueTiming?: Timing;
  /** Default value if no value exists. */
  defaultValueContactDetail?: ContactDetail;
  /** Default value if no value exists. */
  defaultValueContributor?: Contributor;
  /** Default value if no value exists. */
  defaultValueDataRequirement?: DataRequirement;
  /** Default value if no value exists. */
  defaultValueExpression?: Expression;
  /** Default value if no value exists. */
  defaultValueParameterDefinition?: ParameterDefinition;
  /** Default value if no value exists. */
  defaultValueRelatedArtifact?: RelatedArtifact;
  /** Default value if no value exists. */
  defaultValueTriggerDefinition?: TriggerDefinition;
  /** Default value if no value exists. */
  defaultValueUsageContext?: UsageContext;
  /** Default value if no value exists. */
  defaultValueDosage?: Dosage;
  /** Default value if no value exists. */
  defaultValueMeta?: Meta;
  /** Optional field for this source. */
  element?: string;
  /** The id and the extensions of element. */
  _element?: Element;
  /** How to handle the list mode for this element. */
  listMode?: 'first' | 'not_first' | 'last' | 'not_last' | 'only_one';
  /** The id and the extensions of listMode. */
  _listMode?: Element;
  /** Named context for field, if a field is specified. */
  variable?: string;
  /** The id and the extensions of variable. */
  _variable?: Element;
  /** FHIRPath expression - must be true or the rule does not apply. */
  condition?: string;
  /** The id and the extensions of condition. */
  _condition?: Element;
  /** FHIRPath expression - must be true or the mapping engine throws an error instead of completing. */
  check?: string;
  /** The id and the extensions of check. */
  _check?: Element;
  /** Message to put in log if source exists (FHIRPath). */
  logMessage?: string;
  /** The id and the extensions of logMessage. */
  _logMessage?: Element;
}
/** Source inputs to the mapping. */
export const StructureMapGroupRuleSource: FhirSchema<StructureMapGroupRuleSource> = backbone(
  'StructureMapGroupRuleSource',
  'Source inputs to the mapping.',
  () => ({
    context: one(id, 'Type or variable this rule applies to.'),
    min: one(integer, 'Specified minimum cardinality.'),
    max: one(string, 'Specified maximum cardinality (number or *).'),
    type: one(string, 'Rule only applies if source has this type.'),
    defaultValueBase64Binary: one(base64Binary, 'Default value if no value exists.'),
    defaultValueBoolean: one(boolean, 'Default value if no value exists.'),
    defaultValueCanonical: one(canonical, 'Default value if no value exists.'),
    defaultValueCode: one(code, 'Default value if no value exists.'),
    defaultValueDate: one(date, 'Default value if no value exists.'),
    defaultValueDateTime: one(dateTime, 'Default value if no value exists.'),
    defaultValueDecimal: one(decimal, 'Default value if no value exists.'),
    defaultValueId: one(id, 'Default value if no value exists.'),
    defaultValueInstant: one(instant, 'Default value if no value exists.'),
    defaultValueInteger: one(integer, 'Default value if no value exists.'),
    defaultValueMarkdown: one(markdown, 'Default value if no value exists.'),
    defaultValueOid: one(oid, 'Default value if no value exists.'),
    defaultValuePositiveInt: one(positiveInt, 'Default value if no value exists.'),
    defaultValueString: one(string, 'Default value if no value exists.'),
    defaultValueTime: one(time, 'Default value if no value exists.'),
    defaultValueUnsignedInt: one(unsignedInt, 'Default value if no value exists.'),
    defaultValueUri: one(uri, 'Default value if no value exists.'),
    defaultValueUrl: one(url, 'Default value if no value exists.'),
    defaultValueUuid: one(uuid, 'Default value if no value exists.'),
    defaultValueAddress: one(Address, 'Default value if no value exists.'),
    defaultValueAge: one(Quantity, 'Default value if no value exists.'),
    defaultValueAnnotation: one(Annotation, 'Default value if no value exists.'),
    defaultValueAttachment: one(Attachment, 'Default value if no value exists.'),
    defaultValueCodeableConcept: one(CodeableConcept, 'Default value if no value exists.'),
    defaultValueCoding: one(Coding, 'Default value if no value exists.'),
    defaultValueContactPoint: one(ContactPoint, 'Default value if no value exists.'),
    defaultValueCount: one(Quantity, 'Default value if no value exists.'),
    defaultValueDistance: one(Quantity, 'Default value if no value exists.'),
    defaultValueDuration: one(Quantity, 'Default value if no value exists.'),
    defaultValueHumanName: one(HumanName, 'Default value if no value exists.'),
    defaultValueIdentifier: one(Identifier, 'Default value if no value exists.'),
    defaultValueMoney: one(Money, 'Default value if no value exists.'),
    defaultValuePeriod: one(Period, 'Default value if no value exists.'),
    defaultValueQuantity: one(Quantity, 'Default value if no value exists.'),
    defaultValueRange: one(Range, 'Default value if no value exists.'),
    defaultValueRatio: one(Ratio, 'Default value if no value exists.'),
    defaultValueReference: one(Reference, 'Default value if no value exists.'),
    defaultValueSampledData: one(SampledData, 'Default value if no value exists.'),
    defaultValueSignature: one(Signature, 'Default value if no value exists.'),
    defaultValueTiming: one(Timing, 'Default value if no value exists.'),
    defaultValueContactDetail: one(ContactDetail, 'Default value if no value exists.'),
    defaultValueContributor: one(Contributor, 'Default value if no value exists.'),
    defaultValueDataRequirement: one(DataRequirement, 'Default value if no value exists.'),
    defaultValueExpression: one(Expression, 'Default value if no value exists.'),
    defaultValueParameterDefinition: one(ParameterDefinition, 'Default value if no value exists.'),
    defaultValueRelatedArtifact: one(RelatedArtifact, 'Default value if no value exists.'),
    defaultValueTriggerDefinition: one(TriggerDefinition, 'Default value if no value exists.'),
    defaultValueUsageContext: one(UsageContext, 'Default value if no value exists.'),
    defaultValueDosage: one(Dosage, 'Default value if no value exists.'),
    defaultValueMeta: one(Meta, 'Default value if no value exists.'),
    element: one(string, 'Optional field for this source.'),
    listMode: one(
      oneOf('first', 'not_first', 'last', 'not_last', 'only_one'),
      'How to handle the list mode for this element.'
    ),
    variable: one(id, 'Named context for field, if a field is specified.'),
    condition: one(string, 'FHIRPath expression - must be true or the rule does not apply.'),
    check: one(
      string,
      'FHIRPath expression - must be true or the mapping engine throws an error instead of completing.'
    ),
    logMessage: one(string, 'Message to put in log if source exists (FHIRPath).'),
  }),
  {
    required: ['context'],
    choices: {
      'defaultValue[x]': [
        'defaultValueBase64Binary',
        'defaultValueBoolean',
        'defaultValueCanonical',
        'defaultValueCode',
        'defaultValueDate',
        'defaultValueDateTime',
        'defaultValueDecimal',
        'defaultValueId',
        'defaultValueInstant',
        'defaultValueInteger',
        'defaultValueMarkdown',
        'defaultValueOid',
        'defaultValuePositiveInt',
        'defaultValueString',
        'defaultValueTime',
        'defaultValueUnsignedInt',
        'defaultValueUri',
        'defaultValueUrl',
        'defaultValueUuid',
        'defaultValueAddress',
        'defaultValueAge',
        'defaultValueAnnotation',
        'defaultValueAttachment',
        'defaultValueCodeableConcept',
        'defaultValueCoding',
        'defaultValueContactPoint',
        'defaultValueCount',
        'defaultValueDistance',
        'defaultValueDuration',
        'defaultValueHumanName',
        'defaultValueIdentifier',
        'defaultValueMoney',
        'defaultValuePeriod',
        'defaultValueQuantity',
        'defaultValueRange',
        'defaultValueRatio',
        'defaultValueReference',
        'defaultValueSampledData',
        'defaultValueSignature',
        'defaultValueTiming',
        'defaultValueContactDetail',
        'defaultValueContributor',
        'defaultValueDataRequirement',
        'defaultValueExpression',
        'defaultValueParameterDefinition',
        'defaultValueRelatedArtifact',
        'defaultValueTriggerDefinition',
        'defaultValueUsageContext',
        'defaultValueDosage',
        'defaultValueMeta',
      ],
    },
  }
);

/** Parameters to the transform. */
export interface StructureMapGroupRuleTargetParameter extends BackboneElement {
  /** Parameter value - variable or literal. */
  valueId?: string;
  /** The id and the extensions of valueId. */
  _valueId?: Element;
  /** Parameter value - variable or literal. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Parameter value - variable or literal. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Parameter value - variable or literal. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Parameter value - variable or literal. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
}
/** Parameters to the transform. */
export const StructureMapGroupRuleTargetParameter: FhirSchema<StructureMapGroupRuleTargetParameter> =
  backbone(
    'StructureMapGroupRuleTargetParameter',
    'Parameters to the transform.',
    () => ({
      valueId: one(id, 'Parameter value - variable or literal.'),
      valueString: one(string, 'Parameter value - variable or literal.'),
      valueBoolean: one(boolean, 'Parameter value - variable or literal.'),
      valueInteger: one(integer, 'Parameter value - variable or literal.'),
      valueDecimal: one(decimal, 'Parameter value - variable or literal.'),
    }),
    {
      requiredChoices: {
        'value[x]': ['valueId', 'valueString', 'valueBoolean', 'valueInteger', 'valueDecimal'],
      },
    }
  );

/** Content to create because of this mapping rule. */
export interface StructureMapGroupRuleTarget extends BackboneElement {
  /** Type or variable this rule applies to. */
  context?: string;
  /** The id and the extensions of context. */
  _context?: Element;
  /** How to interpret the context. */
  contextType?: 'type' | 'variable';
  /** The id and the extensions of contextType. */
  _contextType?: Element;
  /** Field to create in the context. */
  element?: string;
  /** The id and the extensions of element. */
  _element?: Element;
  /** Named context for field, if desired, and a field is specified. */
  variable?: string;
  /** The id and the extensions of variable. */
  _variable?: Element;
  /** If field is a list, how to manage the list. */
  listMode?: ('first' | 'share' | 'last' | 'collate')[];
  /** The id and the extensions of listMode. */
  _listMode?: (Element | null)[];
  /** Internal rule reference for shared list items. */
  listRuleId?: string;
  /** The id and the extensions of listRuleId. */
  _listRuleId?: Element;
  /** How the data is copied / created. */
  transform?:
    | 'create'
    | 'copy'
    | 'truncate'
    | 'escape'
    | 'cast'
    | 'append'
    | 'translate'
    | 'reference'
    | 'dateOp'
    | 'uuid'
    | 'pointer'
    | 'evaluate'
    | 'cc'
    | 'c'
    | 'qty'
    | 'id'
    | 'cp';
  /** The id and the extensions of transform. */
  _transform?: Element;
  /** Parameters to the transform. */
  parameter?: StructureMapGroupRuleTargetParameter[];
}
/** Content to create because of this mapping rule. */
export const StructureMapGroupRuleTarget: FhirSchema<StructureMapGroupRuleTarget> = backbone(
  'StructureMapGroupRuleTarget',
  'Content to create because of this mapping rule.',
  () => ({
    context: one(id, 'Type or variable this rule applies to.'),
    contextType: one(oneOf('type', 'variable'), 'How to interpret the context.'),
    element: one(string, 'Field to create in the context.'),
    variable: one(id, 'Named context for field, if desired, and a field is specified.'),
    listMode: many(oneOf('first', 'share', 'last', 'collate'), 'If field is a list, how to manage the list.'),
    listRuleId: one(id, 'Internal rule reference for shared list items.'),
    transform: one(
      oneOf(
        'create',
        'copy',
        'truncate',
        'escape',
        'cast',
        'append',
        'translate',
        'reference',
        'dateOp',
        'uuid',
        'pointer',
        'evaluate',
        'cc',
        'c',
        'qty',
        'id',
        'cp'
      ),
      'How the data is copied / created.'
    ),
    parameter: many(StructureMapGroupRuleTargetParameter, 'Parameters to the transform.'),
  })
);

/** Which other rules to apply in the context of this rule. */
export interface StructureMapGroupRuleDependent extends BackboneElement {
  /** Name of a rule or group to apply. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Variable to pass to the rule or group. */
  variable: string[];
  /** The id and the extensions of variable. */
  _variable?: (Element | null)[];
}
/** Which other rules to apply in the context of this rule. */
export const StructureMapGroupRuleDependent: FhirSchema<StructureMapGroupRuleDependent> = backbone(
  'StructureMapGroupRuleDependent',
  'Which other rules to apply in the context of this rule.',
  () => ({
    name: one(id, 'Name of a rule or group to apply.'),
    variable: many(string, 'Variable to pass to the rule or group.'),
  }),
  { required: ['name', 'variable'] }
);

/** Transform Rule from source to target. */
export interface StructureMapGroupRule extends BackboneElement {
  /** Name of the rule for internal references. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Source inputs to the mapping. */
  source: StructureMapGroupRuleSource[];
  /** Content to create because of this mapping rule. */
  target?: StructureMapGroupRuleTarget[];
  /** Rules contained in this rule. */
  rule?: StructureMapGroupRule[];
  /** Which other rules to apply in the context of this rule. */
  dependent?: StructureMapGroupRuleDependent[];
  /** Documentation for this instance of data. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** Transform Rule from source to target. */
export const StructureMapGroupRule: FhirSchema<StructureMapGroupRule> = backbone(
  'StructureMapGroupRule',
  'Transform Rule from source to target.',
  () => ({
    name: one(id, 'Name of the rule for internal references.'),
    source: many(StructureMapGroupRuleSource, 'Source inputs to the mapping.'),
    target: many(StructureMapGroupRuleTarget, 'Content to create because of this mapping rule.'),
    rule: many(itself('StructureMapGroupRule'), 'Rules contained in this rule.'),
    dependent: many(
      StructureMapGroupRuleDependent,
      'Which other rules to apply in the context of this rule.'
    ),
    documentation: one(string, 'Documentation for this instance of data.'),
  }),
  { required: ['name', 'source'] }
);

/** Named sections for reader convenience. */
export interface StructureMapGroup extends BackboneElement {
  /** Human-readable label. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Another group that this group adds rules to. */
  extends?: string;
  /** The id and the extensions of extends. */
  _extends?: Element;
  /** If this is the default rule set to apply for the source type or this combination of types. */
  typeMode: 'none' | 'types' | 'type-and-types';
  /** The id and the extensions of typeMode. */
  _typeMode?: Element;
  /** Additional description/explanation for group. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** Named instance provided when invoking the map. */
  input: StructureMapGroupInput[];
  /** Transform Rule from source to target. */
  rule: StructureMapGroupRule[];
}
/** Named sections for reader convenience. */
export const StructureMapGroup: FhirSchema<StructureMapGroup> = backbone(
  'StructureMapGroup',
  'Named sections for reader convenience.',
  () => ({
    name: one(id, 'Human-readable label.'),
    extends: one(id, 'Another group that this group adds rules to.'),
    typeMode: one(
      oneOf('none', 'types', 'type-and-types'),
      'If this is the default rule set to apply for the source type or this combination of types.'
    ),
    documentation: one(string, 'Additional description/explanation for group.'),
    input: many(StructureMapGroupInput, 'Named instance provided when invoking the map.'),
    rule: many(StructureMapGroupRule, 'Transform Rule from source to target.'),
  }),
  { required: ['name', 'typeMode', 'input', 'rule'] }
);

/** A Map of relationships between 2 structures that can be used to transform data. */
export interface StructureMap extends DomainResource {
  /** Which resource it is. */
  resourceType: 'StructureMap';
  /** Canonical identifier for this structure map, represented as a URI (globally unique). */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the structure map. */
  identifier?: Identifier[];
  /** Business version of the structure map. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this structure map (computer friendly). */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this structure map (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this structure map. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Date last changed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Natural language description of the structure map. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for structure map (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this structure map is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** Structure Definition used by this map. */
  structure?: StructureMapStructure[];
  /** Other maps used by this map (canonical URLs). Refers to: StructureMap. */
  import?: string[];
  /** The id and the extensions of import. */
  _import?: (Element | null)[];
  /** Named sections for reader convenience. */
  group: StructureMapGroup[];
}
/** A Map of relationships between 2 structures that can be used to transform data. */
export const StructureMap: FhirSchema<StructureMap> = domainResource(
  'StructureMap',
  'A Map of relationships between 2 structures that can be used to transform data.',
  () => ({
    url: one(uri, 'Canonical identifier for this structure map, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the structure map.'),
    version: one(string, 'Business version of the structure map.'),
    name: one(string, 'Name for this structure map (computer friendly).'),
    title: one(string, 'Name for this structure map (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this structure map.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the structure map.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for structure map (if applicable).'),
    purpose: one(markdown, 'Why this structure map is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    structure: many(StructureMapStructure, 'Structure Definition used by this map.'),
    import: many(canonical, 'Other maps used by this map (canonical URLs). Refers to: StructureMap.'),
    group: many(StructureMapGroup, 'Named sections for reader convenience.'),
  }),
  { required: ['url', 'name', 'status', 'group'] }
);
