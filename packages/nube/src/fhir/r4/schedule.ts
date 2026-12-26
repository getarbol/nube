// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** A container for slots of time that may be available for booking appointments. */
export type Schedule = R4.Schedule;
export const Schedule: FhirSchema<Schedule> = domainResource("Schedule", "A container for slots of time that may be available for booking appointments.", () => ({
  identifier: many(Identifier, "External Ids for this item."),
  active: one(boolean, "Whether this schedule is in active use."),
  serviceCategory: many(CodeableConcept, "High-level category."),
  serviceType: many(CodeableConcept, "Specific service."),
  specialty: many(CodeableConcept, "Type of specialty needed."),
  actor: many(Reference, "Resource(s) that availability information is being provided for. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Device, HealthcareService, Location."),
  planningHorizon: one(Period, "Period of time covered by schedule."),
  comment: one(string, "Comments on availability."),
}), { required: ["actor"] });

