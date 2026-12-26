// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  date,
  dateTime,
  id,
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  ContactDetail,
  DataRequirement,
  Expression,
  Identifier,
  Period,
  Quantity,
  Range,
  Reference,
  RelatedArtifact,
  Timing,
  TriggerDefinition,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Target outcome for the goal. */
export interface PlanDefinitionGoalTarget extends BackboneElement {
  /** The parameter whose value is to be tracked. */
  measure?: CodeableConcept;
  /** The target value to be achieved. */
  detailQuantity?: Quantity;
  /** The target value to be achieved. */
  detailRange?: Range;
  /** The target value to be achieved. */
  detailCodeableConcept?: CodeableConcept;
  /** Reach goal within. */
  due?: Quantity;
}
/** Target outcome for the goal. */
export const PlanDefinitionGoalTarget: FhirSchema<PlanDefinitionGoalTarget> = backbone(
  'PlanDefinitionGoalTarget',
  'Target outcome for the goal.',
  () => ({
    measure: one(CodeableConcept, 'The parameter whose value is to be tracked.'),
    detailQuantity: one(Quantity, 'The target value to be achieved.'),
    detailRange: one(Range, 'The target value to be achieved.'),
    detailCodeableConcept: one(CodeableConcept, 'The target value to be achieved.'),
    due: one(Quantity, 'Reach goal within.'),
  }),
  { choices: { 'detail[x]': ['detailQuantity', 'detailRange', 'detailCodeableConcept'] } }
);

/** What the plan is trying to accomplish. */
export interface PlanDefinitionGoal extends BackboneElement {
  /** E.g. Treatment, dietary, behavioral. */
  category?: CodeableConcept;
  /** Code or text describing the goal. */
  description: CodeableConcept;
  /** Identifies the expected level of importance associated with reaching/sustaining the defined goal. */
  priority?: CodeableConcept;
  /** When goal pursuit begins. */
  start?: CodeableConcept;
  /** What does the goal address. */
  addresses?: CodeableConcept[];
  /** Supporting documentation for the goal. */
  documentation?: RelatedArtifact[];
  /** Target outcome for the goal. */
  target?: PlanDefinitionGoalTarget[];
}
/** What the plan is trying to accomplish. */
export const PlanDefinitionGoal: FhirSchema<PlanDefinitionGoal> = backbone(
  'PlanDefinitionGoal',
  'What the plan is trying to accomplish.',
  () => ({
    category: one(CodeableConcept, 'E.g. Treatment, dietary, behavioral.'),
    description: one(CodeableConcept, 'Code or text describing the goal.'),
    priority: one(
      CodeableConcept,
      'Identifies the expected level of importance associated with reaching/sustaining the defined goal.'
    ),
    start: one(CodeableConcept, 'When goal pursuit begins.'),
    addresses: many(CodeableConcept, 'What does the goal address.'),
    documentation: many(RelatedArtifact, 'Supporting documentation for the goal.'),
    target: many(PlanDefinitionGoalTarget, 'Target outcome for the goal.'),
  }),
  { required: ['description'] }
);

/** Whether or not the action is applicable. */
export interface PlanDefinitionActionCondition extends BackboneElement {
  /** The kind of condition. */
  kind: 'applicability' | 'start' | 'stop';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Boolean-valued expression. */
  expression?: Expression;
}
/** Whether or not the action is applicable. */
export const PlanDefinitionActionCondition: FhirSchema<PlanDefinitionActionCondition> = backbone(
  'PlanDefinitionActionCondition',
  'Whether or not the action is applicable.',
  () => ({
    kind: one(oneOf('applicability', 'start', 'stop'), 'The kind of condition.'),
    expression: one(Expression, 'Boolean-valued expression.'),
  }),
  { required: ['kind'] }
);

/** Relationship to another action. */
export interface PlanDefinitionActionRelatedAction extends BackboneElement {
  /** What action is this related to. */
  actionId: string;
  /** The id and the extensions of actionId. */
  _actionId?: Element;
  /** The relationship of this action to the related action. */
  relationship:
    | 'before-start'
    | 'before'
    | 'before-end'
    | 'concurrent-with-start'
    | 'concurrent'
    | 'concurrent-with-end'
    | 'after-start'
    | 'after'
    | 'after-end';
  /** The id and the extensions of relationship. */
  _relationship?: Element;
  /** Time offset for the relationship. */
  offsetDuration?: Quantity;
  /** Time offset for the relationship. */
  offsetRange?: Range;
}
/** Relationship to another action. */
export const PlanDefinitionActionRelatedAction: FhirSchema<PlanDefinitionActionRelatedAction> = backbone(
  'PlanDefinitionActionRelatedAction',
  'Relationship to another action.',
  () => ({
    actionId: one(id, 'What action is this related to.'),
    relationship: one(
      oneOf(
        'before-start',
        'before',
        'before-end',
        'concurrent-with-start',
        'concurrent',
        'concurrent-with-end',
        'after-start',
        'after',
        'after-end'
      ),
      'The relationship of this action to the related action.'
    ),
    offsetDuration: one(Quantity, 'Time offset for the relationship.'),
    offsetRange: one(Range, 'Time offset for the relationship.'),
  }),
  {
    required: ['actionId', 'relationship'],
    choices: { 'offset[x]': ['offsetDuration', 'offsetRange'] },
  }
);

/** Who should participate in the action. */
export interface PlanDefinitionActionParticipant extends BackboneElement {
  /** The type of participant in the action. */
  type: 'patient' | 'practitioner' | 'related-person' | 'device';
  /** The id and the extensions of type. */
  _type?: Element;
  /** E.g. Nurse, Surgeon, Parent. */
  role?: CodeableConcept;
}
/** Who should participate in the action. */
export const PlanDefinitionActionParticipant: FhirSchema<PlanDefinitionActionParticipant> = backbone(
  'PlanDefinitionActionParticipant',
  'Who should participate in the action.',
  () => ({
    type: one(
      oneOf('patient', 'practitioner', 'related-person', 'device'),
      'The type of participant in the action.'
    ),
    role: one(CodeableConcept, 'E.g. Nurse, Surgeon, Parent.'),
  }),
  { required: ['type'] }
);

/** Dynamic aspects of the definition. */
export interface PlanDefinitionActionDynamicValue extends BackboneElement {
  /** The path to the element to be set dynamically. */
  path?: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** An expression that provides the dynamic value for the customization. */
  expression?: Expression;
}
/** Dynamic aspects of the definition. */
export const PlanDefinitionActionDynamicValue: FhirSchema<PlanDefinitionActionDynamicValue> = backbone(
  'PlanDefinitionActionDynamicValue',
  'Dynamic aspects of the definition.',
  () => ({
    path: one(string, 'The path to the element to be set dynamically.'),
    expression: one(Expression, 'An expression that provides the dynamic value for the customization.'),
  })
);

/** Action defined by the plan. */
export interface PlanDefinitionAction extends BackboneElement {
  /** User-visible prefix for the action (e.g. 1. or A.). */
  prefix?: string;
  /** The id and the extensions of prefix. */
  _prefix?: Element;
  /** User-visible title. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Brief description of the action. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Static text equivalent of the action, used if the dynamic aspects cannot be interpreted by the receiving system. */
  textEquivalent?: string;
  /** The id and the extensions of textEquivalent. */
  _textEquivalent?: Element;
  /** Indicates how quickly the action should be addressed with respect to other actions. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** Code representing the meaning of the action or sub-actions. */
  code?: CodeableConcept[];
  /** Why the action should be performed. */
  reason?: CodeableConcept[];
  /** Supporting documentation for the intended performer of the action. */
  documentation?: RelatedArtifact[];
  /** What goals this action supports. */
  goalId?: string[];
  /** The id and the extensions of goalId. */
  _goalId?: (Element | null)[];
  /** Type of individual the action is focused on. Refers to: Group. */
  subjectCodeableConcept?: CodeableConcept;
  /** Type of individual the action is focused on. Refers to: Group. */
  subjectReference?: Reference;
  /** When the action should be triggered. */
  trigger?: TriggerDefinition[];
  /** Whether or not the action is applicable. */
  condition?: PlanDefinitionActionCondition[];
  /** Input data requirements. */
  input?: DataRequirement[];
  /** Output data definition. */
  output?: DataRequirement[];
  /** Relationship to another action. */
  relatedAction?: PlanDefinitionActionRelatedAction[];
  /** When the action should take place. */
  timingDateTime?: string;
  /** The id and the extensions of timingDateTime. */
  _timingDateTime?: Element;
  /** When the action should take place. */
  timingAge?: Quantity;
  /** When the action should take place. */
  timingPeriod?: Period;
  /** When the action should take place. */
  timingDuration?: Quantity;
  /** When the action should take place. */
  timingRange?: Range;
  /** When the action should take place. */
  timingTiming?: Timing;
  /** Who should participate in the action. */
  participant?: PlanDefinitionActionParticipant[];
  /** The type of action to perform (create, update, remove). */
  type?: CodeableConcept;
  /** Defines the grouping behavior for the action and its children. */
  groupingBehavior?: 'visual-group' | 'logical-group' | 'sentence-group';
  /** The id and the extensions of groupingBehavior. */
  _groupingBehavior?: Element;
  /** Defines the selection behavior for the action and its children. */
  selectionBehavior?: 'any' | 'all' | 'all-or-none' | 'exactly-one' | 'at-most-one' | 'one-or-more';
  /** The id and the extensions of selectionBehavior. */
  _selectionBehavior?: Element;
  /** Defines the required behavior for the action. */
  requiredBehavior?: 'must' | 'could' | 'must-unless-documented';
  /** The id and the extensions of requiredBehavior. */
  _requiredBehavior?: Element;
  /** Defines whether the action should usually be preselected. */
  precheckBehavior?: 'yes' | 'no';
  /** The id and the extensions of precheckBehavior. */
  _precheckBehavior?: Element;
  /** Defines whether the action can be selected multiple times. */
  cardinalityBehavior?: 'single' | 'multiple';
  /** The id and the extensions of cardinalityBehavior. */
  _cardinalityBehavior?: Element;
  /** Description of the activity to be performed. Refers to: ActivityDefinition, PlanDefinition, Questionnaire. */
  definitionCanonical?: string;
  /** The id and the extensions of definitionCanonical. */
  _definitionCanonical?: Element;
  /** Description of the activity to be performed. Refers to: ActivityDefinition, PlanDefinition, Questionnaire. */
  definitionUri?: string;
  /** The id and the extensions of definitionUri. */
  _definitionUri?: Element;
  /** Transform to apply the template. Refers to: StructureMap. */
  transform?: string;
  /** The id and the extensions of transform. */
  _transform?: Element;
  /** Dynamic aspects of the definition. */
  dynamicValue?: PlanDefinitionActionDynamicValue[];
  /** A sub-action. */
  action?: PlanDefinitionAction[];
}
/** Action defined by the plan. */
export const PlanDefinitionAction: FhirSchema<PlanDefinitionAction> = backbone(
  'PlanDefinitionAction',
  'Action defined by the plan.',
  () => ({
    prefix: one(string, 'User-visible prefix for the action (e.g. 1. or A.).'),
    title: one(string, 'User-visible title.'),
    description: one(string, 'Brief description of the action.'),
    textEquivalent: one(
      string,
      'Static text equivalent of the action, used if the dynamic aspects cannot be interpreted by the receiving system.'
    ),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the action should be addressed with respect to other actions.'
    ),
    code: many(CodeableConcept, 'Code representing the meaning of the action or sub-actions.'),
    reason: many(CodeableConcept, 'Why the action should be performed.'),
    documentation: many(
      RelatedArtifact,
      'Supporting documentation for the intended performer of the action.'
    ),
    goalId: many(id, 'What goals this action supports.'),
    subjectCodeableConcept: one(
      CodeableConcept,
      'Type of individual the action is focused on. Refers to: Group.'
    ),
    subjectReference: one(Reference, 'Type of individual the action is focused on. Refers to: Group.'),
    trigger: many(TriggerDefinition, 'When the action should be triggered.'),
    condition: many(PlanDefinitionActionCondition, 'Whether or not the action is applicable.'),
    input: many(DataRequirement, 'Input data requirements.'),
    output: many(DataRequirement, 'Output data definition.'),
    relatedAction: many(PlanDefinitionActionRelatedAction, 'Relationship to another action.'),
    timingDateTime: one(dateTime, 'When the action should take place.'),
    timingAge: one(Quantity, 'When the action should take place.'),
    timingPeriod: one(Period, 'When the action should take place.'),
    timingDuration: one(Quantity, 'When the action should take place.'),
    timingRange: one(Range, 'When the action should take place.'),
    timingTiming: one(Timing, 'When the action should take place.'),
    participant: many(PlanDefinitionActionParticipant, 'Who should participate in the action.'),
    type: one(CodeableConcept, 'The type of action to perform (create, update, remove).'),
    groupingBehavior: one(
      oneOf('visual-group', 'logical-group', 'sentence-group'),
      'Defines the grouping behavior for the action and its children.'
    ),
    selectionBehavior: one(
      oneOf('any', 'all', 'all-or-none', 'exactly-one', 'at-most-one', 'one-or-more'),
      'Defines the selection behavior for the action and its children.'
    ),
    requiredBehavior: one(
      oneOf('must', 'could', 'must-unless-documented'),
      'Defines the required behavior for the action.'
    ),
    precheckBehavior: one(oneOf('yes', 'no'), 'Defines whether the action should usually be preselected.'),
    cardinalityBehavior: one(
      oneOf('single', 'multiple'),
      'Defines whether the action can be selected multiple times.'
    ),
    definitionCanonical: one(
      canonical,
      'Description of the activity to be performed. Refers to: ActivityDefinition, PlanDefinition, Questionnaire.'
    ),
    definitionUri: one(
      uri,
      'Description of the activity to be performed. Refers to: ActivityDefinition, PlanDefinition, Questionnaire.'
    ),
    transform: one(canonical, 'Transform to apply the template. Refers to: StructureMap.'),
    dynamicValue: many(PlanDefinitionActionDynamicValue, 'Dynamic aspects of the definition.'),
    action: many(itself('PlanDefinitionAction'), 'A sub-action.'),
  }),
  {
    choices: {
      'subject[x]': ['subjectCodeableConcept', 'subjectReference'],
      'timing[x]': [
        'timingDateTime',
        'timingAge',
        'timingPeriod',
        'timingDuration',
        'timingRange',
        'timingTiming',
      ],
      'definition[x]': ['definitionCanonical', 'definitionUri'],
    },
  }
);

/** This resource allows for the definition of various types of plans as a sharable, consumable, and executable artifact. */
export interface PlanDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'PlanDefinition';
  /** Canonical identifier for this plan definition, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the plan definition. */
  identifier?: Identifier[];
  /** Business version of the plan definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this plan definition (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this plan definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Subordinate title of the plan definition. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** A high-level category for the plan definition that distinguishes the kinds of systems that would be interested in the plan definition. */
  type?: CodeableConcept;
  /** The status of this plan definition. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Type of individual the plan definition is focused on. Refers to: Group. */
  subjectCodeableConcept?: CodeableConcept;
  /** Type of individual the plan definition is focused on. Refers to: Group. */
  subjectReference?: Reference;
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
  /** Natural language description of the plan definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for plan definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this plan definition is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Describes the clinical usage of the plan. */
  usage?: string;
  /** The id and the extensions of usage. */
  _usage?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the plan definition was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the plan definition was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the plan definition is expected to be used. */
  effectivePeriod?: Period;
  /** E.g. Education, Treatment, Assessment. */
  topic?: CodeableConcept[];
  /** Who authored the content. */
  author?: ContactDetail[];
  /** Who edited the content. */
  editor?: ContactDetail[];
  /** Who reviewed the content. */
  reviewer?: ContactDetail[];
  /** Who endorsed the content. */
  endorser?: ContactDetail[];
  /** Additional documentation, citations. */
  relatedArtifact?: RelatedArtifact[];
  /** Logic used by the plan definition. Refers to: Library. */
  library?: string[];
  /** The id and the extensions of library. */
  _library?: (Element | null)[];
  /** What the plan is trying to accomplish. */
  goal?: PlanDefinitionGoal[];
  /** Action defined by the plan. */
  action?: PlanDefinitionAction[];
}
/** This resource allows for the definition of various types of plans as a sharable, consumable, and executable artifact. */
export const PlanDefinition: FhirSchema<PlanDefinition> = domainResource(
  'PlanDefinition',
  'This resource allows for the definition of various types of plans as a sharable, consumable, and executable artifact.',
  () => ({
    url: one(uri, 'Canonical identifier for this plan definition, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the plan definition.'),
    version: one(string, 'Business version of the plan definition.'),
    name: one(string, 'Name for this plan definition (computer friendly).'),
    title: one(string, 'Name for this plan definition (human friendly).'),
    subtitle: one(string, 'Subordinate title of the plan definition.'),
    type: one(
      CodeableConcept,
      'A high-level category for the plan definition that distinguishes the kinds of systems that would be interested in the plan definition.'
    ),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this plan definition.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    subjectCodeableConcept: one(
      CodeableConcept,
      'Type of individual the plan definition is focused on. Refers to: Group.'
    ),
    subjectReference: one(
      Reference,
      'Type of individual the plan definition is focused on. Refers to: Group.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the plan definition.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for plan definition (if applicable).'),
    purpose: one(markdown, 'Why this plan definition is defined.'),
    usage: one(string, 'Describes the clinical usage of the plan.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the plan definition was approved by publisher.'),
    lastReviewDate: one(date, 'When the plan definition was last reviewed.'),
    effectivePeriod: one(Period, 'When the plan definition is expected to be used.'),
    topic: many(CodeableConcept, 'E.g. Education, Treatment, Assessment.'),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations.'),
    library: many(canonical, 'Logic used by the plan definition. Refers to: Library.'),
    goal: many(PlanDefinitionGoal, 'What the plan is trying to accomplish.'),
    action: many(PlanDefinitionAction, 'Action defined by the plan.'),
  }),
  {
    required: ['status'],
    choices: { 'subject[x]': ['subjectCodeableConcept', 'subjectReference'] },
  }
);
