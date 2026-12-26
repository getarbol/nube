// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, date, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Range, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Target outcome for the goal. */
export interface GoalTarget extends BackboneElement {
  /** The parameter whose value is being tracked. */
  measure?: CodeableConcept;
  /** The target value to be achieved. */
  detailQuantity?: Quantity;
  /** The target value to be achieved. */
  detailRange?: Range;
  /** The target value to be achieved. */
  detailCodeableConcept?: CodeableConcept;
  /** The target value to be achieved. */
  detailString?: string;
  /** The id and the extensions of detailString. */
  _detailString?: Element;
  /** The target value to be achieved. */
  detailBoolean?: boolean;
  /** The id and the extensions of detailBoolean. */
  _detailBoolean?: Element;
  /** The target value to be achieved. */
  detailInteger?: number;
  /** The id and the extensions of detailInteger. */
  _detailInteger?: Element;
  /** The target value to be achieved. */
  detailRatio?: Ratio;
  /** Reach goal on or before. */
  dueDate?: string;
  /** The id and the extensions of dueDate. */
  _dueDate?: Element;
  /** Reach goal on or before. */
  dueDuration?: Quantity;
}
/** Target outcome for the goal. */
export const GoalTarget: FhirSchema<GoalTarget> = backbone(
  'GoalTarget',
  'Target outcome for the goal.',
  () => ({
    measure: one(CodeableConcept, 'The parameter whose value is being tracked.'),
    detailQuantity: one(Quantity, 'The target value to be achieved.'),
    detailRange: one(Range, 'The target value to be achieved.'),
    detailCodeableConcept: one(CodeableConcept, 'The target value to be achieved.'),
    detailString: one(string, 'The target value to be achieved.'),
    detailBoolean: one(boolean, 'The target value to be achieved.'),
    detailInteger: one(integer, 'The target value to be achieved.'),
    detailRatio: one(Ratio, 'The target value to be achieved.'),
    dueDate: one(date, 'Reach goal on or before.'),
    dueDuration: one(Quantity, 'Reach goal on or before.'),
  }),
  {
    choices: {
      'detail[x]': [
        'detailQuantity',
        'detailRange',
        'detailCodeableConcept',
        'detailString',
        'detailBoolean',
        'detailInteger',
        'detailRatio',
      ],
      'due[x]': ['dueDate', 'dueDuration'],
    },
  }
);

/** Describes the intended objective(s) for a patient, group or organization care, for example, weight loss, restoring an activity of daily living, obtaining herd immunity via immunization, meeting a process improvement objective, etc. */
export interface Goal extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Goal';
  /** External Ids for this goal. */
  identifier?: Identifier[];
  /** The state of the goal throughout its lifecycle. */
  lifecycleStatus:
    | 'proposed'
    | 'planned'
    | 'accepted'
    | 'active'
    | 'on-hold'
    | 'completed'
    | 'cancelled'
    | 'entered-in-error'
    | 'rejected';
  /** The id and the extensions of lifecycleStatus. */
  _lifecycleStatus?: Element;
  /** Describes the progression, or lack thereof, towards the goal against the target. */
  achievementStatus?: CodeableConcept;
  /** E.g. Treatment, dietary, behavioral, etc. */
  category?: CodeableConcept[];
  /** Identifies the mutually agreed level of importance associated with reaching/sustaining the goal. */
  priority?: CodeableConcept;
  /** Code or text describing goal. */
  description: CodeableConcept;
  /** Who this goal is intended for. Refers to: Patient, Group, Organization. */
  subject: Reference;
  /** When goal pursuit begins. */
  startDate?: string;
  /** The id and the extensions of startDate. */
  _startDate?: Element;
  /** When goal pursuit begins. */
  startCodeableConcept?: CodeableConcept;
  /** Target outcome for the goal. */
  target?: GoalTarget[];
  /** When goal status took effect. */
  statusDate?: string;
  /** The id and the extensions of statusDate. */
  _statusDate?: Element;
  /** Reason for current status. */
  statusReason?: string;
  /** The id and the extensions of statusReason. */
  _statusReason?: Element;
  /** Who's responsible for creating Goal? Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson. */
  expressedBy?: Reference;
  /** Issues addressed by this goal. Refers to: Condition, Observation, MedicationStatement, NutritionOrder, ServiceRequest, RiskAssessment. */
  addresses?: Reference[];
  /** Comments about the goal. */
  note?: Annotation[];
  /** What result was achieved regarding the goal? */
  outcomeCode?: CodeableConcept[];
  /** Observation that resulted from goal. Refers to: Observation. */
  outcomeReference?: Reference[];
}
/** Describes the intended objective(s) for a patient, group or organization care, for example, weight loss, restoring an activity of daily living, obtaining herd immunity via immunization, meeting a process improvement objective, etc. */
export const Goal: FhirSchema<Goal> = domainResource(
  'Goal',
  'Describes the intended objective(s) for a patient, group or organization care, for example, weight loss, restoring an activity of daily living, obtaining herd immunity via immunization, meeting a process improvement objective, etc.',
  () => ({
    identifier: many(Identifier, 'External Ids for this goal.'),
    lifecycleStatus: one(
      oneOf(
        'proposed',
        'planned',
        'accepted',
        'active',
        'on-hold',
        'completed',
        'cancelled',
        'entered-in-error',
        'rejected'
      ),
      'The state of the goal throughout its lifecycle.'
    ),
    achievementStatus: one(
      CodeableConcept,
      'Describes the progression, or lack thereof, towards the goal against the target.'
    ),
    category: many(CodeableConcept, 'E.g. Treatment, dietary, behavioral, etc.'),
    priority: one(
      CodeableConcept,
      'Identifies the mutually agreed level of importance associated with reaching/sustaining the goal.'
    ),
    description: one(CodeableConcept, 'Code or text describing goal.'),
    subject: one(Reference, 'Who this goal is intended for. Refers to: Patient, Group, Organization.'),
    startDate: one(date, 'When goal pursuit begins.'),
    startCodeableConcept: one(CodeableConcept, 'When goal pursuit begins.'),
    target: many(GoalTarget, 'Target outcome for the goal.'),
    statusDate: one(date, 'When goal status took effect.'),
    statusReason: one(string, 'Reason for current status.'),
    expressedBy: one(
      Reference,
      "Who's responsible for creating Goal? Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson."
    ),
    addresses: many(
      Reference,
      'Issues addressed by this goal. Refers to: Condition, Observation, MedicationStatement, NutritionOrder, ServiceRequest, RiskAssessment.'
    ),
    note: many(Annotation, 'Comments about the goal.'),
    outcomeCode: many(CodeableConcept, 'What result was achieved regarding the goal?'),
    outcomeReference: many(Reference, 'Observation that resulted from goal. Refers to: Observation.'),
  }),
  {
    required: ['lifecycleStatus', 'description', 'subject'],
    choices: { 'start[x]': ['startDate', 'startCodeableConcept'] },
  }
);
