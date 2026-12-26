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

/** Constraints on fulfillment tasks. */
export interface TaskRestriction extends BackboneElement {
  /** How many times to repeat. */
  repetitions?: number;
  /** The id and the extensions of repetitions. */
  _repetitions?: Element;
  /** When fulfillment sought. */
  period?: Period;
  /** For whom is fulfillment sought? Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Group, Organization. */
  recipient?: Reference[];
}
/** Constraints on fulfillment tasks. */
export const TaskRestriction: FhirSchema<TaskRestriction> = backbone(
  'TaskRestriction',
  'Constraints on fulfillment tasks.',
  () => ({
    repetitions: one(positiveInt, 'How many times to repeat.'),
    period: one(Period, 'When fulfillment sought.'),
    recipient: many(
      Reference,
      'For whom is fulfillment sought? Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Group, Organization.'
    ),
  })
);

/** Information used to perform task. */
export interface TaskInput extends BackboneElement {
  /** Label for the input. */
  type: CodeableConcept;
  /** Content to use in performing the task. */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
  /** Content to use in performing the task. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Content to use in performing the task. */
  valueCanonical?: string;
  /** The id and the extensions of valueCanonical. */
  _valueCanonical?: Element;
  /** Content to use in performing the task. */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** Content to use in performing the task. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Content to use in performing the task. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Content to use in performing the task. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Content to use in performing the task. */
  valueId?: string;
  /** The id and the extensions of valueId. */
  _valueId?: Element;
  /** Content to use in performing the task. */
  valueInstant?: string;
  /** The id and the extensions of valueInstant. */
  _valueInstant?: Element;
  /** Content to use in performing the task. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Content to use in performing the task. */
  valueMarkdown?: string;
  /** The id and the extensions of valueMarkdown. */
  _valueMarkdown?: Element;
  /** Content to use in performing the task. */
  valueOid?: string;
  /** The id and the extensions of valueOid. */
  _valueOid?: Element;
  /** Content to use in performing the task. */
  valuePositiveInt?: number;
  /** The id and the extensions of valuePositiveInt. */
  _valuePositiveInt?: Element;
  /** Content to use in performing the task. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Content to use in performing the task. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Content to use in performing the task. */
  valueUnsignedInt?: number;
  /** The id and the extensions of valueUnsignedInt. */
  _valueUnsignedInt?: Element;
  /** Content to use in performing the task. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Content to use in performing the task. */
  valueUrl?: string;
  /** The id and the extensions of valueUrl. */
  _valueUrl?: Element;
  /** Content to use in performing the task. */
  valueUuid?: string;
  /** The id and the extensions of valueUuid. */
  _valueUuid?: Element;
  /** Content to use in performing the task. */
  valueAddress?: Address;
  /** Content to use in performing the task. */
  valueAge?: Quantity;
  /** Content to use in performing the task. */
  valueAnnotation?: Annotation;
  /** Content to use in performing the task. */
  valueAttachment?: Attachment;
  /** Content to use in performing the task. */
  valueCodeableConcept?: CodeableConcept;
  /** Content to use in performing the task. */
  valueCoding?: Coding;
  /** Content to use in performing the task. */
  valueContactPoint?: ContactPoint;
  /** Content to use in performing the task. */
  valueCount?: Quantity;
  /** Content to use in performing the task. */
  valueDistance?: Quantity;
  /** Content to use in performing the task. */
  valueDuration?: Quantity;
  /** Content to use in performing the task. */
  valueHumanName?: HumanName;
  /** Content to use in performing the task. */
  valueIdentifier?: Identifier;
  /** Content to use in performing the task. */
  valueMoney?: Money;
  /** Content to use in performing the task. */
  valuePeriod?: Period;
  /** Content to use in performing the task. */
  valueQuantity?: Quantity;
  /** Content to use in performing the task. */
  valueRange?: Range;
  /** Content to use in performing the task. */
  valueRatio?: Ratio;
  /** Content to use in performing the task. */
  valueReference?: Reference;
  /** Content to use in performing the task. */
  valueSampledData?: SampledData;
  /** Content to use in performing the task. */
  valueSignature?: Signature;
  /** Content to use in performing the task. */
  valueTiming?: Timing;
  /** Content to use in performing the task. */
  valueContactDetail?: ContactDetail;
  /** Content to use in performing the task. */
  valueContributor?: Contributor;
  /** Content to use in performing the task. */
  valueDataRequirement?: DataRequirement;
  /** Content to use in performing the task. */
  valueExpression?: Expression;
  /** Content to use in performing the task. */
  valueParameterDefinition?: ParameterDefinition;
  /** Content to use in performing the task. */
  valueRelatedArtifact?: RelatedArtifact;
  /** Content to use in performing the task. */
  valueTriggerDefinition?: TriggerDefinition;
  /** Content to use in performing the task. */
  valueUsageContext?: UsageContext;
  /** Content to use in performing the task. */
  valueDosage?: Dosage;
  /** Content to use in performing the task. */
  valueMeta?: Meta;
}
/** Information used to perform task. */
export const TaskInput: FhirSchema<TaskInput> = backbone(
  'TaskInput',
  'Information used to perform task.',
  () => ({
    type: one(CodeableConcept, 'Label for the input.'),
    valueBase64Binary: one(base64Binary, 'Content to use in performing the task.'),
    valueBoolean: one(boolean, 'Content to use in performing the task.'),
    valueCanonical: one(canonical, 'Content to use in performing the task.'),
    valueCode: one(code, 'Content to use in performing the task.'),
    valueDate: one(date, 'Content to use in performing the task.'),
    valueDateTime: one(dateTime, 'Content to use in performing the task.'),
    valueDecimal: one(decimal, 'Content to use in performing the task.'),
    valueId: one(id, 'Content to use in performing the task.'),
    valueInstant: one(instant, 'Content to use in performing the task.'),
    valueInteger: one(integer, 'Content to use in performing the task.'),
    valueMarkdown: one(markdown, 'Content to use in performing the task.'),
    valueOid: one(oid, 'Content to use in performing the task.'),
    valuePositiveInt: one(positiveInt, 'Content to use in performing the task.'),
    valueString: one(string, 'Content to use in performing the task.'),
    valueTime: one(time, 'Content to use in performing the task.'),
    valueUnsignedInt: one(unsignedInt, 'Content to use in performing the task.'),
    valueUri: one(uri, 'Content to use in performing the task.'),
    valueUrl: one(url, 'Content to use in performing the task.'),
    valueUuid: one(uuid, 'Content to use in performing the task.'),
    valueAddress: one(Address, 'Content to use in performing the task.'),
    valueAge: one(Quantity, 'Content to use in performing the task.'),
    valueAnnotation: one(Annotation, 'Content to use in performing the task.'),
    valueAttachment: one(Attachment, 'Content to use in performing the task.'),
    valueCodeableConcept: one(CodeableConcept, 'Content to use in performing the task.'),
    valueCoding: one(Coding, 'Content to use in performing the task.'),
    valueContactPoint: one(ContactPoint, 'Content to use in performing the task.'),
    valueCount: one(Quantity, 'Content to use in performing the task.'),
    valueDistance: one(Quantity, 'Content to use in performing the task.'),
    valueDuration: one(Quantity, 'Content to use in performing the task.'),
    valueHumanName: one(HumanName, 'Content to use in performing the task.'),
    valueIdentifier: one(Identifier, 'Content to use in performing the task.'),
    valueMoney: one(Money, 'Content to use in performing the task.'),
    valuePeriod: one(Period, 'Content to use in performing the task.'),
    valueQuantity: one(Quantity, 'Content to use in performing the task.'),
    valueRange: one(Range, 'Content to use in performing the task.'),
    valueRatio: one(Ratio, 'Content to use in performing the task.'),
    valueReference: one(Reference, 'Content to use in performing the task.'),
    valueSampledData: one(SampledData, 'Content to use in performing the task.'),
    valueSignature: one(Signature, 'Content to use in performing the task.'),
    valueTiming: one(Timing, 'Content to use in performing the task.'),
    valueContactDetail: one(ContactDetail, 'Content to use in performing the task.'),
    valueContributor: one(Contributor, 'Content to use in performing the task.'),
    valueDataRequirement: one(DataRequirement, 'Content to use in performing the task.'),
    valueExpression: one(Expression, 'Content to use in performing the task.'),
    valueParameterDefinition: one(ParameterDefinition, 'Content to use in performing the task.'),
    valueRelatedArtifact: one(RelatedArtifact, 'Content to use in performing the task.'),
    valueTriggerDefinition: one(TriggerDefinition, 'Content to use in performing the task.'),
    valueUsageContext: one(UsageContext, 'Content to use in performing the task.'),
    valueDosage: one(Dosage, 'Content to use in performing the task.'),
    valueMeta: one(Meta, 'Content to use in performing the task.'),
  }),
  {
    required: ['type'],
    requiredChoices: {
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

/** Information produced as part of task. */
export interface TaskOutput extends BackboneElement {
  /** Label for output. */
  type: CodeableConcept;
  /** Result of output. */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
  /** Result of output. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Result of output. */
  valueCanonical?: string;
  /** The id and the extensions of valueCanonical. */
  _valueCanonical?: Element;
  /** Result of output. */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** Result of output. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Result of output. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Result of output. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Result of output. */
  valueId?: string;
  /** The id and the extensions of valueId. */
  _valueId?: Element;
  /** Result of output. */
  valueInstant?: string;
  /** The id and the extensions of valueInstant. */
  _valueInstant?: Element;
  /** Result of output. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Result of output. */
  valueMarkdown?: string;
  /** The id and the extensions of valueMarkdown. */
  _valueMarkdown?: Element;
  /** Result of output. */
  valueOid?: string;
  /** The id and the extensions of valueOid. */
  _valueOid?: Element;
  /** Result of output. */
  valuePositiveInt?: number;
  /** The id and the extensions of valuePositiveInt. */
  _valuePositiveInt?: Element;
  /** Result of output. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Result of output. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Result of output. */
  valueUnsignedInt?: number;
  /** The id and the extensions of valueUnsignedInt. */
  _valueUnsignedInt?: Element;
  /** Result of output. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Result of output. */
  valueUrl?: string;
  /** The id and the extensions of valueUrl. */
  _valueUrl?: Element;
  /** Result of output. */
  valueUuid?: string;
  /** The id and the extensions of valueUuid. */
  _valueUuid?: Element;
  /** Result of output. */
  valueAddress?: Address;
  /** Result of output. */
  valueAge?: Quantity;
  /** Result of output. */
  valueAnnotation?: Annotation;
  /** Result of output. */
  valueAttachment?: Attachment;
  /** Result of output. */
  valueCodeableConcept?: CodeableConcept;
  /** Result of output. */
  valueCoding?: Coding;
  /** Result of output. */
  valueContactPoint?: ContactPoint;
  /** Result of output. */
  valueCount?: Quantity;
  /** Result of output. */
  valueDistance?: Quantity;
  /** Result of output. */
  valueDuration?: Quantity;
  /** Result of output. */
  valueHumanName?: HumanName;
  /** Result of output. */
  valueIdentifier?: Identifier;
  /** Result of output. */
  valueMoney?: Money;
  /** Result of output. */
  valuePeriod?: Period;
  /** Result of output. */
  valueQuantity?: Quantity;
  /** Result of output. */
  valueRange?: Range;
  /** Result of output. */
  valueRatio?: Ratio;
  /** Result of output. */
  valueReference?: Reference;
  /** Result of output. */
  valueSampledData?: SampledData;
  /** Result of output. */
  valueSignature?: Signature;
  /** Result of output. */
  valueTiming?: Timing;
  /** Result of output. */
  valueContactDetail?: ContactDetail;
  /** Result of output. */
  valueContributor?: Contributor;
  /** Result of output. */
  valueDataRequirement?: DataRequirement;
  /** Result of output. */
  valueExpression?: Expression;
  /** Result of output. */
  valueParameterDefinition?: ParameterDefinition;
  /** Result of output. */
  valueRelatedArtifact?: RelatedArtifact;
  /** Result of output. */
  valueTriggerDefinition?: TriggerDefinition;
  /** Result of output. */
  valueUsageContext?: UsageContext;
  /** Result of output. */
  valueDosage?: Dosage;
  /** Result of output. */
  valueMeta?: Meta;
}
/** Information produced as part of task. */
export const TaskOutput: FhirSchema<TaskOutput> = backbone(
  'TaskOutput',
  'Information produced as part of task.',
  () => ({
    type: one(CodeableConcept, 'Label for output.'),
    valueBase64Binary: one(base64Binary, 'Result of output.'),
    valueBoolean: one(boolean, 'Result of output.'),
    valueCanonical: one(canonical, 'Result of output.'),
    valueCode: one(code, 'Result of output.'),
    valueDate: one(date, 'Result of output.'),
    valueDateTime: one(dateTime, 'Result of output.'),
    valueDecimal: one(decimal, 'Result of output.'),
    valueId: one(id, 'Result of output.'),
    valueInstant: one(instant, 'Result of output.'),
    valueInteger: one(integer, 'Result of output.'),
    valueMarkdown: one(markdown, 'Result of output.'),
    valueOid: one(oid, 'Result of output.'),
    valuePositiveInt: one(positiveInt, 'Result of output.'),
    valueString: one(string, 'Result of output.'),
    valueTime: one(time, 'Result of output.'),
    valueUnsignedInt: one(unsignedInt, 'Result of output.'),
    valueUri: one(uri, 'Result of output.'),
    valueUrl: one(url, 'Result of output.'),
    valueUuid: one(uuid, 'Result of output.'),
    valueAddress: one(Address, 'Result of output.'),
    valueAge: one(Quantity, 'Result of output.'),
    valueAnnotation: one(Annotation, 'Result of output.'),
    valueAttachment: one(Attachment, 'Result of output.'),
    valueCodeableConcept: one(CodeableConcept, 'Result of output.'),
    valueCoding: one(Coding, 'Result of output.'),
    valueContactPoint: one(ContactPoint, 'Result of output.'),
    valueCount: one(Quantity, 'Result of output.'),
    valueDistance: one(Quantity, 'Result of output.'),
    valueDuration: one(Quantity, 'Result of output.'),
    valueHumanName: one(HumanName, 'Result of output.'),
    valueIdentifier: one(Identifier, 'Result of output.'),
    valueMoney: one(Money, 'Result of output.'),
    valuePeriod: one(Period, 'Result of output.'),
    valueQuantity: one(Quantity, 'Result of output.'),
    valueRange: one(Range, 'Result of output.'),
    valueRatio: one(Ratio, 'Result of output.'),
    valueReference: one(Reference, 'Result of output.'),
    valueSampledData: one(SampledData, 'Result of output.'),
    valueSignature: one(Signature, 'Result of output.'),
    valueTiming: one(Timing, 'Result of output.'),
    valueContactDetail: one(ContactDetail, 'Result of output.'),
    valueContributor: one(Contributor, 'Result of output.'),
    valueDataRequirement: one(DataRequirement, 'Result of output.'),
    valueExpression: one(Expression, 'Result of output.'),
    valueParameterDefinition: one(ParameterDefinition, 'Result of output.'),
    valueRelatedArtifact: one(RelatedArtifact, 'Result of output.'),
    valueTriggerDefinition: one(TriggerDefinition, 'Result of output.'),
    valueUsageContext: one(UsageContext, 'Result of output.'),
    valueDosage: one(Dosage, 'Result of output.'),
    valueMeta: one(Meta, 'Result of output.'),
  }),
  {
    required: ['type'],
    requiredChoices: {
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

/** A task to be performed. */
export interface Task extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Task';
  /** Task Instance Identifier. */
  identifier?: Identifier[];
  /** Formal definition of task. Refers to: ActivityDefinition. */
  instantiatesCanonical?: string;
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: Element;
  /** Formal definition of task. */
  instantiatesUri?: string;
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: Element;
  /** Request fulfilled by this task. */
  basedOn?: Reference[];
  /** Requisition or grouper id. */
  groupIdentifier?: Identifier;
  /** Composite task. Refers to: Task. */
  partOf?: Reference[];
  /** The current status of the task. */
  status:
    | 'draft'
    | 'requested'
    | 'received'
    | 'accepted'
    | 'rejected'
    | 'ready'
    | 'cancelled'
    | 'in-progress'
    | 'on-hold'
    | 'failed'
    | 'completed'
    | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** E.g. "Specimen collected", "IV prepped". */
  businessStatus?: CodeableConcept;
  /** Indicates the "level" of actionability associated with the Task, i.e. i+R[9]Cs this a proposed task, a planned task, an actionable task, etc. */
  intent:
    | 'unknown'
    | 'proposal'
    | 'plan'
    | 'order'
    | 'original-order'
    | 'reflex-order'
    | 'filler-order'
    | 'instance-order'
    | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** Indicates how quickly the Task should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** Task Type. */
  code?: CodeableConcept;
  /** Human-readable explanation of task. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** What task is acting on. */
  focus?: Reference;
  /** Beneficiary of the Task. */
  for?: Reference;
  /** Healthcare event during which this task originated. Refers to: Encounter. */
  encounter?: Reference;
  /** Start and end time of execution. */
  executionPeriod?: Period;
  /** Task Creation Date. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Task Last Modified Date. */
  lastModified?: string;
  /** The id and the extensions of lastModified. */
  _lastModified?: Element;
  /** Who is asking for task to be done. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson. */
  requester?: Reference;
  /** Requested performer. */
  performerType?: CodeableConcept[];
  /** Responsible individual. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson. */
  owner?: Reference;
  /** Where task occurs. Refers to: Location. */
  location?: Reference;
  /** Why task is needed. */
  reasonCode?: CodeableConcept;
  /** Why task is needed. */
  reasonReference?: Reference;
  /** Associated insurance coverage. Refers to: Coverage, ClaimResponse. */
  insurance?: Reference[];
  /** Comments made about the task. */
  note?: Annotation[];
  /** Key events in history of the Task. Refers to: Provenance. */
  relevantHistory?: Reference[];
  /** Constraints on fulfillment tasks. */
  restriction?: TaskRestriction;
  /** Information used to perform task. */
  input?: TaskInput[];
  /** Information produced as part of task. */
  output?: TaskOutput[];
}
/** A task to be performed. */
export const Task: FhirSchema<Task> = domainResource(
  'Task',
  'A task to be performed.',
  () => ({
    identifier: many(Identifier, 'Task Instance Identifier.'),
    instantiatesCanonical: one(canonical, 'Formal definition of task. Refers to: ActivityDefinition.'),
    instantiatesUri: one(uri, 'Formal definition of task.'),
    basedOn: many(Reference, 'Request fulfilled by this task.'),
    groupIdentifier: one(Identifier, 'Requisition or grouper id.'),
    partOf: many(Reference, 'Composite task. Refers to: Task.'),
    status: one(
      oneOf(
        'draft',
        'requested',
        'received',
        'accepted',
        'rejected',
        'ready',
        'cancelled',
        'in-progress',
        'on-hold',
        'failed',
        'completed',
        'entered-in-error'
      ),
      'The current status of the task.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    businessStatus: one(CodeableConcept, 'E.g. "Specimen collected", "IV prepped".'),
    intent: one(
      oneOf(
        'unknown',
        'proposal',
        'plan',
        'order',
        'original-order',
        'reflex-order',
        'filler-order',
        'instance-order',
        'option'
      ),
      'Indicates the "level" of actionability associated with the Task, i.e. i+R[9]Cs this a proposed task, a planned task, an actionable task, etc.'
    ),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the Task should be addressed with respect to other requests.'
    ),
    code: one(CodeableConcept, 'Task Type.'),
    description: one(string, 'Human-readable explanation of task.'),
    focus: one(Reference, 'What task is acting on.'),
    for: one(Reference, 'Beneficiary of the Task.'),
    encounter: one(Reference, 'Healthcare event during which this task originated. Refers to: Encounter.'),
    executionPeriod: one(Period, 'Start and end time of execution.'),
    authoredOn: one(dateTime, 'Task Creation Date.'),
    lastModified: one(dateTime, 'Task Last Modified Date.'),
    requester: one(
      Reference,
      'Who is asking for task to be done. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    performerType: many(CodeableConcept, 'Requested performer.'),
    owner: one(
      Reference,
      'Responsible individual. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson.'
    ),
    location: one(Reference, 'Where task occurs. Refers to: Location.'),
    reasonCode: one(CodeableConcept, 'Why task is needed.'),
    reasonReference: one(Reference, 'Why task is needed.'),
    insurance: many(Reference, 'Associated insurance coverage. Refers to: Coverage, ClaimResponse.'),
    note: many(Annotation, 'Comments made about the task.'),
    relevantHistory: many(Reference, 'Key events in history of the Task. Refers to: Provenance.'),
    restriction: one(TaskRestriction, 'Constraints on fulfillment tasks.'),
    input: many(TaskInput, 'Information used to perform task.'),
    output: many(TaskOutput, 'Information produced as part of task.'),
  }),
  { required: ['status', 'intent'] }
);
