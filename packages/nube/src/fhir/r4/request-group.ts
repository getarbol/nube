// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { canonical, choice, dateTime, id, itself, listedCode, many, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Expression, Identifier, Period, Quantity, Range, Reference, RelatedArtifact, Timing } from './datatypes';

/** Whether or not the action is applicable. */
export type RequestGroupActionCondition = R4.RequestGroupActionCondition;
export const RequestGroupActionCondition: FhirSchema<RequestGroupActionCondition> = backbone("RequestGroupActionCondition", "Whether or not the action is applicable.", () => ({
  kind: required(one(listedCode("applicability", "start", "stop"), "The kind of condition.")),
  expression: one(Expression, "Boolean-valued expression."),
}));

/** Relationship to another action. */
export type RequestGroupActionRelatedAction = R4.RequestGroupActionRelatedAction;
export const RequestGroupActionRelatedAction: FhirSchema<RequestGroupActionRelatedAction> = backbone("RequestGroupActionRelatedAction", "Relationship to another action.", () => ({
  actionId: required(one(id, "What action this is related to.")),
  relationship: required(one(listedCode("before-start", "before", "before-end", "concurrent-with-start", "concurrent", "concurrent-with-end", "after-start", "after", "after-end"), "The relationship of this action to the related action.")),
  offset: choice({ Duration: Quantity, Range }, "Time offset for the relationship."),
}));

/** Proposed actions, if any. */
export type RequestGroupAction = R4.RequestGroupAction;
export const RequestGroupAction: FhirSchema<RequestGroupAction> = backbone("RequestGroupAction", "Proposed actions, if any.", () => ({
  prefix: one(string, "User-visible prefix for the action (e.g. 1. or A.)."),
  title: one(string, "User-visible title."),
  description: one(string, "Short description of the action."),
  textEquivalent: one(string, "Static text equivalent of the action, used if the dynamic aspects cannot be interpreted by the receiving system."),
  priority: one(listedCode("routine", "urgent", "asap", "stat"), "Indicates how quickly the action should be addressed with respect to other actions."),
  code: many(CodeableConcept, "Code representing the meaning of the action or sub-actions."),
  documentation: many(RelatedArtifact, "Supporting documentation for the intended performer of the action."),
  condition: many(RequestGroupActionCondition),
  relatedAction: many(RequestGroupActionRelatedAction),
  timing: choice({ dateTime, Age: Quantity, Period, Duration: Quantity, Range, Timing }, "When the action should take place."),
  participant: many(Reference, "Who should perform the action. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device."),
  type: one(CodeableConcept, "The type of action to perform (create, update, remove)."),
  groupingBehavior: one(listedCode("visual-group", "logical-group", "sentence-group"), "Defines the grouping behavior for the action and its children."),
  selectionBehavior: one(listedCode("any", "all", "all-or-none", "exactly-one", "at-most-one", "one-or-more"), "Defines the selection behavior for the action and its children."),
  requiredBehavior: one(listedCode("must", "could", "must-unless-documented"), "Defines expectations around whether an action is required."),
  precheckBehavior: one(listedCode("yes", "no"), "Defines whether the action should usually be preselected."),
  cardinalityBehavior: one(listedCode("single", "multiple"), "Defines whether the action can be selected multiple times."),
  resource: one(Reference, "The target of the action."),
  action: many(itself("RequestGroupAction"), "Sub action."),
}));

/** A group of related requests that can be used to capture intended activities that have inter-dependencies such as "give this medication after that one". */
export type RequestGroup = R4.RequestGroup;
export const RequestGroup: FhirSchema<RequestGroup> = domainResource("RequestGroup", "A group of related requests that can be used to capture intended activities that have inter-dependencies such as \"give this medication after that one\".", () => ({
  identifier: many(Identifier, "Business identifier."),
  instantiatesCanonical: many(canonical, "Instantiates FHIR protocol or definition."),
  instantiatesUri: many(uri, "Instantiates external protocol or definition."),
  basedOn: many(Reference, "Fulfills plan, proposal, or order."),
  replaces: many(Reference, "Request(s) replaced by this request."),
  groupIdentifier: one(Identifier, "Composite request this is part of."),
  status: required(one(listedCode("draft", "active", "on-hold", "revoked", "completed", "entered-in-error", "unknown"), "The current state of the request.")),
  intent: required(one(listedCode("proposal", "plan", "directive", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"), "Indicates the level of authority/intentionality associated with the request and where the request fits into the workflow chain.")),
  priority: one(listedCode("routine", "urgent", "asap", "stat"), "Indicates how quickly the request should be addressed with respect to other requests."),
  code: one(CodeableConcept, "What's being requested/ordered."),
  subject: one(Reference, "Who the request group is about. Refers to: Patient, Group."),
  encounter: one(Reference, "Created as part of. Refers to: Encounter."),
  authoredOn: one(dateTime, "When the request group was authored."),
  author: one(Reference, "Device or practitioner that authored the request group. Refers to: Device, Practitioner, PractitionerRole."),
  reasonCode: many(CodeableConcept, "Why the request group is needed."),
  reasonReference: many(Reference, "Why the request group is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference."),
  note: many(Annotation, "Additional notes about the response."),
  action: many(RequestGroupAction),
}));

