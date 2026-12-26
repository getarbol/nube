// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, positiveInt } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** Past list of status codes (the current status may be included to cover the start date of the status). */
export type EpisodeOfCareStatusHistory = R4.EpisodeOfCareStatusHistory;
export const EpisodeOfCareStatusHistory: FhirSchema<EpisodeOfCareStatusHistory> = backbone("EpisodeOfCareStatusHistory", "Past list of status codes (the current status may be included to cover the start date of the status).", () => ({
  status: one(oneOf("planned", "waitlist", "active", "onhold", "finished", "cancelled", "entered-in-error"), "planned | waitlist | active | onhold | finished | cancelled."),
  period: one(Period, "Duration the EpisodeOfCare was in the specified status."),
}), { required: ["status", "period"] });

/** The list of diagnosis relevant to this episode of care. */
export type EpisodeOfCareDiagnosis = R4.EpisodeOfCareDiagnosis;
export const EpisodeOfCareDiagnosis: FhirSchema<EpisodeOfCareDiagnosis> = backbone("EpisodeOfCareDiagnosis", "The list of diagnosis relevant to this episode of care.", () => ({
  condition: one(Reference, "Conditions/problems/diagnoses this episode of care is for. Refers to: Condition."),
  role: one(CodeableConcept, "Role that this diagnosis has within the episode of care (e.g. admission, billing, discharge …)."),
  rank: one(positiveInt, "Ranking of the diagnosis (for each role type)."),
}), { required: ["condition"] });

/** An association between a patient and an organization / healthcare provider(s) during which time encounters may occur. */
export type EpisodeOfCare = R4.EpisodeOfCare;
export const EpisodeOfCare: FhirSchema<EpisodeOfCare> = domainResource("EpisodeOfCare", "An association between a patient and an organization / healthcare provider(s) during which time encounters may occur.", () => ({
  identifier: many(Identifier, "Business Identifier(s) relevant for this EpisodeOfCare."),
  status: one(oneOf("planned", "waitlist", "active", "onhold", "finished", "cancelled", "entered-in-error"), "planned | waitlist | active | onhold | finished | cancelled."),
  statusHistory: many(EpisodeOfCareStatusHistory, "Past list of status codes (the current status may be included to cover the start date of the status)."),
  type: many(CodeableConcept, "Type/class - e.g. specialist referral, disease management."),
  diagnosis: many(EpisodeOfCareDiagnosis, "The list of diagnosis relevant to this episode of care."),
  patient: one(Reference, "The patient who is the focus of this episode of care. Refers to: Patient."),
  managingOrganization: one(Reference, "Organization that assumes care. Refers to: Organization."),
  period: one(Period, "Interval during responsibility is assumed."),
  referralRequest: many(Reference, "Originating Referral Request(s). Refers to: ServiceRequest."),
  careManager: one(Reference, "Care manager/care coordinator for the patient. Refers to: Practitioner, PractitionerRole."),
  team: many(Reference, "Other practitioners facilitating this episode of care. Refers to: CareTeam."),
  account: many(Reference, "The set of accounts that may be used for billing for this EpisodeOfCare. Refers to: Account."),
}), { required: ["status", "patient"] });

