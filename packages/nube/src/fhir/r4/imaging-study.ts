// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, id, many, one, oneOf, string, unsignedInt } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Coding, Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Who performed the series. */
export interface ImagingStudySeriesPerformer extends BackboneElement {
  /** Type of performance. */
  function?: CodeableConcept;
  /** Who performed the series. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson. */
  actor: Reference;
}
/** Who performed the series. */
export const ImagingStudySeriesPerformer: FhirSchema<ImagingStudySeriesPerformer> = backbone(
  'ImagingStudySeriesPerformer',
  'Who performed the series.',
  () => ({
    function: one(CodeableConcept, 'Type of performance.'),
    actor: one(
      Reference,
      'Who performed the series. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson.'
    ),
  }),
  { required: ['actor'] }
);

/** A single SOP instance from the series. */
export interface ImagingStudySeriesInstance extends BackboneElement {
  /** DICOM SOP Instance UID. */
  uid: string;
  /** The id and the extensions of uid. */
  _uid?: Element;
  /** DICOM class type. */
  sopClass: Coding;
  /** The number of this instance in the series. */
  number?: number;
  /** The id and the extensions of number. */
  _number?: Element;
  /** Description of instance. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
}
/** A single SOP instance from the series. */
export const ImagingStudySeriesInstance: FhirSchema<ImagingStudySeriesInstance> = backbone(
  'ImagingStudySeriesInstance',
  'A single SOP instance from the series.',
  () => ({
    uid: one(id, 'DICOM SOP Instance UID.'),
    sopClass: one(Coding, 'DICOM class type.'),
    number: one(unsignedInt, 'The number of this instance in the series.'),
    title: one(string, 'Description of instance.'),
  }),
  { required: ['uid', 'sopClass'] }
);

/** Each study has one or more series of instances. */
export interface ImagingStudySeries extends BackboneElement {
  /** DICOM Series Instance UID for the series. */
  uid: string;
  /** The id and the extensions of uid. */
  _uid?: Element;
  /** Numeric identifier of this series. */
  number?: number;
  /** The id and the extensions of number. */
  _number?: Element;
  /** The modality of the instances in the series. */
  modality: Coding;
  /** A short human readable summary of the series. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Number of Series Related Instances. */
  numberOfInstances?: number;
  /** The id and the extensions of numberOfInstances. */
  _numberOfInstances?: Element;
  /** Series access endpoint. Refers to: Endpoint. */
  endpoint?: Reference[];
  /** Body part examined. */
  bodySite?: Coding;
  /** Body part laterality. */
  laterality?: Coding;
  /** Specimen imaged. Refers to: Specimen. */
  specimen?: Reference[];
  /** When the series started. */
  started?: string;
  /** The id and the extensions of started. */
  _started?: Element;
  /** Who performed the series. */
  performer?: ImagingStudySeriesPerformer[];
  /** A single SOP instance from the series. */
  instance?: ImagingStudySeriesInstance[];
}
/** Each study has one or more series of instances. */
export const ImagingStudySeries: FhirSchema<ImagingStudySeries> = backbone(
  'ImagingStudySeries',
  'Each study has one or more series of instances.',
  () => ({
    uid: one(id, 'DICOM Series Instance UID for the series.'),
    number: one(unsignedInt, 'Numeric identifier of this series.'),
    modality: one(Coding, 'The modality of the instances in the series.'),
    description: one(string, 'A short human readable summary of the series.'),
    numberOfInstances: one(unsignedInt, 'Number of Series Related Instances.'),
    endpoint: many(Reference, 'Series access endpoint. Refers to: Endpoint.'),
    bodySite: one(Coding, 'Body part examined.'),
    laterality: one(Coding, 'Body part laterality.'),
    specimen: many(Reference, 'Specimen imaged. Refers to: Specimen.'),
    started: one(dateTime, 'When the series started.'),
    performer: many(ImagingStudySeriesPerformer, 'Who performed the series.'),
    instance: many(ImagingStudySeriesInstance, 'A single SOP instance from the series.'),
  }),
  { required: ['uid', 'modality'] }
);

/** Representation of the content produced in a DICOM imaging study. */
export interface ImagingStudy extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ImagingStudy';
  /** Identifiers for the whole study. */
  identifier?: Identifier[];
  /** The current state of the ImagingStudy. */
  status: 'registered' | 'available' | 'cancelled' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** All series modality if actual acquisition modalities. */
  modality?: Coding[];
  /** Who or what is the subject of the study. Refers to: Patient, Device, Group. */
  subject: Reference;
  /** Encounter with which this imaging study is associated. Refers to: Encounter. */
  encounter?: Reference;
  /** When the study was started. */
  started?: string;
  /** The id and the extensions of started. */
  _started?: Element;
  /** Request fulfilled. Refers to: CarePlan, ServiceRequest, Appointment, AppointmentResponse, Task. */
  basedOn?: Reference[];
  /** Referring physician. Refers to: Practitioner, PractitionerRole. */
  referrer?: Reference;
  /** Who interpreted images. Refers to: Practitioner, PractitionerRole. */
  interpreter?: Reference[];
  /** Study access endpoint. Refers to: Endpoint. */
  endpoint?: Reference[];
  /** Number of Study Related Series. */
  numberOfSeries?: number;
  /** The id and the extensions of numberOfSeries. */
  _numberOfSeries?: Element;
  /** Number of Study Related Instances. */
  numberOfInstances?: number;
  /** The id and the extensions of numberOfInstances. */
  _numberOfInstances?: Element;
  /** The performed Procedure reference. Refers to: Procedure. */
  procedureReference?: Reference;
  /** The performed procedure code. */
  procedureCode?: CodeableConcept[];
  /** Where ImagingStudy occurred. Refers to: Location. */
  location?: Reference;
  /** Why the study was requested. */
  reasonCode?: CodeableConcept[];
  /** Why was study performed. Refers to: Condition, Observation, Media, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** User-defined comments. */
  note?: Annotation[];
  /** Institution-generated description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Each study has one or more series of instances. */
  series?: ImagingStudySeries[];
}
/** Representation of the content produced in a DICOM imaging study. */
export const ImagingStudy: FhirSchema<ImagingStudy> = domainResource(
  'ImagingStudy',
  'Representation of the content produced in a DICOM imaging study.',
  () => ({
    identifier: many(Identifier, 'Identifiers for the whole study.'),
    status: one(
      oneOf('registered', 'available', 'cancelled', 'entered-in-error', 'unknown'),
      'The current state of the ImagingStudy.'
    ),
    modality: many(Coding, 'All series modality if actual acquisition modalities.'),
    subject: one(Reference, 'Who or what is the subject of the study. Refers to: Patient, Device, Group.'),
    encounter: one(Reference, 'Encounter with which this imaging study is associated. Refers to: Encounter.'),
    started: one(dateTime, 'When the study was started.'),
    basedOn: many(
      Reference,
      'Request fulfilled. Refers to: CarePlan, ServiceRequest, Appointment, AppointmentResponse, Task.'
    ),
    referrer: one(Reference, 'Referring physician. Refers to: Practitioner, PractitionerRole.'),
    interpreter: many(Reference, 'Who interpreted images. Refers to: Practitioner, PractitionerRole.'),
    endpoint: many(Reference, 'Study access endpoint. Refers to: Endpoint.'),
    numberOfSeries: one(unsignedInt, 'Number of Study Related Series.'),
    numberOfInstances: one(unsignedInt, 'Number of Study Related Instances.'),
    procedureReference: one(Reference, 'The performed Procedure reference. Refers to: Procedure.'),
    procedureCode: many(CodeableConcept, 'The performed procedure code.'),
    location: one(Reference, 'Where ImagingStudy occurred. Refers to: Location.'),
    reasonCode: many(CodeableConcept, 'Why the study was requested.'),
    reasonReference: many(
      Reference,
      'Why was study performed. Refers to: Condition, Observation, Media, DiagnosticReport, DocumentReference.'
    ),
    note: many(Annotation, 'User-defined comments.'),
    description: one(string, 'Institution-generated description.'),
    series: many(ImagingStudySeries, 'Each study has one or more series of instances.'),
  }),
  { required: ['status', 'subject'] }
);
