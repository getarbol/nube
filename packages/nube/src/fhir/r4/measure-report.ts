// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { bound, canonical, dateTime, integer, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Reference } from './datatypes';

/** The populations in the group. */
export type MeasureReportGroupPopulation = R4.MeasureReportGroupPopulation;
export const MeasureReportGroupPopulation: FhirSchema<MeasureReportGroupPopulation> = backbone("MeasureReportGroupPopulation", "The populations in the group.", () => ({
  code: one(CodeableConcept, "The type of the population."),
  count: one(integer, "Size of the population."),
  subjectResults: one(Reference, "For subject-list reports, the subject results in this population. Refers to: List."),
}));

/** Stratifier component values. */
export type MeasureReportGroupStratifierStratumComponent = R4.MeasureReportGroupStratifierStratumComponent;
export const MeasureReportGroupStratifierStratumComponent: FhirSchema<MeasureReportGroupStratifierStratumComponent> = backbone("MeasureReportGroupStratifierStratumComponent", "Stratifier component values.", () => ({
  code: one(CodeableConcept, "What stratifier component of the group."),
  value: one(CodeableConcept, "The stratum component value, e.g. male."),
}), { required: ["code", "value"] });

/** Population results in this stratum. */
export type MeasureReportGroupStratifierStratumPopulation = R4.MeasureReportGroupStratifierStratumPopulation;
export const MeasureReportGroupStratifierStratumPopulation: FhirSchema<MeasureReportGroupStratifierStratumPopulation> = backbone("MeasureReportGroupStratifierStratumPopulation", "Population results in this stratum.", () => ({
  code: one(CodeableConcept, "The type of the population."),
  count: one(integer, "Size of the population."),
  subjectResults: one(Reference, "For subject-list reports, the subject results in this population. Refers to: List."),
}));

/** Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components. */
export type MeasureReportGroupStratifierStratum = R4.MeasureReportGroupStratifierStratum;
export const MeasureReportGroupStratifierStratum: FhirSchema<MeasureReportGroupStratifierStratum> = backbone("MeasureReportGroupStratifierStratum", "Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components.", () => ({
  value: one(CodeableConcept, "The stratum value, e.g. male."),
  component: many(MeasureReportGroupStratifierStratumComponent, "Stratifier component values."),
  population: many(MeasureReportGroupStratifierStratumPopulation, "Population results in this stratum."),
  measureScore: one(Quantity, "What score this stratum achieved."),
}));

/** Stratification results. */
export type MeasureReportGroupStratifier = R4.MeasureReportGroupStratifier;
export const MeasureReportGroupStratifier: FhirSchema<MeasureReportGroupStratifier> = backbone("MeasureReportGroupStratifier", "Stratification results.", () => ({
  code: many(CodeableConcept, "What stratifier of the group."),
  stratum: many(MeasureReportGroupStratifierStratum, "Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components."),
}));

/** Measure results for each group. */
export type MeasureReportGroup = R4.MeasureReportGroup;
export const MeasureReportGroup: FhirSchema<MeasureReportGroup> = backbone("MeasureReportGroup", "Measure results for each group.", () => ({
  code: one(CodeableConcept, "Meaning of the group."),
  population: many(MeasureReportGroupPopulation, "The populations in the group."),
  measureScore: one(Quantity, "What score this group achieved."),
  stratifier: many(MeasureReportGroupStratifier, "Stratification results."),
}));

/** The MeasureReport resource contains the results of the calculation of a measure; and optionally a reference to the resources involved in that calculation. */
export type MeasureReport = R4.MeasureReport;
export const MeasureReport: FhirSchema<MeasureReport> = domainResource("MeasureReport", "The MeasureReport resource contains the results of the calculation of a measure; and optionally a reference to the resources involved in that calculation.", () => ({
  identifier: many(Identifier, "Additional identifier for the MeasureReport."),
  status: one(oneOf("complete", "pending", "error"), "The MeasureReport status."),
  type: one(oneOf("individual", "subject-list", "summary", "data-collection"), "The type of measure report."),
  measure: one(canonical, "What measure was calculated. Refers to: Measure."),
  subject: one(Reference, "What individual(s) the report is for. Refers to: Patient, Practitioner, PractitionerRole, Location, Device, RelatedPerson, Group."),
  date: one(dateTime, "When the report was generated."),
  reporter: one(Reference, "Who is reporting the data. Refers to: Practitioner, PractitionerRole, Location, Organization."),
  period: one(Period, "What period the report covers."),
  improvementNotation: one(bound(CodeableConcept, { "http://terminology.hl7.org/CodeSystem/measure-improvement-notation": ["increase", "decrease"] }), "Whether improvement in the measure is noted by an increase or decrease in the measure score."),
  group: many(MeasureReportGroup, "Measure results for each group."),
  evaluatedResource: many(Reference, "What data was used to calculate the measure score."),
}), { required: ["status", "type", "measure", "period"] });

