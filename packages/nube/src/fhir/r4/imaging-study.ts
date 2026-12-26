// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, id, many, one, oneOf, string, unsignedInt } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Coding, Identifier, Reference } from './datatypes';

/** Who performed the series. */
export type ImagingStudySeriesPerformer = R4.ImagingStudySeriesPerformer;
export const ImagingStudySeriesPerformer: FhirSchema<ImagingStudySeriesPerformer> = backbone("ImagingStudySeriesPerformer", "Who performed the series.", () => ({
  function: one(CodeableConcept, "Type of performance."),
  actor: one(Reference, "Who performed the series. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson."),
}), { required: ["actor"] });

/** A single SOP instance from the series. */
export type ImagingStudySeriesInstance = R4.ImagingStudySeriesInstance;
export const ImagingStudySeriesInstance: FhirSchema<ImagingStudySeriesInstance> = backbone("ImagingStudySeriesInstance", "A single SOP instance from the series.", () => ({
  uid: one(id, "DICOM SOP Instance UID."),
  sopClass: one(Coding, "DICOM class type."),
  number: one(unsignedInt, "The number of this instance in the series."),
  title: one(string, "Description of instance."),
}), { required: ["uid", "sopClass"] });

/** Each study has one or more series of instances. */
export type ImagingStudySeries = R4.ImagingStudySeries;
export const ImagingStudySeries: FhirSchema<ImagingStudySeries> = backbone("ImagingStudySeries", "Each study has one or more series of instances.", () => ({
  uid: one(id, "DICOM Series Instance UID for the series."),
  number: one(unsignedInt, "Numeric identifier of this series."),
  modality: one(Coding, "The modality of the instances in the series."),
  description: one(string, "A short human readable summary of the series."),
  numberOfInstances: one(unsignedInt, "Number of Series Related Instances."),
  endpoint: many(Reference, "Series access endpoint. Refers to: Endpoint."),
  bodySite: one(Coding, "Body part examined."),
  laterality: one(Coding, "Body part laterality."),
  specimen: many(Reference, "Specimen imaged. Refers to: Specimen."),
  started: one(dateTime, "When the series started."),
  performer: many(ImagingStudySeriesPerformer, "Who performed the series."),
  instance: many(ImagingStudySeriesInstance, "A single SOP instance from the series."),
}), { required: ["uid", "modality"] });

/** Representation of the content produced in a DICOM imaging study. */
export type ImagingStudy = R4.ImagingStudy;
export const ImagingStudy: FhirSchema<ImagingStudy> = domainResource("ImagingStudy", "Representation of the content produced in a DICOM imaging study.", () => ({
  identifier: many(Identifier, "Identifiers for the whole study."),
  status: one(oneOf("registered", "available", "cancelled", "entered-in-error", "unknown"), "The current state of the ImagingStudy."),
  modality: many(Coding, "All series modality if actual acquisition modalities."),
  subject: one(Reference, "Who or what is the subject of the study. Refers to: Patient, Device, Group."),
  encounter: one(Reference, "Encounter with which this imaging study is associated. Refers to: Encounter."),
  started: one(dateTime, "When the study was started."),
  basedOn: many(Reference, "Request fulfilled. Refers to: CarePlan, ServiceRequest, Appointment, AppointmentResponse, Task."),
  referrer: one(Reference, "Referring physician. Refers to: Practitioner, PractitionerRole."),
  interpreter: many(Reference, "Who interpreted images. Refers to: Practitioner, PractitionerRole."),
  endpoint: many(Reference, "Study access endpoint. Refers to: Endpoint."),
  numberOfSeries: one(unsignedInt, "Number of Study Related Series."),
  numberOfInstances: one(unsignedInt, "Number of Study Related Instances."),
  procedureReference: one(Reference, "The performed Procedure reference. Refers to: Procedure."),
  procedureCode: many(CodeableConcept, "The performed procedure code."),
  location: one(Reference, "Where ImagingStudy occurred. Refers to: Location."),
  reasonCode: many(CodeableConcept, "Why the study was requested."),
  reasonReference: many(Reference, "Why was study performed. Refers to: Condition, Observation, Media, DiagnosticReport, DocumentReference."),
  note: many(Annotation, "User-defined comments."),
  description: one(string, "Institution-generated description."),
  series: many(ImagingStudySeries, "Each study has one or more series of instances."),
}), { required: ["status", "subject"] });

