// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, ContactPoint, Identifier, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Unique Device Identifier (UDI) Barcode string. */
export interface DeviceUdiCarrier extends BackboneElement {
  /** Mandatory fixed portion of UDI. */
  deviceIdentifier?: string;
  /** The id and the extensions of deviceIdentifier. */
  _deviceIdentifier?: Element;
  /** UDI Issuing Organization. */
  issuer?: string;
  /** The id and the extensions of issuer. */
  _issuer?: Element;
  /** Regional UDI authority. */
  jurisdiction?: string;
  /** The id and the extensions of jurisdiction. */
  _jurisdiction?: Element;
  /** UDI Machine Readable Barcode String. */
  carrierAIDC?: string;
  /** The id and the extensions of carrierAIDC. */
  _carrierAIDC?: Element;
  /** UDI Human Readable Barcode String. */
  carrierHRF?: string;
  /** The id and the extensions of carrierHRF. */
  _carrierHRF?: Element;
  /** A coded entry to indicate how the data was entered. */
  entryType?: 'barcode' | 'rfid' | 'manual' | 'card' | 'self-reported' | 'unknown';
  /** The id and the extensions of entryType. */
  _entryType?: Element;
}
/** Unique Device Identifier (UDI) Barcode string. */
export const DeviceUdiCarrier: FhirSchema<DeviceUdiCarrier> = backbone(
  'DeviceUdiCarrier',
  'Unique Device Identifier (UDI) Barcode string.',
  () => ({
    deviceIdentifier: one(string, 'Mandatory fixed portion of UDI.'),
    issuer: one(uri, 'UDI Issuing Organization.'),
    jurisdiction: one(uri, 'Regional UDI authority.'),
    carrierAIDC: one(base64Binary, 'UDI Machine Readable Barcode String.'),
    carrierHRF: one(string, 'UDI Human Readable Barcode String.'),
    entryType: one(
      oneOf('barcode', 'rfid', 'manual', 'card', 'self-reported', 'unknown'),
      'A coded entry to indicate how the data was entered.'
    ),
  })
);

/** The name of the device as given by the manufacturer. */
export interface DeviceDeviceName extends BackboneElement {
  /** The name of the device. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The type of deviceName. */
  type:
    | 'udi-label-name'
    | 'user-friendly-name'
    | 'patient-reported-name'
    | 'manufacturer-name'
    | 'model-name'
    | 'other';
  /** The id and the extensions of type. */
  _type?: Element;
}
/** The name of the device as given by the manufacturer. */
export const DeviceDeviceName: FhirSchema<DeviceDeviceName> = backbone(
  'DeviceDeviceName',
  'The name of the device as given by the manufacturer.',
  () => ({
    name: one(string, 'The name of the device.'),
    type: one(
      oneOf(
        'udi-label-name',
        'user-friendly-name',
        'patient-reported-name',
        'manufacturer-name',
        'model-name',
        'other'
      ),
      'The type of deviceName.'
    ),
  }),
  { required: ['name', 'type'] }
);

/** The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication. */
export interface DeviceSpecialization extends BackboneElement {
  /** The standard that is used to operate and communicate. */
  systemType: CodeableConcept;
  /** The version of the standard that is used to operate and communicate. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
}
/** The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication. */
export const DeviceSpecialization: FhirSchema<DeviceSpecialization> = backbone(
  'DeviceSpecialization',
  'The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication.',
  () => ({
    systemType: one(CodeableConcept, 'The standard that is used to operate and communicate.'),
    version: one(string, 'The version of the standard that is used to operate and communicate.'),
  }),
  { required: ['systemType'] }
);

/** The actual design of the device or software version running on the device. */
export interface DeviceVersion extends BackboneElement {
  /** The type of the device version. */
  type?: CodeableConcept;
  /** A single component of the device version. */
  component?: Identifier;
  /** The version text. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** The actual design of the device or software version running on the device. */
export const DeviceVersion: FhirSchema<DeviceVersion> = backbone(
  'DeviceVersion',
  'The actual design of the device or software version running on the device.',
  () => ({
    type: one(CodeableConcept, 'The type of the device version.'),
    component: one(Identifier, 'A single component of the device version.'),
    value: one(string, 'The version text.'),
  }),
  { required: ['value'] }
);

/** The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties. */
export interface DeviceProperty extends BackboneElement {
  /** Code that specifies the property DeviceDefinitionPropetyCode (Extensible). */
  type: CodeableConcept;
  /** Property value as a quantity. */
  valueQuantity?: Quantity[];
  /** Property value as a code, e.g., NTP4 (synced to NTP). */
  valueCode?: CodeableConcept[];
}
/** The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties. */
export const DeviceProperty: FhirSchema<DeviceProperty> = backbone(
  'DeviceProperty',
  'The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties.',
  () => ({
    type: one(CodeableConcept, 'Code that specifies the property DeviceDefinitionPropetyCode (Extensible).'),
    valueQuantity: many(Quantity, 'Property value as a quantity.'),
    valueCode: many(CodeableConcept, 'Property value as a code, e.g., NTP4 (synced to NTP).'),
  }),
  { required: ['type'] }
);

/** A type of a manufactured item that is used in the provision of healthcare without being substantially changed through that activity. */
export interface Device extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Device';
  /** Instance identifier. */
  identifier?: Identifier[];
  /** The reference to the definition for the device. Refers to: DeviceDefinition. */
  definition?: Reference;
  /** Unique Device Identifier (UDI) Barcode string. */
  udiCarrier?: DeviceUdiCarrier[];
  /** Status of the Device availability. */
  status?: 'active' | 'inactive' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for the dtatus of the Device availability. */
  statusReason?: CodeableConcept[];
  /** The distinct identification string. */
  distinctIdentifier?: string;
  /** The id and the extensions of distinctIdentifier. */
  _distinctIdentifier?: Element;
  /** Name of device manufacturer. */
  manufacturer?: string;
  /** The id and the extensions of manufacturer. */
  _manufacturer?: Element;
  /** Date when the device was made. */
  manufactureDate?: string;
  /** The id and the extensions of manufactureDate. */
  _manufactureDate?: Element;
  /** Date and time of expiry of this device (if applicable). */
  expirationDate?: string;
  /** The id and the extensions of expirationDate. */
  _expirationDate?: Element;
  /** Lot number of manufacture. */
  lotNumber?: string;
  /** The id and the extensions of lotNumber. */
  _lotNumber?: Element;
  /** Serial number assigned by the manufacturer. */
  serialNumber?: string;
  /** The id and the extensions of serialNumber. */
  _serialNumber?: Element;
  /** The name of the device as given by the manufacturer. */
  deviceName?: DeviceDeviceName[];
  /** The model number for the device. */
  modelNumber?: string;
  /** The id and the extensions of modelNumber. */
  _modelNumber?: Element;
  /** The part number of the device. */
  partNumber?: string;
  /** The id and the extensions of partNumber. */
  _partNumber?: Element;
  /** The kind or type of device. */
  type?: CodeableConcept;
  /** The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication. */
  specialization?: DeviceSpecialization[];
  /** The actual design of the device or software version running on the device. */
  version?: DeviceVersion[];
  /** The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties. */
  property?: DeviceProperty[];
  /** Patient to whom Device is affixed. Refers to: Patient. */
  patient?: Reference;
  /** Organization responsible for device. Refers to: Organization. */
  owner?: Reference;
  /** Details for human/organization for support. */
  contact?: ContactPoint[];
  /** Where the device is found. Refers to: Location. */
  location?: Reference;
  /** Network address to contact device. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Device notes and comments. */
  note?: Annotation[];
  /** Safety Characteristics of Device. */
  safety?: CodeableConcept[];
  /** The parent device. Refers to: Device. */
  parent?: Reference;
}
/** A type of a manufactured item that is used in the provision of healthcare without being substantially changed through that activity. */
export const Device: FhirSchema<Device> = domainResource(
  'Device',
  'A type of a manufactured item that is used in the provision of healthcare without being substantially changed through that activity.',
  () => ({
    identifier: many(Identifier, 'Instance identifier.'),
    definition: one(
      Reference,
      'The reference to the definition for the device. Refers to: DeviceDefinition.'
    ),
    udiCarrier: many(DeviceUdiCarrier, 'Unique Device Identifier (UDI) Barcode string.'),
    status: one(
      oneOf('active', 'inactive', 'entered-in-error', 'unknown'),
      'Status of the Device availability.'
    ),
    statusReason: many(CodeableConcept, 'Reason for the dtatus of the Device availability.'),
    distinctIdentifier: one(string, 'The distinct identification string.'),
    manufacturer: one(string, 'Name of device manufacturer.'),
    manufactureDate: one(dateTime, 'Date when the device was made.'),
    expirationDate: one(dateTime, 'Date and time of expiry of this device (if applicable).'),
    lotNumber: one(string, 'Lot number of manufacture.'),
    serialNumber: one(string, 'Serial number assigned by the manufacturer.'),
    deviceName: many(DeviceDeviceName, 'The name of the device as given by the manufacturer.'),
    modelNumber: one(string, 'The model number for the device.'),
    partNumber: one(string, 'The part number of the device.'),
    type: one(CodeableConcept, 'The kind or type of device.'),
    specialization: many(
      DeviceSpecialization,
      'The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication.'
    ),
    version: many(
      DeviceVersion,
      'The actual design of the device or software version running on the device.'
    ),
    property: many(
      DeviceProperty,
      'The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties.'
    ),
    patient: one(Reference, 'Patient to whom Device is affixed. Refers to: Patient.'),
    owner: one(Reference, 'Organization responsible for device. Refers to: Organization.'),
    contact: many(ContactPoint, 'Details for human/organization for support.'),
    location: one(Reference, 'Where the device is found. Refers to: Location.'),
    url: one(uri, 'Network address to contact device.'),
    note: many(Annotation, 'Device notes and comments.'),
    safety: many(CodeableConcept, 'Safety Characteristics of Device.'),
    parent: one(Reference, 'The parent device. Refers to: Device.'),
  })
);
