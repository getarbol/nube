// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, choice, date, dateTime, listedCode, many, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';

/** Condition that the related person had. */
export type FamilyMemberHistoryCondition = R4.FamilyMemberHistoryCondition;
export const FamilyMemberHistoryCondition: FhirSchema<FamilyMemberHistoryCondition> = backbone("FamilyMemberHistoryCondition", "Condition that the related person had.", () => ({
  code: required(one(CodeableConcept, "Condition suffered by relation.")),
  outcome: one(CodeableConcept, "Indicates what happened following the condition."),
  contributedToDeath: one(boolean, "Whether the condition contributed to the cause of death."),
  onset: choice({ Age: Quantity, Range, Period, string }, "When condition first manifested."),
  note: many(Annotation, "Extra information about condition."),
}));

/** Significant health conditions for a person related to the patient relevant in the context of care for the patient. */
export type FamilyMemberHistory = R4.FamilyMemberHistory;
export const FamilyMemberHistory: FhirSchema<FamilyMemberHistory> = domainResource("FamilyMemberHistory", "Significant health conditions for a person related to the patient relevant in the context of care for the patient.", () => ({
  identifier: many(Identifier, "External Id(s) for this record."),
  instantiatesCanonical: many(canonical, "Instantiates FHIR protocol or definition. Refers to: PlanDefinition, Questionnaire, ActivityDefinition, Measure, OperationDefinition."),
  instantiatesUri: many(uri, "Instantiates external protocol or definition."),
  status: required(one(listedCode("partial", "completed", "entered-in-error", "health-unknown"), "A code specifying the status of the record of the family history of a specific family member.")),
  dataAbsentReason: one(CodeableConcept, "Describes why the family member's history is not available."),
  patient: required(one(Reference, "Patient history is about. Refers to: Patient.")),
  date: one(dateTime, "When history was recorded or last updated."),
  name: one(string, "The family member described."),
  relationship: required(one(CodeableConcept, "Relationship to the subject.")),
  sex: one(CodeableConcept, "The birth sex of the family member."),
  born: choice({ Period, date, string }, "(approximate) date of birth."),
  age: choice({ Age: Quantity, Range, string }, "(approximate) age."),
  estimatedAge: one(boolean, "Age is estimated?"),
  deceased: choice({ boolean, Age: Quantity, Range, date, string }, "Dead? How old/when?"),
  reasonCode: many(CodeableConcept, "Why was family member history performed?"),
  reasonReference: many(Reference, "Why was family member history performed? Refers to: Condition, Observation, AllergyIntolerance, QuestionnaireResponse, DiagnosticReport, DocumentReference."),
  note: many(Annotation, "General note about related person."),
  condition: many(FamilyMemberHistoryCondition),
}));

