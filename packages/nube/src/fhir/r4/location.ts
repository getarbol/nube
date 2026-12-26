// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, decimal, many, one, oneOf, string, time } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Address, CodeableConcept, Coding, ContactPoint, Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** The absolute geographic location. */
export interface LocationPosition extends BackboneElement {
  /** Longitude with WGS84 datum. */
  longitude: number;
  /** The id and the extensions of longitude. */
  _longitude?: Element;
  /** Latitude with WGS84 datum. */
  latitude: number;
  /** The id and the extensions of latitude. */
  _latitude?: Element;
  /** Altitude with WGS84 datum. */
  altitude?: number;
  /** The id and the extensions of altitude. */
  _altitude?: Element;
}
/** The absolute geographic location. */
export const LocationPosition: FhirSchema<LocationPosition> = backbone(
  'LocationPosition',
  'The absolute geographic location.',
  () => ({
    longitude: one(decimal, 'Longitude with WGS84 datum.'),
    latitude: one(decimal, 'Latitude with WGS84 datum.'),
    altitude: one(decimal, 'Altitude with WGS84 datum.'),
  }),
  { required: ['longitude', 'latitude'] }
);

/** What days/times during a week is this location usually open. */
export interface LocationHoursOfOperation extends BackboneElement {
  /** Indicates which days of the week are available between the start and end Times. */
  daysOfWeek?: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[];
  /** The id and the extensions of daysOfWeek. */
  _daysOfWeek?: (Element | null)[];
  /** The Location is open all day. */
  allDay?: boolean;
  /** The id and the extensions of allDay. */
  _allDay?: Element;
  /** Time that the Location opens. */
  openingTime?: string;
  /** The id and the extensions of openingTime. */
  _openingTime?: Element;
  /** Time that the Location closes. */
  closingTime?: string;
  /** The id and the extensions of closingTime. */
  _closingTime?: Element;
}
/** What days/times during a week is this location usually open. */
export const LocationHoursOfOperation: FhirSchema<LocationHoursOfOperation> = backbone(
  'LocationHoursOfOperation',
  'What days/times during a week is this location usually open.',
  () => ({
    daysOfWeek: many(
      oneOf('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'),
      'Indicates which days of the week are available between the start and end Times.'
    ),
    allDay: one(boolean, 'The Location is open all day.'),
    openingTime: one(time, 'Time that the Location opens.'),
    closingTime: one(time, 'Time that the Location closes.'),
  })
);

/** Details and position information for a physical place where services are provided and resources and participants may be stored, found, contained, or accommodated. */
export interface Location extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Location';
  /** Unique code or number identifying the location to its users. */
  identifier?: Identifier[];
  /** The status property covers the general availability of the resource, not the current value which may be covered by the operationStatus, or by a schedule/slots if they are configured for the location. */
  status?: 'active' | 'suspended' | 'inactive';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The operational status of the location (typically only for a bed/room). */
  operationalStatus?: Coding;
  /** Name of the location as used by humans. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** A list of alternate names that the location is known as, or was known as, in the past. */
  alias?: string[];
  /** The id and the extensions of alias. */
  _alias?: (Element | null)[];
  /** Additional details about the location that could be displayed as further information to identify the location beyond its name. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Indicates whether a resource instance represents a specific location or a class of locations. */
  mode?: 'instance' | 'kind';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Type of function performed. */
  type?: CodeableConcept[];
  /** Contact details of the location. */
  telecom?: ContactPoint[];
  /** Physical location. */
  address?: Address;
  /** Physical form of the location. */
  physicalType?: CodeableConcept;
  /** The absolute geographic location. */
  position?: LocationPosition;
  /** Organization responsible for provisioning and upkeep. Refers to: Organization. */
  managingOrganization?: Reference;
  /** Another Location this one is physically a part of. Refers to: Location. */
  partOf?: Reference;
  /** What days/times during a week is this location usually open. */
  hoursOfOperation?: LocationHoursOfOperation[];
  /** Description of availability exceptions. */
  availabilityExceptions?: string;
  /** The id and the extensions of availabilityExceptions. */
  _availabilityExceptions?: Element;
  /** Technical endpoints providing access to services operated for the location. Refers to: Endpoint. */
  endpoint?: Reference[];
}
/** Details and position information for a physical place where services are provided and resources and participants may be stored, found, contained, or accommodated. */
export const Location: FhirSchema<Location> = domainResource(
  'Location',
  'Details and position information for a physical place where services are provided and resources and participants may be stored, found, contained, or accommodated.',
  () => ({
    identifier: many(Identifier, 'Unique code or number identifying the location to its users.'),
    status: one(
      oneOf('active', 'suspended', 'inactive'),
      'The status property covers the general availability of the resource, not the current value which may be covered by the operationStatus, or by a schedule/slots if they are configured for the location.'
    ),
    operationalStatus: one(Coding, 'The operational status of the location (typically only for a bed/room).'),
    name: one(string, 'Name of the location as used by humans.'),
    alias: many(
      string,
      'A list of alternate names that the location is known as, or was known as, in the past.'
    ),
    description: one(
      string,
      'Additional details about the location that could be displayed as further information to identify the location beyond its name.'
    ),
    mode: one(
      oneOf('instance', 'kind'),
      'Indicates whether a resource instance represents a specific location or a class of locations.'
    ),
    type: many(CodeableConcept, 'Type of function performed.'),
    telecom: many(ContactPoint, 'Contact details of the location.'),
    address: one(Address, 'Physical location.'),
    physicalType: one(CodeableConcept, 'Physical form of the location.'),
    position: one(LocationPosition, 'The absolute geographic location.'),
    managingOrganization: one(
      Reference,
      'Organization responsible for provisioning and upkeep. Refers to: Organization.'
    ),
    partOf: one(Reference, 'Another Location this one is physically a part of. Refers to: Location.'),
    hoursOfOperation: many(
      LocationHoursOfOperation,
      'What days/times during a week is this location usually open.'
    ),
    availabilityExceptions: one(string, 'Description of availability exceptions.'),
    endpoint: many(
      Reference,
      'Technical endpoints providing access to services operated for the location. Refers to: Endpoint.'
    ),
  })
);
