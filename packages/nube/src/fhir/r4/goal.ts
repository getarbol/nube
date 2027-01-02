// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, date, integer, listedCode, many, one, required, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Range, Ratio, Reference } from './datatypes';

/** Target outcome for the goal. */
export type GoalTarget = R4.GoalTarget;
export const GoalTarget: FhirSchema<GoalTarget> = backbone("GoalTarget", "Target outcome for the goal.", () => ({
  measure: one(CodeableConcept, "The parameter whose value is being tracked."),
  detail: choice({ Quantity, Range, CodeableConcept, string, boolean, integer, Ratio }, "The target value to be achieved."),
  due: choice({ date, Duration: Quantity }, "Reach goal on or before."),
}));

/** Describes the intended objective(s) for a patient, group or organization care, for example, weight loss, restoring an activity of daily living, obtaining herd immunity via immunization, meeting a process improvement objective, etc. */
export type Goal = R4.Goal;
export const Goal: FhirSchema<Goal> = domainResource("Goal", "Describes the intended objective(s) for a patient, group or organization care, for example, weight loss, restoring an activity of daily living, obtaining herd immunity via immunization, meeting a process improvement objective, etc.", () => ({
  identifier: many(Identifier, "External Ids for this goal."),
  lifecycleStatus: required(one(listedCode("proposed", "planned", "accepted", "active", "on-hold", "completed", "cancelled", "entered-in-error", "rejected"), "The state of the goal throughout its lifecycle.")),
  achievementStatus: one(CodeableConcept, "Describes the progression, or lack thereof, towards the goal against the target."),
  category: many(CodeableConcept, "E.g. Treatment, dietary, behavioral, etc."),
  priority: one(CodeableConcept, "Identifies the mutually agreed level of importance associated with reaching/sustaining the goal."),
  description: required(one(CodeableConcept, "Code or text describing goal.")),
  subject: required(one(Reference, "Who this goal is intended for. Refers to: Patient, Group, Organization.")),
  start: choice({ date, CodeableConcept }, "When goal pursuit begins."),
  target: many(GoalTarget),
  statusDate: one(date, "When goal status took effect."),
  statusReason: one(string, "Reason for current status."),
  expressedBy: one(Reference, "Who's responsible for creating Goal? Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson."),
  addresses: many(Reference, "Issues addressed by this goal. Refers to: Condition, Observation, MedicationStatement, NutritionOrder, ServiceRequest, RiskAssessment."),
  note: many(Annotation, "Comments about the goal."),
  outcomeCode: many(CodeableConcept, "What result was achieved regarding the goal?"),
  outcomeReference: many(Reference, "Observation that resulted from goal. Refers to: Observation."),
}));

