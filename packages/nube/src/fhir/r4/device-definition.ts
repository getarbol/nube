// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, ContactPoint, Identifier, ProdCharacteristic, ProductShelfLife, Quantity, Reference } from './datatypes';

/** Unique Device Identifier (UDI) Barcode string. */
export type DeviceDefinitionUdiDeviceIdentifier = R4.DeviceDefinitionUdiDeviceIdentifier;
export const DeviceDefinitionUdiDeviceIdentifier: FhirSchema<DeviceDefinitionUdiDeviceIdentifier> = backbone("DeviceDefinitionUdiDeviceIdentifier", "Unique Device Identifier (UDI) Barcode string.", () => ({
  deviceIdentifier: one(string, "The identifier that is to be associated with every Device that references this DeviceDefintiion for the issuer and jurisdication porvided in the DeviceDefinition.udiDeviceIdentifier."),
  issuer: one(uri, "The organization that assigns the identifier algorithm."),
  jurisdiction: one(uri, "The jurisdiction to which the deviceIdentifier applies."),
}), { required: ["deviceIdentifier", "issuer", "jurisdiction"] });

/** A name given to the device to identify it. */
export type DeviceDefinitionDeviceName = R4.DeviceDefinitionDeviceName;
export const DeviceDefinitionDeviceName: FhirSchema<DeviceDefinitionDeviceName> = backbone("DeviceDefinitionDeviceName", "A name given to the device to identify it.", () => ({
  name: one(string, "The name of the device."),
  type: one(oneOf("udi-label-name", "user-friendly-name", "patient-reported-name", "manufacturer-name", "model-name", "other"), "The type of deviceName."),
}), { required: ["name", "type"] });

/** The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication. */
export type DeviceDefinitionSpecialization = R4.DeviceDefinitionSpecialization;
export const DeviceDefinitionSpecialization: FhirSchema<DeviceDefinitionSpecialization> = backbone("DeviceDefinitionSpecialization", "The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication.", () => ({
  systemType: one(string, "The standard that is used to operate and communicate."),
  version: one(string, "The version of the standard that is used to operate and communicate."),
}), { required: ["systemType"] });

/** Device capabilities. */
export type DeviceDefinitionCapability = R4.DeviceDefinitionCapability;
export const DeviceDefinitionCapability: FhirSchema<DeviceDefinitionCapability> = backbone("DeviceDefinitionCapability", "Device capabilities.", () => ({
  type: one(CodeableConcept, "Type of capability."),
  description: many(CodeableConcept, "Description of capability."),
}), { required: ["type"] });

/** The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties. */
export type DeviceDefinitionProperty = R4.DeviceDefinitionProperty;
export const DeviceDefinitionProperty: FhirSchema<DeviceDefinitionProperty> = backbone("DeviceDefinitionProperty", "The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties.", () => ({
  type: one(CodeableConcept, "Code that specifies the property DeviceDefinitionPropetyCode (Extensible)."),
  valueQuantity: many(Quantity, "Property value as a quantity."),
  valueCode: many(CodeableConcept, "Property value as a code, e.g., NTP4 (synced to NTP)."),
}), { required: ["type"] });

/** A substance used to create the material(s) of which the device is made. */
export type DeviceDefinitionMaterial = R4.DeviceDefinitionMaterial;
export const DeviceDefinitionMaterial: FhirSchema<DeviceDefinitionMaterial> = backbone("DeviceDefinitionMaterial", "A substance used to create the material(s) of which the device is made.", () => ({
  substance: one(CodeableConcept, "The substance."),
  alternate: one(boolean, "Indicates an alternative material of the device."),
  allergenicIndicator: one(boolean, "Whether the substance is a known or suspected allergen."),
}), { required: ["substance"] });

/** The characteristics, operational status and capabilities of a medical-related component of a medical device. */
export type DeviceDefinition = R4.DeviceDefinition;
export const DeviceDefinition: FhirSchema<DeviceDefinition> = domainResource("DeviceDefinition", "The characteristics, operational status and capabilities of a medical-related component of a medical device.", () => ({
  identifier: many(Identifier, "Instance identifier."),
  udiDeviceIdentifier: many(DeviceDefinitionUdiDeviceIdentifier, "Unique Device Identifier (UDI) Barcode string."),
  manufacturerString: one(string, "Name of device manufacturer. Refers to: Organization."),
  manufacturerReference: one(Reference, "Name of device manufacturer. Refers to: Organization."),
  deviceName: many(DeviceDefinitionDeviceName, "A name given to the device to identify it."),
  modelNumber: one(string, "The model number for the device."),
  type: one(CodeableConcept, "What kind of device or device system this is."),
  specialization: many(DeviceDefinitionSpecialization, "The capabilities supported on a device, the standards to which the device conforms for a particular purpose, and used for the communication."),
  version: many(string, "Available versions."),
  safety: many(CodeableConcept, "Safety characteristics of the device."),
  shelfLifeStorage: many(ProductShelfLife, "Shelf Life and storage information."),
  physicalCharacteristics: one(ProdCharacteristic, "Dimensions, color etc."),
  languageCode: many(CodeableConcept, "Language code for the human-readable text strings produced by the device (all supported)."),
  capability: many(DeviceDefinitionCapability, "Device capabilities."),
  property: many(DeviceDefinitionProperty, "The actual configuration settings of a device as it actually operates, e.g., regulation status, time properties."),
  owner: one(Reference, "Organization responsible for device. Refers to: Organization."),
  contact: many(ContactPoint, "Details for human/organization for support."),
  url: one(uri, "Network address to contact device."),
  onlineInformation: one(uri, "Access to on-line information."),
  note: many(Annotation, "Device notes and comments."),
  quantity: one(Quantity, "The quantity of the device present in the packaging (e.g. the number of devices present in a pack, or the number of devices in the same package of the medicinal product)."),
  parentDevice: one(Reference, "The parent device it can be part of. Refers to: DeviceDefinition."),
  material: many(DeviceDefinitionMaterial, "A substance used to create the material(s) of which the device is made."),
}), { choices: { "manufacturer[x]": ["manufacturerString", "manufacturerReference"] } });

