// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, positiveInt } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, Identifier, Period, Quantity, Reference } from './datatypes';

/** List of past encounter statuses. */
export type EncounterStatusHistory = R4.EncounterStatusHistory;
export const EncounterStatusHistory: FhirSchema<EncounterStatusHistory> = backbone("EncounterStatusHistory", "List of past encounter statuses.", () => ({
  status: one(oneOf("planned", "arrived", "triaged", "in-progress", "onleave", "finished", "cancelled", "entered-in-error", "unknown"), "planned | arrived | triaged | in-progress | onleave | finished | cancelled +."),
  period: one(Period, "The time that the episode was in the specified status."),
}), { required: ["status", "period"] });

/** List of past encounter classes. */
export type EncounterClassHistory = R4.EncounterClassHistory;
export const EncounterClassHistory: FhirSchema<EncounterClassHistory> = backbone("EncounterClassHistory", "List of past encounter classes.", () => ({
  class: one(Coding, "inpatient | outpatient | ambulatory | emergency +."),
  period: one(Period, "The time that the episode was in the specified class."),
}), { required: ["class", "period"] });

/** List of participants involved in the encounter. */
export type EncounterParticipant = R4.EncounterParticipant;
export const EncounterParticipant: FhirSchema<EncounterParticipant> = backbone("EncounterParticipant", "List of participants involved in the encounter.", () => ({
  type: many(CodeableConcept, "Role of participant in encounter."),
  period: one(Period, "Period of time during the encounter that the participant participated."),
  individual: one(Reference, "Persons involved in the encounter other than the patient. Refers to: Practitioner, PractitionerRole, RelatedPerson."),
}));

/** The list of diagnosis relevant to this encounter. */
export type EncounterDiagnosis = R4.EncounterDiagnosis;
export const EncounterDiagnosis: FhirSchema<EncounterDiagnosis> = backbone("EncounterDiagnosis", "The list of diagnosis relevant to this encounter.", () => ({
  condition: one(Reference, "The diagnosis or procedure relevant to the encounter. Refers to: Condition, Procedure."),
  use: one(CodeableConcept, "Role that this diagnosis has within the encounter (e.g. admission, billing, discharge …)."),
  rank: one(positiveInt, "Ranking of the diagnosis (for each role type)."),
}), { required: ["condition"] });

/** Details about the admission to a healthcare service. */
export type EncounterHospitalization = R4.EncounterHospitalization;
export const EncounterHospitalization: FhirSchema<EncounterHospitalization> = backbone("EncounterHospitalization", "Details about the admission to a healthcare service.", () => ({
  preAdmissionIdentifier: one(Identifier, "Pre-admission identifier."),
  origin: one(Reference, "The location/organization from which the patient came before admission. Refers to: Location, Organization."),
  admitSource: one(CodeableConcept, "From where patient was admitted (physician referral, transfer)."),
  reAdmission: one(CodeableConcept, "The type of hospital re-admission that has occurred (if any)."),
  dietPreference: many(CodeableConcept, "Diet preferences reported by the patient."),
  specialCourtesy: many(CodeableConcept, "Special courtesies (VIP, board member)."),
  specialArrangement: many(CodeableConcept, "Wheelchair, translator, stretcher, etc."),
  destination: one(Reference, "Location/organization to which the patient is discharged. Refers to: Location, Organization."),
  dischargeDisposition: one(CodeableConcept, "Category or kind of location after discharge."),
}));

/** List of locations where the patient has been. */
export type EncounterLocation = R4.EncounterLocation;
export const EncounterLocation: FhirSchema<EncounterLocation> = backbone("EncounterLocation", "List of locations where the patient has been.", () => ({
  location: one(Reference, "Location the encounter takes place. Refers to: Location."),
  status: one(oneOf("planned", "active", "reserved", "completed"), "The status of the participants' presence at the specified location during the period specified."),
  physicalType: one(CodeableConcept, "The physical type of the location (usually the level in the location hierachy - bed room ward etc.)."),
  period: one(Period, "Time period during which the patient was present at the location."),
}), { required: ["location"] });

/** An interaction between a patient and healthcare provider(s) for the purpose of providing healthcare service(s) or assessing the health status of a patient. */
export type Encounter = R4.Encounter;
export const Encounter: FhirSchema<Encounter> = domainResource("Encounter", "An interaction between a patient and healthcare provider(s) for the purpose of providing healthcare service(s) or assessing the health status of a patient.", () => ({
  identifier: many(Identifier, "Identifier(s) by which this encounter is known."),
  status: one(oneOf("planned", "arrived", "triaged", "in-progress", "onleave", "finished", "cancelled", "entered-in-error", "unknown"), "planned | arrived | triaged | in-progress | onleave | finished | cancelled +."),
  statusHistory: many(EncounterStatusHistory, "List of past encounter statuses."),
  class: one(Coding, "Classification of patient encounter."),
  classHistory: many(EncounterClassHistory, "List of past encounter classes."),
  type: many(CodeableConcept, "Specific type of encounter."),
  serviceType: one(CodeableConcept, "Specific type of service."),
  priority: one(CodeableConcept, "Indicates the urgency of the encounter."),
  subject: one(Reference, "The patient or group present at the encounter. Refers to: Patient, Group."),
  episodeOfCare: many(Reference, "Episode(s) of care that this encounter should be recorded against. Refers to: EpisodeOfCare."),
  basedOn: many(Reference, "The ServiceRequest that initiated this encounter. Refers to: ServiceRequest."),
  participant: many(EncounterParticipant, "List of participants involved in the encounter."),
  appointment: many(Reference, "The appointment that scheduled this encounter. Refers to: Appointment."),
  period: one(Period, "The start and end time of the encounter."),
  length: one(Quantity, "Quantity of time the encounter lasted (less time absent)."),
  reasonCode: many(CodeableConcept, "Coded reason the encounter takes place."),
  reasonReference: many(Reference, "Reason the encounter takes place (reference). Refers to: Condition, Procedure, Observation, ImmunizationRecommendation."),
  diagnosis: many(EncounterDiagnosis, "The list of diagnosis relevant to this encounter."),
  account: many(Reference, "The set of accounts that may be used for billing for this Encounter. Refers to: Account."),
  hospitalization: one(EncounterHospitalization, "Details about the admission to a healthcare service."),
  location: many(EncounterLocation, "List of locations where the patient has been."),
  serviceProvider: one(Reference, "The organization (facility) responsible for this encounter. Refers to: Organization."),
  partOf: one(Reference, "Another Encounter this encounter is part of. Refers to: Encounter."),
}), { required: ["status", "class"] });

