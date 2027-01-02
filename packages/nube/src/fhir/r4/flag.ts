// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { listedCode, many, one, required } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** Prospective warnings of potential issues when providing care to the patient. */
export type Flag = R4.Flag;
export const Flag: FhirSchema<Flag> = domainResource("Flag", "Prospective warnings of potential issues when providing care to the patient.", () => ({
  identifier: many(Identifier, "Business identifier."),
  status: required(one(listedCode("active", "inactive", "entered-in-error"), "Supports basic workflow.")),
  category: many(CodeableConcept, "Clinical, administrative, etc."),
  code: required(one(CodeableConcept, "Coded or textual message to display to user.")),
  subject: required(one(Reference, "Who/What is flag about? Refers to: Patient, Location, Group, Organization, Practitioner, PlanDefinition, Medication, Procedure.")),
  period: one(Period, "Time period when flag is active."),
  encounter: one(Reference, "Alert relevant during encounter. Refers to: Encounter."),
  author: one(Reference, "Flag creator. Refers to: Device, Organization, Patient, Practitioner, PractitionerRole."),
}));

