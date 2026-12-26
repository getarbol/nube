// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactPoint, Identifier, Quantity, Reference } from './datatypes';

/** Unique Device Identifier (UDI) Barcode string. */
export type DeviceUdiCarrier = R4.DeviceUdiCarrier;
export const DeviceUdiCarrier: FhirSchema<DeviceUdiCarrier> = backbone("DeviceUdiCarrier", "Unique Device Identifier (UDI) Barcode string.", () => ({
  deviceIdentifier: one(string, "Mandatory fixed portion of UDI."),
  issuer: one(uri, "UDI Issuing Organization."),
  jurisdiction: one(uri, "Regional UDI authority."),
  carrierAIDC: one(base64Binary, "UDI Machine Readable Barcode String."),
  carrierHRF: one(string, "UDI Human Readable Barcode String."),
  entryType: one(oneOf("barcode", "rfid", "manual", "card", "self-reported", "unknown"), "A coded entry to indicate how the data was entered."),
}));

/** The name of the device as given by the manufacturer. */
export type DeviceDeviceName = R4.DeviceDeviceName;
export const DeviceDeviceName: FhirSchema<DeviceDeviceName> = backbone("DeviceDeviceName", "The name of the device as given by the manufacturer.", () => ({
  name: one(string, "The name of the device."),
  type: one(oneOf("udi-label-name", "user-friendly-name", "patient-reported-name", "manufacturer-name", "model-name", "other"), "The type of deviceName."),
}), { required: ["name", "type"] });

/** The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication. */
export type DeviceSpecialization = R4.DeviceSpecialization;
export const DeviceSpecialization: FhirSchema<DeviceSpecialization> = backbone("DeviceSpecialization", "The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication.", () => ({
  systemType: one(CodeableConcept, "The standard that is used to operate and communicate."),
  version: one(string, "The version of the standard that is used to operate and communicate."),
}), { required: ["systemType"] });

/** The actual design of the device or software version running on the device. */
export type DeviceVersion = R4.DeviceVersion;
export const DeviceVersion: FhirSchema<DeviceVersion> = backbone("DeviceVersion", "The actual design of the device or software version running on the device.", () => ({
  type: one(CodeableConcept, "The type of the device version."),
  component: one(Identifier, "A single component of the device version."),
  value: one(string, "The version text."),
}), { required: ["value"] });

/** The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties. */
export type DeviceProperty = R4.DeviceProperty;
export const DeviceProperty: FhirSchema<DeviceProperty> = backbone("DeviceProperty", "The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties.", () => ({
  type: one(CodeableConcept, "Code that specifies the property DeviceDefinitionPropetyCode (Extensible)."),
  valueQuantity: many(Quantity, "Property value as a quantity."),
  valueCode: many(CodeableConcept, "Property value as a code, e.g., NTP4 (synced to NTP)."),
}), { required: ["type"] });

/** A type of a manufactured item that is used in the provision of healthcare without being substantially changed through that activity. */
export type Device = R4.Device;
export const Device: FhirSchema<Device> = domainResource("Device", "A type of a manufactured item that is used in the provision of healthcare without being substantially changed through that activity.", () => ({
  identifier: many(Identifier, "Instance identifier."),
  definition: one(Reference, "The reference to the definition for the device. Refers to: DeviceDefinition."),
  udiCarrier: many(DeviceUdiCarrier, "Unique Device Identifier (UDI) Barcode string."),
  status: one(oneOf("active", "inactive", "entered-in-error", "unknown"), "Status of the Device availability."),
  statusReason: many(CodeableConcept, "Reason for the dtatus of the Device availability."),
  distinctIdentifier: one(string, "The distinct identification string."),
  manufacturer: one(string, "Name of device manufacturer."),
  manufactureDate: one(dateTime, "Date when the device was made."),
  expirationDate: one(dateTime, "Date and time of expiry of this device (if applicable)."),
  lotNumber: one(string, "Lot number of manufacture."),
  serialNumber: one(string, "Serial number assigned by the manufacturer."),
  deviceName: many(DeviceDeviceName, "The name of the device as given by the manufacturer."),
  modelNumber: one(string, "The model number for the device."),
  partNumber: one(string, "The part number of the device."),
  type: one(CodeableConcept, "The kind or type of device."),
  specialization: many(DeviceSpecialization, "The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication."),
  version: many(DeviceVersion, "The actual design of the device or software version running on the device."),
  property: many(DeviceProperty, "The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties."),
  patient: one(Reference, "Patient to whom Device is affixed. Refers to: Patient."),
  owner: one(Reference, "Organization responsible for device. Refers to: Organization."),
  contact: many(ContactPoint, "Details for human/organization for support."),
  location: one(Reference, "Where the device is found. Refers to: Location."),
  url: one(uri, "Network address to contact device."),
  note: many(Annotation, "Device notes and comments."),
  safety: many(CodeableConcept, "Safety Characteristics of Device."),
  parent: one(Reference, "The parent device. Refers to: Device."),
}));

