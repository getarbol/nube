// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, canonical, choice, code, date, dateTime, decimal, id, instant, integer, listedCode, many, markdown, oid, one, positiveInt, required, string, time, unsignedInt, uri, url, uuid } from '../fields';
import { domainResource } from '../resource';
import { Address, Annotation, Attachment, CodeableConcept, Coding, ContactDetail, ContactPoint, Contributor, DataRequirement, Dosage, Expression, HumanName, Identifier, Meta, Money, ParameterDefinition, Period, Quantity, Range, Ratio, Reference, RelatedArtifact, SampledData, Signature, Timing, TriggerDefinition, UsageContext } from './datatypes';

/** Constraints on fulfillment tasks. */
export type TaskRestriction = R4.TaskRestriction;
export const TaskRestriction: FhirSchema<TaskRestriction> = backbone("TaskRestriction", "Constraints on fulfillment tasks.", () => ({
  repetitions: one(positiveInt, "How many times to repeat."),
  period: one(Period, "When fulfillment sought."),
  recipient: many(Reference, "For whom is fulfillment sought? Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Group, Organization."),
}));

/** Information used to perform task. */
export type TaskInput = R4.TaskInput;
export const TaskInput: FhirSchema<TaskInput> = backbone("TaskInput", "Information used to perform task.", () => ({
  type: required(one(CodeableConcept, "Label for the input.")),
  value: required(choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Content to use in performing the task.")),
}));

/** Information produced as part of task. */
export type TaskOutput = R4.TaskOutput;
export const TaskOutput: FhirSchema<TaskOutput> = backbone("TaskOutput", "Information produced as part of task.", () => ({
  type: required(one(CodeableConcept, "Label for output.")),
  value: required(choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Result of output.")),
}));

/** A task to be performed. */
export type Task = R4.Task;
export const Task: FhirSchema<Task> = domainResource("Task", "A task to be performed.", () => ({
  identifier: many(Identifier, "Task Instance Identifier."),
  instantiatesCanonical: one(canonical, "Formal definition of task. Refers to: ActivityDefinition."),
  instantiatesUri: one(uri, "Formal definition of task."),
  basedOn: many(Reference, "Request fulfilled by this task."),
  groupIdentifier: one(Identifier, "Requisition or grouper id."),
  partOf: many(Reference, "Composite task. Refers to: Task."),
  status: required(one(listedCode("draft", "requested", "received", "accepted", "rejected", "ready", "cancelled", "in-progress", "on-hold", "failed", "completed", "entered-in-error"), "The current status of the task.")),
  statusReason: one(CodeableConcept, "Reason for current status."),
  businessStatus: one(CodeableConcept, "E.g. \"Specimen collected\", \"IV prepped\"."),
  intent: required(one(listedCode("unknown", "proposal", "plan", "order", "original-order", "reflex-order", "filler-order", "instance-order", "option"), "Indicates the \"level\" of actionability associated with the Task, i.e. i+R[9]Cs this a proposed task, a planned task, an actionable task, etc.")),
  priority: one(listedCode("routine", "urgent", "asap", "stat"), "Indicates how quickly the Task should be addressed with respect to other requests."),
  code: one(CodeableConcept, "Task Type."),
  description: one(string, "Human-readable explanation of task."),
  focus: one(Reference, "What task is acting on."),
  for: one(Reference, "Beneficiary of the Task."),
  encounter: one(Reference, "Healthcare event during which this task originated. Refers to: Encounter."),
  executionPeriod: one(Period, "Start and end time of execution."),
  authoredOn: one(dateTime, "Task Creation Date."),
  lastModified: one(dateTime, "Task Last Modified Date."),
  requester: one(Reference, "Who is asking for task to be done. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole, RelatedPerson."),
  performerType: many(CodeableConcept, "Requested performer."),
  owner: one(Reference, "Responsible individual. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, HealthcareService, Patient, Device, RelatedPerson."),
  location: one(Reference, "Where task occurs. Refers to: Location."),
  reasonCode: one(CodeableConcept, "Why task is needed."),
  reasonReference: one(Reference, "Why task is needed."),
  insurance: many(Reference, "Associated insurance coverage. Refers to: Coverage, ClaimResponse."),
  note: many(Annotation, "Comments made about the task."),
  relevantHistory: many(Reference, "Key events in history of the Task. Refers to: Provenance."),
  restriction: one(TaskRestriction),
  input: many(TaskInput),
  output: many(TaskOutput),
}));

