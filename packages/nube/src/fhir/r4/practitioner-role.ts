// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, string, time } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactPoint, Identifier, Period, Reference } from './datatypes';

/** Times the Service Site is available. */
export type PractitionerRoleAvailableTime = R4.PractitionerRoleAvailableTime;
export const PractitionerRoleAvailableTime: FhirSchema<PractitionerRoleAvailableTime> = backbone("PractitionerRoleAvailableTime", "Times the Service Site is available.", () => ({
  daysOfWeek: many(oneOf("mon", "tue", "wed", "thu", "fri", "sat", "sun"), "Indicates which days of the week are available between the start and end Times."),
  allDay: one(boolean, "Always available? e.g. 24 hour service."),
  availableStartTime: one(time, "Opening time of day (ignored if allDay = true)."),
  availableEndTime: one(time, "Closing time of day (ignored if allDay = true)."),
}));

/** Not available during this time due to provided reason. */
export type PractitionerRoleNotAvailable = R4.PractitionerRoleNotAvailable;
export const PractitionerRoleNotAvailable: FhirSchema<PractitionerRoleNotAvailable> = backbone("PractitionerRoleNotAvailable", "Not available during this time due to provided reason.", () => ({
  description: one(string, "Reason presented to the user explaining why time not available."),
  during: one(Period, "Service not available from this date."),
}), { required: ["description"] });

/** A specific set of Roles/Locations/specialties/services that a practitioner may perform at an organization for a period of time. */
export type PractitionerRole = R4.PractitionerRole;
export const PractitionerRole: FhirSchema<PractitionerRole> = domainResource("PractitionerRole", "A specific set of Roles/Locations/specialties/services that a practitioner may perform at an organization for a period of time.", () => ({
  identifier: many(Identifier, "Business Identifiers that are specific to a role/location."),
  active: one(boolean, "Whether this practitioner role record is in active use."),
  period: one(Period, "The period during which the practitioner is authorized to perform in these role(s)."),
  practitioner: one(Reference, "Practitioner that is able to provide the defined services for the organization. Refers to: Practitioner."),
  organization: one(Reference, "Organization where the roles are available. Refers to: Organization."),
  code: many(CodeableConcept, "Roles which this practitioner may perform."),
  specialty: many(CodeableConcept, "Specific specialty of the practitioner."),
  location: many(Reference, "The location(s) at which this practitioner provides care. Refers to: Location."),
  healthcareService: many(Reference, "The list of healthcare services that this worker provides for this role's Organization/Location(s). Refers to: HealthcareService."),
  telecom: many(ContactPoint, "Contact details that are specific to the role/location/service."),
  availableTime: many(PractitionerRoleAvailableTime, "Times the Service Site is available."),
  notAvailable: many(PractitionerRoleNotAvailable, "Not available during this time due to provided reason."),
  availabilityExceptions: one(string, "Description of availability exceptions."),
  endpoint: many(Reference, "Technical endpoints providing access to services operated for the practitioner with this role. Refers to: Endpoint."),
}));

