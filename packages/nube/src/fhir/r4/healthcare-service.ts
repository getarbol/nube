// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, markdown, one, oneOf, string, time } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, ContactPoint, Identifier, Period, Reference } from './datatypes';

/** Specific eligibility requirements required to use the service. */
export type HealthcareServiceEligibility = R4.HealthcareServiceEligibility;
export const HealthcareServiceEligibility: FhirSchema<HealthcareServiceEligibility> = backbone("HealthcareServiceEligibility", "Specific eligibility requirements required to use the service.", () => ({
  code: one(CodeableConcept, "Coded value for the eligibility."),
  comment: one(markdown, "Describes the eligibility conditions for the service."),
}));

/** Times the Service Site is available. */
export type HealthcareServiceAvailableTime = R4.HealthcareServiceAvailableTime;
export const HealthcareServiceAvailableTime: FhirSchema<HealthcareServiceAvailableTime> = backbone("HealthcareServiceAvailableTime", "Times the Service Site is available.", () => ({
  daysOfWeek: many(oneOf("mon", "tue", "wed", "thu", "fri", "sat", "sun"), "Indicates which days of the week are available between the start and end Times."),
  allDay: one(boolean, "Always available? e.g. 24 hour service."),
  availableStartTime: one(time, "Opening time of day (ignored if allDay = true)."),
  availableEndTime: one(time, "Closing time of day (ignored if allDay = true)."),
}));

/** Not available during this time due to provided reason. */
export type HealthcareServiceNotAvailable = R4.HealthcareServiceNotAvailable;
export const HealthcareServiceNotAvailable: FhirSchema<HealthcareServiceNotAvailable> = backbone("HealthcareServiceNotAvailable", "Not available during this time due to provided reason.", () => ({
  description: one(string, "Reason presented to the user explaining why time not available."),
  during: one(Period, "Service not available from this date."),
}), { required: ["description"] });

/** The details of a healthcare service available at a location. */
export type HealthcareService = R4.HealthcareService;
export const HealthcareService: FhirSchema<HealthcareService> = domainResource("HealthcareService", "The details of a healthcare service available at a location.", () => ({
  identifier: many(Identifier, "External identifiers for this item."),
  active: one(boolean, "Whether this HealthcareService record is in active use."),
  providedBy: one(Reference, "Organization that provides this service. Refers to: Organization."),
  category: many(CodeableConcept, "Broad category of service being performed or delivered."),
  type: many(CodeableConcept, "Type of service that may be delivered or performed."),
  specialty: many(CodeableConcept, "Specialties handled by the HealthcareService."),
  location: many(Reference, "Location(s) where service may be provided. Refers to: Location."),
  name: one(string, "Description of service as presented to a consumer while searching."),
  comment: one(string, "Additional description and/or any specific issues not covered elsewhere."),
  extraDetails: one(markdown, "Extra details about the service that can't be placed in the other fields."),
  photo: one(Attachment, "Facilitates quick identification of the service."),
  telecom: many(ContactPoint, "Contacts related to the healthcare service."),
  coverageArea: many(Reference, "Location(s) service is intended for/available to. Refers to: Location."),
  serviceProvisionCode: many(CodeableConcept, "Conditions under which service is available/offered."),
  eligibility: many(HealthcareServiceEligibility, "Specific eligibility requirements required to use the service."),
  program: many(CodeableConcept, "Programs that this service is applicable to."),
  characteristic: many(CodeableConcept, "Collection of characteristics (attributes)."),
  communication: many(CodeableConcept, "The language that this service is offered in."),
  referralMethod: many(CodeableConcept, "Ways that the service accepts referrals."),
  appointmentRequired: one(boolean, "If an appointment is required for access to this service."),
  availableTime: many(HealthcareServiceAvailableTime, "Times the Service Site is available."),
  notAvailable: many(HealthcareServiceNotAvailable, "Not available during this time due to provided reason."),
  availabilityExceptions: one(string, "Description of availability exceptions."),
  endpoint: many(Reference, "Technical endpoints providing access to electronic services operated for the healthcare service. Refers to: Endpoint."),
}));

