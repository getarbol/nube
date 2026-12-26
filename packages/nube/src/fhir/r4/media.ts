// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, instant, many, one, oneOf, positiveInt, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, Attachment, CodeableConcept, Identifier, Period, Reference } from './datatypes';

/** A photo, video, or audio recording acquired or used in healthcare. */
export interface Media extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Media';
  /** Identifier(s) for the image. */
  identifier?: Identifier[];
  /** Procedure that caused this media to be created. Refers to: ServiceRequest, CarePlan. */
  basedOn?: Reference[];
  /** Part of referenced event. */
  partOf?: Reference[];
  /** The current state of the {{title}}. */
  status:
    | 'preparation'
    | 'in-progress'
    | 'not-done'
    | 'on-hold'
    | 'stopped'
    | 'completed'
    | 'entered-in-error'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Classification of media as image, video, or audio. */
  type?: CodeableConcept;
  /** The type of acquisition equipment/process. */
  modality?: CodeableConcept;
  /** Imaging view, e.g. Lateral or Antero-posterior. */
  view?: CodeableConcept;
  /** Who/What this Media is a record of. Refers to: Patient, Practitioner, PractitionerRole, Group, Device, Specimen, Location. */
  subject?: Reference;
  /** Encounter associated with media. Refers to: Encounter. */
  encounter?: Reference;
  /** When Media was collected. */
  createdDateTime?: string;
  /** The id and the extensions of createdDateTime. */
  _createdDateTime?: Element;
  /** When Media was collected. */
  createdPeriod?: Period;
  /** Date/Time this version was made available. */
  issued?: string;
  /** The id and the extensions of issued. */
  _issued?: Element;
  /** The person who generated the image. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson. */
  operator?: Reference;
  /** Why was event performed? */
  reasonCode?: CodeableConcept[];
  /** Observed body part. */
  bodySite?: CodeableConcept;
  /** Name of the device/manufacturer. */
  deviceName?: string;
  /** The id and the extensions of deviceName. */
  _deviceName?: Element;
  /** Observing Device. Refers to: Device, DeviceMetric. */
  device?: Reference;
  /** Height of the image in pixels (photo/video). */
  height?: number;
  /** The id and the extensions of height. */
  _height?: Element;
  /** Width of the image in pixels (photo/video). */
  width?: number;
  /** The id and the extensions of width. */
  _width?: Element;
  /** Number of frames if > 1 (photo). */
  frames?: number;
  /** The id and the extensions of frames. */
  _frames?: Element;
  /** Length in seconds (audio / video). */
  duration?: number;
  /** The id and the extensions of duration. */
  _duration?: Element;
  /** Actual Media - reference or data. */
  content: Attachment;
  /** Comments made about the media. */
  note?: Annotation[];
}
/** A photo, video, or audio recording acquired or used in healthcare. */
export const Media: FhirSchema<Media> = domainResource(
  'Media',
  'A photo, video, or audio recording acquired or used in healthcare.',
  () => ({
    identifier: many(Identifier, 'Identifier(s) for the image.'),
    basedOn: many(
      Reference,
      'Procedure that caused this media to be created. Refers to: ServiceRequest, CarePlan.'
    ),
    partOf: many(Reference, 'Part of referenced event.'),
    status: one(
      oneOf(
        'preparation',
        'in-progress',
        'not-done',
        'on-hold',
        'stopped',
        'completed',
        'entered-in-error',
        'unknown'
      ),
      'The current state of the {{title}}.'
    ),
    type: one(CodeableConcept, 'Classification of media as image, video, or audio.'),
    modality: one(CodeableConcept, 'The type of acquisition equipment/process.'),
    view: one(CodeableConcept, 'Imaging view, e.g. Lateral or Antero-posterior.'),
    subject: one(
      Reference,
      'Who/What this Media is a record of. Refers to: Patient, Practitioner, PractitionerRole, Group, Device, Specimen, Location.'
    ),
    encounter: one(Reference, 'Encounter associated with media. Refers to: Encounter.'),
    createdDateTime: one(dateTime, 'When Media was collected.'),
    createdPeriod: one(Period, 'When Media was collected.'),
    issued: one(instant, 'Date/Time this version was made available.'),
    operator: one(
      Reference,
      'The person who generated the image. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, Device, RelatedPerson.'
    ),
    reasonCode: many(CodeableConcept, 'Why was event performed?'),
    bodySite: one(CodeableConcept, 'Observed body part.'),
    deviceName: one(string, 'Name of the device/manufacturer.'),
    device: one(Reference, 'Observing Device. Refers to: Device, DeviceMetric.'),
    height: one(positiveInt, 'Height of the image in pixels (photo/video).'),
    width: one(positiveInt, 'Width of the image in pixels (photo/video).'),
    frames: one(positiveInt, 'Number of frames if > 1 (photo).'),
    duration: one(decimal, 'Length in seconds (audio / video).'),
    content: one(Attachment, 'Actual Media - reference or data.'),
    note: many(Annotation, 'Comments made about the media.'),
  }),
  {
    required: ['status', 'content'],
    choices: { 'created[x]': ['createdDateTime', 'createdPeriod'] },
  }
);
