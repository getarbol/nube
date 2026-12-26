// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Reference, Timing } from './datatypes';

/** A record of a device being used by a patient where the record is the result of a report from the patient or another clinician. */
export interface DeviceUseStatement extends DomainResource {
  /** Which resource it is. */
  resourceType: 'DeviceUseStatement';
  /** External identifier for this record. */
  identifier?: Identifier[];
  /** Fulfills plan, proposal or order. Refers to: ServiceRequest. */
  basedOn?: Reference[];
  /** A code representing the patient or other source's judgment about the state of the device used that this statement is about. */
  status: 'active' | 'completed' | 'entered-in-error' | 'intended' | 'stopped' | 'on-hold';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Patient using device. Refers to: Patient, Group. */
  subject: Reference;
  /** Supporting information. Refers to: ServiceRequest, Procedure, Claim, Observation, QuestionnaireResponse, DocumentReference. */
  derivedFrom?: Reference[];
  /** How often the device was used. */
  timingTiming?: Timing;
  /** How often the device was used. */
  timingPeriod?: Period;
  /** How often the device was used. */
  timingDateTime?: string;
  /** The id and the extensions of timingDateTime. */
  _timingDateTime?: Element;
  /** When statement was recorded. */
  recordedOn?: string;
  /** The id and the extensions of recordedOn. */
  _recordedOn?: Element;
  /** Who made the statement. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson. */
  source?: Reference;
  /** Reference to device used. Refers to: Device. */
  device: Reference;
  /** Why device was used. */
  reasonCode?: CodeableConcept[];
  /** Why was DeviceUseStatement performed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference, Media. */
  reasonReference?: Reference[];
  /** Target body site. */
  bodySite?: CodeableConcept;
  /** Addition details (comments, instructions). */
  note?: Annotation[];
}
/** A record of a device being used by a patient where the record is the result of a report from the patient or another clinician. */
export const DeviceUseStatement: FhirSchema<DeviceUseStatement> = domainResource(
  'DeviceUseStatement',
  'A record of a device being used by a patient where the record is the result of a report from the patient or another clinician.',
  () => ({
    identifier: many(Identifier, 'External identifier for this record.'),
    basedOn: many(Reference, 'Fulfills plan, proposal or order. Refers to: ServiceRequest.'),
    status: one(
      oneOf('active', 'completed', 'entered-in-error', 'intended', 'stopped', 'on-hold'),
      "A code representing the patient or other source's judgment about the state of the device used that this statement is about."
    ),
    subject: one(Reference, 'Patient using device. Refers to: Patient, Group.'),
    derivedFrom: many(
      Reference,
      'Supporting information. Refers to: ServiceRequest, Procedure, Claim, Observation, QuestionnaireResponse, DocumentReference.'
    ),
    timingTiming: one(Timing, 'How often the device was used.'),
    timingPeriod: one(Period, 'How often the device was used.'),
    timingDateTime: one(dateTime, 'How often the device was used.'),
    recordedOn: one(dateTime, 'When statement was recorded.'),
    source: one(
      Reference,
      'Who made the statement. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    device: one(Reference, 'Reference to device used. Refers to: Device.'),
    reasonCode: many(CodeableConcept, 'Why device was used.'),
    reasonReference: many(
      Reference,
      'Why was DeviceUseStatement performed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference, Media.'
    ),
    bodySite: one(CodeableConcept, 'Target body site.'),
    note: many(Annotation, 'Addition details (comments, instructions).'),
  }),
  {
    required: ['status', 'subject', 'device'],
    choices: { 'timing[x]': ['timingTiming', 'timingPeriod', 'timingDateTime'] },
  }
);
