// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Reference, Timing } from './datatypes';

/** A record of a device being used by a patient where the record is the result of a report from the patient or another clinician. */
export type DeviceUseStatement = R4.DeviceUseStatement;
export const DeviceUseStatement: FhirSchema<DeviceUseStatement> = domainResource("DeviceUseStatement", "A record of a device being used by a patient where the record is the result of a report from the patient or another clinician.", () => ({
  identifier: many(Identifier, "External identifier for this record."),
  basedOn: many(Reference, "Fulfills plan, proposal or order. Refers to: ServiceRequest."),
  status: one(oneOf("active", "completed", "entered-in-error", "intended", "stopped", "on-hold"), "A code representing the patient or other source's judgment about the state of the device used that this statement is about."),
  subject: one(Reference, "Patient using device. Refers to: Patient, Group."),
  derivedFrom: many(Reference, "Supporting information. Refers to: ServiceRequest, Procedure, Claim, Observation, QuestionnaireResponse, DocumentReference."),
  timingTiming: one(Timing, "How often the device was used."),
  timingPeriod: one(Period, "How often the device was used."),
  timingDateTime: one(dateTime, "How often the device was used."),
  recordedOn: one(dateTime, "When statement was recorded."),
  source: one(Reference, "Who made the statement. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson."),
  device: one(Reference, "Reference to device used. Refers to: Device."),
  reasonCode: many(CodeableConcept, "Why device was used."),
  reasonReference: many(Reference, "Why was DeviceUseStatement performed? Refers to: Condition, Observation, DiagnosticReport, DocumentReference, Media."),
  bodySite: one(CodeableConcept, "Target body site."),
  note: many(Annotation, "Addition details (comments, instructions)."),
}), { required: ["status", "subject", "device"], choices: { "timing[x]": ["timingTiming", "timingPeriod", "timingDateTime"] } });

