// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, choice, dateTime, instant, integer, listedCode, many, one, required, string, time } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Ratio, Reference, SampledData, Timing } from './datatypes';

/** Provides guide for interpretation. */
export type ObservationReferenceRange = R4.ObservationReferenceRange;
export const ObservationReferenceRange: FhirSchema<ObservationReferenceRange> = backbone("ObservationReferenceRange", "Provides guide for interpretation.", () => ({
  low: one(Quantity, "Low Range, if relevant."),
  high: one(Quantity, "High Range, if relevant."),
  type: one(CodeableConcept, "Reference range qualifier."),
  appliesTo: many(CodeableConcept, "Reference range population."),
  age: one(Range, "Applicable age range, if relevant."),
  text: one(string, "Text based reference range in an observation."),
}));

/** Component results. */
export type ObservationComponent = R4.ObservationComponent;
export const ObservationComponent: FhirSchema<ObservationComponent> = backbone("ObservationComponent", "Component results.", () => ({
  code: required(one(CodeableConcept, "Type of component observation (code / type).")),
  value: choice({ Quantity, CodeableConcept, string, boolean, integer, Range, Ratio, SampledData, time, dateTime, Period }, "Actual component result."),
  dataAbsentReason: one(CodeableConcept, "Why the component result is missing."),
  interpretation: many(CodeableConcept, "High, low, normal, etc."),
  referenceRange: many(ObservationReferenceRange, "Provides guide for interpretation of component result."),
}));

/** Measurements and simple assertions made about a patient, device or other subject. */
export type Observation = R4.Observation;
export const Observation: FhirSchema<Observation> = domainResource("Observation", "Measurements and simple assertions made about a patient, device or other subject.", () => ({
  identifier: many(Identifier, "Business Identifier for observation."),
  basedOn: many(Reference, "Fulfills plan, proposal or order. Refers to: CarePlan, DeviceRequest, ImmunizationRecommendation, MedicationRequest, NutritionOrder, ServiceRequest."),
  partOf: many(Reference, "Part of referenced event. Refers to: MedicationAdministration, MedicationDispense, MedicationStatement, Procedure, Immunization, ImagingStudy."),
  status: required(one(listedCode("registered", "preliminary", "final", "amended", "corrected", "cancelled", "entered-in-error", "unknown"), "The status of the result value.")),
  category: many(CodeableConcept, "Classification of type of observation."),
  code: required(one(CodeableConcept, "Type of observation (code / type).")),
  subject: one(Reference, "Who and/or what the observation is about. Refers to: Patient, Group, Device, Location."),
  focus: many(Reference, "What the observation is about, when it is not about the subject of record."),
  encounter: one(Reference, "Healthcare event during which this observation is made. Refers to: Encounter."),
  effective: choice({ dateTime, Period, Timing, instant }, "Clinically relevant time/time-period for observation."),
  issued: one(instant, "Date/Time this version was made available."),
  performer: many(Reference, "Who is responsible for the observation. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, RelatedPerson."),
  value: choice({ Quantity, CodeableConcept, string, boolean, integer, Range, Ratio, SampledData, time, dateTime, Period }, "Actual result."),
  dataAbsentReason: one(CodeableConcept, "Why the result is missing."),
  interpretation: many(CodeableConcept, "High, low, normal, etc."),
  note: many(Annotation, "Comments about the observation."),
  bodySite: one(CodeableConcept, "Observed body part."),
  method: one(CodeableConcept, "How it was done."),
  specimen: one(Reference, "Specimen used for this observation. Refers to: Specimen."),
  device: one(Reference, "(Measurement) Device. Refers to: Device, DeviceMetric."),
  referenceRange: many(ObservationReferenceRange),
  hasMember: many(Reference, "Related resource that belongs to the Observation group. Refers to: Observation, QuestionnaireResponse, MolecularSequence."),
  derivedFrom: many(Reference, "Related measurements the observation is made from. Refers to: DocumentReference, ImagingStudy, Media, QuestionnaireResponse, Observation, MolecularSequence."),
  component: many(ObservationComponent),
}));

