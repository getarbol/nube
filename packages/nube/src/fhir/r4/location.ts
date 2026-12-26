// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, decimal, many, one, oneOf, string, time } from '../fields';
import { domainResource } from '../resource';
import { Address, CodeableConcept, Coding, ContactPoint, Identifier, Reference } from './datatypes';

/** The absolute geographic location. */
export type LocationPosition = R4.LocationPosition;
export const LocationPosition: FhirSchema<LocationPosition> = backbone("LocationPosition", "The absolute geographic location.", () => ({
  longitude: one(decimal, "Longitude with WGS84 datum."),
  latitude: one(decimal, "Latitude with WGS84 datum."),
  altitude: one(decimal, "Altitude with WGS84 datum."),
}), { required: ["longitude", "latitude"] });

/** What days/times during a week is this location usually open. */
export type LocationHoursOfOperation = R4.LocationHoursOfOperation;
export const LocationHoursOfOperation: FhirSchema<LocationHoursOfOperation> = backbone("LocationHoursOfOperation", "What days/times during a week is this location usually open.", () => ({
  daysOfWeek: many(oneOf("mon", "tue", "wed", "thu", "fri", "sat", "sun"), "Indicates which days of the week are available between the start and end Times."),
  allDay: one(boolean, "The Location is open all day."),
  openingTime: one(time, "Time that the Location opens."),
  closingTime: one(time, "Time that the Location closes."),
}));

/** Details and position information for a physical place where services are provided and resources and participants may be stored, found, contained, or accommodated. */
export type Location = R4.Location;
export const Location: FhirSchema<Location> = domainResource("Location", "Details and position information for a physical place where services are provided and resources and participants may be stored, found, contained, or accommodated.", () => ({
  identifier: many(Identifier, "Unique code or number identifying the location to its users."),
  status: one(oneOf("active", "suspended", "inactive"), "The status property covers the general availability of the resource, not the current value which may be covered by the operationStatus, or by a schedule/slots if they are configured for the location."),
  operationalStatus: one(Coding, "The operational status of the location (typically only for a bed/room)."),
  name: one(string, "Name of the location as used by humans."),
  alias: many(string, "A list of alternate names that the location is known as, or was known as, in the past."),
  description: one(string, "Additional details about the location that could be displayed as further information to identify the location beyond its name."),
  mode: one(oneOf("instance", "kind"), "Indicates whether a resource instance represents a specific location or a class of locations."),
  type: many(CodeableConcept, "Type of function performed."),
  telecom: many(ContactPoint, "Contact details of the location."),
  address: one(Address, "Physical location."),
  physicalType: one(CodeableConcept, "Physical form of the location."),
  position: one(LocationPosition, "The absolute geographic location."),
  managingOrganization: one(Reference, "Organization responsible for provisioning and upkeep. Refers to: Organization."),
  partOf: one(Reference, "Another Location this one is physically a part of. Refers to: Location."),
  hoursOfOperation: many(LocationHoursOfOperation, "What days/times during a week is this location usually open."),
  availabilityExceptions: one(string, "Description of availability exceptions."),
  endpoint: many(Reference, "Technical endpoints providing access to services operated for the location. Refers to: Endpoint."),
}));

