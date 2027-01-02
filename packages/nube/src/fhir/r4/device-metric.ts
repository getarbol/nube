// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { instant, listedCode, many, one, required } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference, Timing } from './datatypes';

/** Describes the calibrations that have been performed or that are required to be performed. */
export type DeviceMetricCalibration = R4.DeviceMetricCalibration;
export const DeviceMetricCalibration: FhirSchema<DeviceMetricCalibration> = backbone("DeviceMetricCalibration", "Describes the calibrations that have been performed or that are required to be performed.", () => ({
  type: one(listedCode("unspecified", "offset", "gain", "two-point"), "Describes the type of the calibration method."),
  state: one(listedCode("not-calibrated", "calibration-required", "calibrated", "unspecified"), "Describes the state of the calibration."),
  time: one(instant, "Describes the time last calibration has been performed."),
}));

/** Describes a measurement, calculation or setting capability of a medical device. */
export type DeviceMetric = R4.DeviceMetric;
export const DeviceMetric: FhirSchema<DeviceMetric> = domainResource("DeviceMetric", "Describes a measurement, calculation or setting capability of a medical device.", () => ({
  identifier: many(Identifier, "Instance identifier."),
  type: required(one(CodeableConcept, "Identity of metric, for example Heart Rate or PEEP Setting.")),
  unit: one(CodeableConcept, "Unit of Measure for the Metric."),
  source: one(Reference, "Describes the link to the source Device. Refers to: Device."),
  parent: one(Reference, "Describes the link to the parent Device. Refers to: Device."),
  operationalStatus: one(listedCode("on", "off", "standby", "entered-in-error"), "Indicates current operational state of the device."),
  color: one(listedCode("black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"), "Describes the color representation for the metric."),
  category: required(one(listedCode("measurement", "setting", "calculation", "unspecified"), "Indicates the category of the observation generation process.")),
  measurementPeriod: one(Timing, "Describes the measurement repetition time."),
  calibration: many(DeviceMetricCalibration),
}));

