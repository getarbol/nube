// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, id, itself, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  Expression,
  Identifier,
  Period,
  Quantity,
  Range,
  Reference,
  RelatedArtifact,
  Timing,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Whether or not the action is applicable. */
export interface RequestGroupActionCondition extends BackboneElement {
  /** The kind of condition. */
  kind: 'applicability' | 'start' | 'stop';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Boolean-valued expression. */
  expression?: Expression;
}
/** Whether or not the action is applicable. */
export const RequestGroupActionCondition: FhirSchema<RequestGroupActionCondition> = backbone(
  'RequestGroupActionCondition',
  'Whether or not the action is applicable.',
  () => ({
    kind: one(oneOf('applicability', 'start', 'stop'), 'The kind of condition.'),
    expression: one(Expression, 'Boolean-valued expression.'),
  }),
  { required: ['kind'] }
);

/** Relationship to another action. */
export interface RequestGroupActionRelatedAction extends BackboneElement {
  /** What action this is related to. */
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
export const RequestGroupActionRelatedAction: FhirSchema<RequestGroupActionRelatedAction> = backbone(
  'RequestGroupActionRelatedAction',
  'Relationship to another action.',
  () => ({
    actionId: one(id, 'What action this is related to.'),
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

/** Proposed actions, if any. */
export interface RequestGroupAction extends BackboneElement {
  /** User-visible prefix for the action (e.g. 1. or A.). */
  prefix?: string;
  /** The id and the extensions of prefix. */
  _prefix?: Element;
  /** User-visible title. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Short description of the action. */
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
  /** Supporting documentation for the intended performer of the action. */
  documentation?: RelatedArtifact[];
  /** Whether or not the action is applicable. */
  condition?: RequestGroupActionCondition[];
  /** Relationship to another action. */
  relatedAction?: RequestGroupActionRelatedAction[];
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
  /** Who should perform the action. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device. */
  participant?: Reference[];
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
  /** Defines expectations around whether an action is required. */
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
  /** The target of the action. */
  resource?: Reference;
  /** Sub action. */
  action?: RequestGroupAction[];
}
/** Proposed actions, if any. */
export const RequestGroupAction: FhirSchema<RequestGroupAction> = backbone(
  'RequestGroupAction',
  'Proposed actions, if any.',
  () => ({
    prefix: one(string, 'User-visible prefix for the action (e.g. 1. or A.).'),
    title: one(string, 'User-visible title.'),
    description: one(string, 'Short description of the action.'),
    textEquivalent: one(
      string,
      'Static text equivalent of the action, used if the dynamic aspects cannot be interpreted by the receiving system.'
    ),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the action should be addressed with respect to other actions.'
    ),
    code: many(CodeableConcept, 'Code representing the meaning of the action or sub-actions.'),
    documentation: many(
      RelatedArtifact,
      'Supporting documentation for the intended performer of the action.'
    ),
    condition: many(RequestGroupActionCondition, 'Whether or not the action is applicable.'),
    relatedAction: many(RequestGroupActionRelatedAction, 'Relationship to another action.'),
    timingDateTime: one(dateTime, 'When the action should take place.'),
    timingAge: one(Quantity, 'When the action should take place.'),
    timingPeriod: one(Period, 'When the action should take place.'),
    timingDuration: one(Quantity, 'When the action should take place.'),
    timingRange: one(Range, 'When the action should take place.'),
    timingTiming: one(Timing, 'When the action should take place.'),
    participant: many(
      Reference,
      'Who should perform the action. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device.'
    ),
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
      'Defines expectations around whether an action is required.'
    ),
    precheckBehavior: one(oneOf('yes', 'no'), 'Defines whether the action should usually be preselected.'),
    cardinalityBehavior: one(
      oneOf('single', 'multiple'),
      'Defines whether the action can be selected multiple times.'
    ),
    resource: one(Reference, 'The target of the action.'),
    action: many(itself('RequestGroupAction'), 'Sub action.'),
  }),
  {
    choices: {
      'timing[x]': [
        'timingDateTime',
        'timingAge',
        'timingPeriod',
        'timingDuration',
        'timingRange',
        'timingTiming',
      ],
    },
  }
);

/** A group of related requests that can be used to capture intended activities that have inter-dependencies such as "give this medication after that one". */
export interface RequestGroup extends DomainResource {
  /** Which resource it is. */
  resourceType: 'RequestGroup';
  /** Business identifier. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** Fulfills plan, proposal, or order. */
  basedOn?: Reference[];
  /** Request(s) replaced by this request. */
  replaces?: Reference[];
  /** Composite request this is part of. */
  groupIdentifier?: Identifier;
  /** The current state of the request. */
  status: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Indicates the level of authority/intentionality associated with the request and where the request fits into the workflow chain. */
  intent:
    | 'proposal'
    | 'plan'
    | 'directive'
    | 'order'
    | 'original-order'
    | 'reflex-order'
    | 'filler-order'
    | 'instance-order'
    | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** Indicates how quickly the request should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** What's being requested/ordered. */
  code?: CodeableConcept;
  /** Who the request group is about. Refers to: Patient, Group. */
  subject?: Reference;
  /** Created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** When the request group was authored. */
  authoredOn?: string;
  /** The id and the extensions of authoredOn. */
  _authoredOn?: Element;
  /** Device or practitioner that authored the request group. Refers to: Device, Practitioner, PractitionerRole. */
  author?: Reference;
  /** Why the request group is needed. */
  reasonCode?: CodeableConcept[];
  /** Why the request group is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Additional notes about the response. */
  note?: Annotation[];
  /** Proposed actions, if any. */
  action?: RequestGroupAction[];
}
/** A group of related requests that can be used to capture intended activities that have inter-dependencies such as "give this medication after that one". */
export const RequestGroup: FhirSchema<RequestGroup> = domainResource(
  'RequestGroup',
  'A group of related requests that can be used to capture intended activities that have inter-dependencies such as "give this medication after that one".',
  () => ({
    identifier: many(Identifier, 'Business identifier.'),
    instantiatesCanonical: many(canonical, 'Instantiates FHIR protocol or definition.'),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(Reference, 'Fulfills plan, proposal, or order.'),
    replaces: many(Reference, 'Request(s) replaced by this request.'),
    groupIdentifier: one(Identifier, 'Composite request this is part of.'),
    status: one(
      oneOf('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'),
      'The current state of the request.'
    ),
    intent: one(
      oneOf(
        'proposal',
        'plan',
        'directive',
        'order',
        'original-order',
        'reflex-order',
        'filler-order',
        'instance-order',
        'option'
      ),
      'Indicates the level of authority/intentionality associated with the request and where the request fits into the workflow chain.'
    ),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the request should be addressed with respect to other requests.'
    ),
    code: one(CodeableConcept, "What's being requested/ordered."),
    subject: one(Reference, 'Who the request group is about. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Created as part of. Refers to: Encounter.'),
    authoredOn: one(dateTime, 'When the request group was authored.'),
    author: one(
      Reference,
      'Device or practitioner that authored the request group. Refers to: Device, Practitioner, PractitionerRole.'
    ),
    reasonCode: many(CodeableConcept, 'Why the request group is needed.'),
    reasonReference: many(
      Reference,
      'Why the request group is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    note: many(Annotation, 'Additional notes about the response.'),
    action: many(RequestGroupAction, 'Proposed actions, if any.'),
  }),
  { required: ['status', 'intent'] }
);
