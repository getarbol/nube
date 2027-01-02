// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, choice, date, dateTime, id, itself, listedCode, many, markdown, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, DataRequirement, Expression, Identifier, Period, Quantity, Range, Reference, RelatedArtifact, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** Target outcome for the goal. */
export type PlanDefinitionGoalTarget = R4.PlanDefinitionGoalTarget;
export const PlanDefinitionGoalTarget: FhirSchema<PlanDefinitionGoalTarget> = backbone("PlanDefinitionGoalTarget", "Target outcome for the goal.", () => ({
  measure: one(CodeableConcept, "The parameter whose value is to be tracked."),
  detail: choice({ Quantity, Range, CodeableConcept }, "The target value to be achieved."),
  due: one(Quantity, "Reach goal within."),
}));

/** What the plan is trying to accomplish. */
export type PlanDefinitionGoal = R4.PlanDefinitionGoal;
export const PlanDefinitionGoal: FhirSchema<PlanDefinitionGoal> = backbone("PlanDefinitionGoal", "What the plan is trying to accomplish.", () => ({
  category: one(CodeableConcept, "E.g. Treatment, dietary, behavioral."),
  description: required(one(CodeableConcept, "Code or text describing the goal.")),
  priority: one(CodeableConcept, "Identifies the expected level of importance associated with reaching/sustaining the defined goal."),
  start: one(CodeableConcept, "When goal pursuit begins."),
  addresses: many(CodeableConcept, "What does the goal address."),
  documentation: many(RelatedArtifact, "Supporting documentation for the goal."),
  target: many(PlanDefinitionGoalTarget),
}));

/** Whether or not the action is applicable. */
export type PlanDefinitionActionCondition = R4.PlanDefinitionActionCondition;
export const PlanDefinitionActionCondition: FhirSchema<PlanDefinitionActionCondition> = backbone("PlanDefinitionActionCondition", "Whether or not the action is applicable.", () => ({
  kind: required(one(listedCode("applicability", "start", "stop"), "The kind of condition.")),
  expression: one(Expression, "Boolean-valued expression."),
}));

/** Relationship to another action. */
export type PlanDefinitionActionRelatedAction = R4.PlanDefinitionActionRelatedAction;
export const PlanDefinitionActionRelatedAction: FhirSchema<PlanDefinitionActionRelatedAction> = backbone("PlanDefinitionActionRelatedAction", "Relationship to another action.", () => ({
  actionId: required(one(id, "What action is this related to.")),
  relationship: required(one(listedCode("before-start", "before", "before-end", "concurrent-with-start", "concurrent", "concurrent-with-end", "after-start", "after", "after-end"), "The relationship of this action to the related action.")),
  offset: choice({ Duration: Quantity, Range }, "Time offset for the relationship."),
}));

/** Who should participate in the action. */
export type PlanDefinitionActionParticipant = R4.PlanDefinitionActionParticipant;
export const PlanDefinitionActionParticipant: FhirSchema<PlanDefinitionActionParticipant> = backbone("PlanDefinitionActionParticipant", "Who should participate in the action.", () => ({
  type: required(one(listedCode("patient", "practitioner", "related-person", "device"), "The type of participant in the action.")),
  role: one(CodeableConcept, "E.g. Nurse, Surgeon, Parent."),
}));

/** Dynamic aspects of the definition. */
export type PlanDefinitionActionDynamicValue = R4.PlanDefinitionActionDynamicValue;
export const PlanDefinitionActionDynamicValue: FhirSchema<PlanDefinitionActionDynamicValue> = backbone("PlanDefinitionActionDynamicValue", "Dynamic aspects of the definition.", () => ({
  path: one(string, "The path to the element to be set dynamically."),
  expression: one(Expression, "An expression that provides the dynamic value for the customization."),
}));

/** Action defined by the plan. */
export type PlanDefinitionAction = R4.PlanDefinitionAction;
export const PlanDefinitionAction: FhirSchema<PlanDefinitionAction> = backbone("PlanDefinitionAction", "Action defined by the plan.", () => ({
  prefix: one(string, "User-visible prefix for the action (e.g. 1. or A.)."),
  title: one(string, "User-visible title."),
  description: one(string, "Brief description of the action."),
  textEquivalent: one(string, "Static text equivalent of the action, used if the dynamic aspects cannot be interpreted by the receiving system."),
  priority: one(listedCode("routine", "urgent", "asap", "stat"), "Indicates how quickly the action should be addressed with respect to other actions."),
  code: many(CodeableConcept, "Code representing the meaning of the action or sub-actions."),
  reason: many(CodeableConcept, "Why the action should be performed."),
  documentation: many(RelatedArtifact, "Supporting documentation for the intended performer of the action."),
  goalId: many(id, "What goals this action supports."),
  subject: choice({ CodeableConcept, Reference }, "Type of individual the action is focused on. Refers to: Group."),
  trigger: many(TriggerDefinition, "When the action should be triggered."),
  condition: many(PlanDefinitionActionCondition),
  input: many(DataRequirement, "Input data requirements."),
  output: many(DataRequirement, "Output data definition."),
  relatedAction: many(PlanDefinitionActionRelatedAction),
  timing: choice({ dateTime, Age: Quantity, Period, Duration: Quantity, Range, Timing }, "When the action should take place."),
  participant: many(PlanDefinitionActionParticipant),
  type: one(CodeableConcept, "The type of action to perform (create, update, remove)."),
  groupingBehavior: one(listedCode("visual-group", "logical-group", "sentence-group"), "Defines the grouping behavior for the action and its children."),
  selectionBehavior: one(listedCode("any", "all", "all-or-none", "exactly-one", "at-most-one", "one-or-more"), "Defines the selection behavior for the action and its children."),
  requiredBehavior: one(listedCode("must", "could", "must-unless-documented"), "Defines the required behavior for the action."),
  precheckBehavior: one(listedCode("yes", "no"), "Defines whether the action should usually be preselected."),
  cardinalityBehavior: one(listedCode("single", "multiple"), "Defines whether the action can be selected multiple times."),
  definition: choice({ canonical, uri }, "Description of the activity to be performed. Refers to: ActivityDefinition, PlanDefinition, Questionnaire."),
  transform: one(canonical, "Transform to apply the template. Refers to: StructureMap."),
  dynamicValue: many(PlanDefinitionActionDynamicValue),
  action: many(itself("PlanDefinitionAction"), "A sub-action."),
}));

/** This resource allows for the definition of various types of plans as a sharable, consumable, and executable artifact. */
export type PlanDefinition = R4.PlanDefinition;
export const PlanDefinition: FhirSchema<PlanDefinition> = domainResource("PlanDefinition", "This resource allows for the definition of various types of plans as a sharable, consumable, and executable artifact.", () => ({
  url: one(uri, "Canonical identifier for this plan definition, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the plan definition."),
  version: one(string, "Business version of the plan definition."),
  name: one(string, "Name for this plan definition (computer friendly)."),
  title: one(string, "Name for this plan definition (human friendly)."),
  subtitle: one(string, "Subordinate title of the plan definition."),
  type: one(CodeableConcept, "A high-level category for the plan definition that distinguishes the kinds of systems that would be interested in the plan definition."),
  status: required(one(listedCode("draft", "active", "retired", "unknown"), "The status of this plan definition.")),
  experimental: one(boolean, "For testing purposes, not real usage."),
  subject: choice({ CodeableConcept, Reference }, "Type of individual the plan definition is focused on. Refers to: Group."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the plan definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for plan definition (if applicable)."),
  purpose: one(markdown, "Why this plan definition is defined."),
  usage: one(string, "Describes the clinical usage of the plan."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the plan definition was approved by publisher."),
  lastReviewDate: one(date, "When the plan definition was last reviewed."),
  effectivePeriod: one(Period, "When the plan definition is expected to be used."),
  topic: many(CodeableConcept, "E.g. Education, Treatment, Assessment."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations."),
  library: many(canonical, "Logic used by the plan definition. Refers to: Library."),
  goal: many(PlanDefinitionGoal),
  action: many(PlanDefinitionAction),
}));

