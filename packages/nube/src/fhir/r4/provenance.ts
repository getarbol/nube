// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, instant, many, one, oneOf, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Period, Reference, Signature } from './datatypes';

/** Actor involved. */
export type ProvenanceAgent = R4.ProvenanceAgent;
export const ProvenanceAgent: FhirSchema<ProvenanceAgent> = backbone("ProvenanceAgent", "Actor involved.", () => ({
  type: one(CodeableConcept, "How the agent participated."),
  role: many(CodeableConcept, "What the agents role was."),
  who: one(Reference, "Who participated. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization."),
  onBehalfOf: one(Reference, "Who the agent is representing. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization."),
}), { required: ["who"] });

/** An entity used in this activity. */
export type ProvenanceEntity = R4.ProvenanceEntity;
export const ProvenanceEntity: FhirSchema<ProvenanceEntity> = backbone("ProvenanceEntity", "An entity used in this activity.", () => ({
  role: one(oneOf("derivation", "revision", "quotation", "source", "removal"), "How the entity was used during the activity."),
  what: one(Reference, "Identity of entity."),
  agent: many(ProvenanceAgent, "Entity is attributed to this agent."),
}), { required: ["role", "what"] });

/** Provenance of a resource is a record that describes entities and processes involved in producing and delivering or otherwise influencing that resource. */
export type Provenance = R4.Provenance;
export const Provenance: FhirSchema<Provenance> = domainResource("Provenance", "Provenance of a resource is a record that describes entities and processes involved in producing and delivering or otherwise influencing that resource.", () => ({
  target: many(Reference, "Target Reference(s) (usually version specific)."),
  occurredPeriod: one(Period, "When the activity occurred."),
  occurredDateTime: one(dateTime, "When the activity occurred."),
  recorded: one(instant, "When the activity was recorded / updated."),
  policy: many(uri, "Policy or plan the activity was defined by."),
  location: one(Reference, "Where the activity occurred, if relevant. Refers to: Location."),
  reason: many(CodeableConcept, "Reason the activity is occurring."),
  activity: one(CodeableConcept, "Activity that occurred."),
  agent: many(ProvenanceAgent, "Actor involved."),
  entity: many(ProvenanceEntity, "An entity used in this activity."),
  signature: many(Signature, "Signature on target."),
}), { required: ["target", "recorded", "agent"], choices: { "occurred[x]": ["occurredPeriod", "occurredDateTime"] } });

