// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { instant, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference, Timing } from './datatypes';

/** Describes the calibrations that have been performed or that are required to be performed. */
export type DeviceMetricCalibration = R4.DeviceMetricCalibration;
export const DeviceMetricCalibration: FhirSchema<DeviceMetricCalibration> = backbone("DeviceMetricCalibration", "Describes the calibrations that have been performed or that are required to be performed.", () => ({
  type: one(oneOf("unspecified", "offset", "gain", "two-point"), "Describes the type of the calibration method."),
  state: one(oneOf("not-calibrated", "calibration-required", "calibrated", "unspecified"), "Describes the state of the calibration."),
  time: one(instant, "Describes the time last calibration has been performed."),
}));

/** Describes a measurement, calculation or setting capability of a medical device. */
export type DeviceMetric = R4.DeviceMetric;
export const DeviceMetric: FhirSchema<DeviceMetric> = domainResource("DeviceMetric", "Describes a measurement, calculation or setting capability of a medical device.", () => ({
  identifier: many(Identifier, "Instance identifier."),
  type: one(CodeableConcept, "Identity of metric, for example Heart Rate or PEEP Setting."),
  unit: one(CodeableConcept, "Unit of Measure for the Metric."),
  source: one(Reference, "Describes the link to the source Device. Refers to: Device."),
  parent: one(Reference, "Describes the link to the parent Device. Refers to: Device."),
  operationalStatus: one(oneOf("on", "off", "standby", "entered-in-error"), "Indicates current operational state of the device."),
  color: one(oneOf("black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"), "Describes the color representation for the metric."),
  category: one(oneOf("measurement", "setting", "calculation", "unspecified"), "Indicates the category of the observation generation process."),
  measurementPeriod: one(Timing, "Describes the measurement repetition time."),
  calibration: many(DeviceMetricCalibration, "Describes the calibrations that have been performed or that are required to be performed."),
}), { required: ["type", "category"] });

