// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactPoint, Identifier, Period, Reference } from './datatypes';

/** Members of the team. */
export type CareTeamParticipant = R4.CareTeamParticipant;
export const CareTeamParticipant: FhirSchema<CareTeamParticipant> = backbone("CareTeamParticipant", "Members of the team.", () => ({
  role: many(CodeableConcept, "Type of involvement."),
  member: one(Reference, "Who is involved. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Organization, CareTeam."),
  onBehalfOf: one(Reference, "Organization of the practitioner. Refers to: Organization."),
  period: one(Period, "Time period of participant."),
}));

/** The Care Team includes all the people and organizations who plan to participate in the coordination and delivery of care for a patient. */
export type CareTeam = R4.CareTeam;
export const CareTeam: FhirSchema<CareTeam> = domainResource("CareTeam", "The Care Team includes all the people and organizations who plan to participate in the coordination and delivery of care for a patient.", () => ({
  identifier: many(Identifier, "External Ids for this team."),
  status: one(oneOf("proposed", "active", "suspended", "inactive", "entered-in-error"), "Indicates the current state of the care team."),
  category: many(CodeableConcept, "Type of team."),
  name: one(string, "Name of the team, such as crisis assessment team."),
  subject: one(Reference, "Who care team is for. Refers to: Patient, Group."),
  encounter: one(Reference, "Encounter created as part of. Refers to: Encounter."),
  period: one(Period, "Time period team covers."),
  participant: many(CareTeamParticipant, "Members of the team."),
  reasonCode: many(CodeableConcept, "Why the care team exists."),
  reasonReference: many(Reference, "Why the care team exists. Refers to: Condition."),
  managingOrganization: many(Reference, "Organization responsible for the care team. Refers to: Organization."),
  telecom: many(ContactPoint, "A contact detail for the care team (that applies to all members)."),
  note: many(Annotation, "Comments made about the CareTeam."),
}));

