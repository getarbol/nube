// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, ContactPoint, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Members of the team. */
export interface CareTeamParticipant extends BackboneElement {
  /** Type of involvement. */
  role?: CodeableConcept[];
  /** Who is involved. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Organization, CareTeam. */
  member?: Reference;
  /** Organization of the practitioner. Refers to: Organization. */
  onBehalfOf?: Reference;
  /** Time period of participant. */
  period?: Period;
}
/** Members of the team. */
export const CareTeamParticipant: FhirSchema<CareTeamParticipant> = backbone(
  'CareTeamParticipant',
  'Members of the team.',
  () => ({
    role: many(CodeableConcept, 'Type of involvement.'),
    member: one(
      Reference,
      'Who is involved. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Organization, CareTeam.'
    ),
    onBehalfOf: one(Reference, 'Organization of the practitioner. Refers to: Organization.'),
    period: one(Period, 'Time period of participant.'),
  })
);

/** The Care Team includes all the people and organizations who plan to participate in the coordination and delivery of care for a patient. */
export interface CareTeam extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CareTeam';
  /** External Ids for this team. */
  identifier?: Identifier[];
  /** Indicates the current state of the care team. */
  status?: 'proposed' | 'active' | 'suspended' | 'inactive' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Type of team. */
  category?: CodeableConcept[];
  /** Name of the team, such as crisis assessment team. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Who care team is for. Refers to: Patient, Group. */
  subject?: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Time period team covers. */
  period?: Period;
  /** Members of the team. */
  participant?: CareTeamParticipant[];
  /** Why the care team exists. */
  reasonCode?: CodeableConcept[];
  /** Why the care team exists. Refers to: Condition. */
  reasonReference?: Reference[];
  /** Organization responsible for the care team. Refers to: Organization. */
  managingOrganization?: Reference[];
  /** A contact detail for the care team (that applies to all members). */
  telecom?: ContactPoint[];
  /** Comments made about the CareTeam. */
  note?: Annotation[];
}
/** The Care Team includes all the people and organizations who plan to participate in the coordination and delivery of care for a patient. */
export const CareTeam: FhirSchema<CareTeam> = domainResource(
  'CareTeam',
  'The Care Team includes all the people and organizations who plan to participate in the coordination and delivery of care for a patient.',
  () => ({
    identifier: many(Identifier, 'External Ids for this team.'),
    status: one(
      oneOf('proposed', 'active', 'suspended', 'inactive', 'entered-in-error'),
      'Indicates the current state of the care team.'
    ),
    category: many(CodeableConcept, 'Type of team.'),
    name: one(string, 'Name of the team, such as crisis assessment team.'),
    subject: one(Reference, 'Who care team is for. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    period: one(Period, 'Time period team covers.'),
    participant: many(CareTeamParticipant, 'Members of the team.'),
    reasonCode: many(CodeableConcept, 'Why the care team exists.'),
    reasonReference: many(Reference, 'Why the care team exists. Refers to: Condition.'),
    managingOrganization: many(
      Reference,
      'Organization responsible for the care team. Refers to: Organization.'
    ),
    telecom: many(ContactPoint, 'A contact detail for the care team (that applies to all members).'),
    note: many(Annotation, 'Comments made about the CareTeam.'),
  })
);
