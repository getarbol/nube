// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier, Reference } from './datatypes';

/** Record details about an anatomical structure. */
export type BodyStructure = R4.BodyStructure;
export const BodyStructure: FhirSchema<BodyStructure> = domainResource("BodyStructure", "Record details about an anatomical structure.", () => ({
  identifier: many(Identifier, "Bodystructure identifier."),
  active: one(boolean, "Whether this record is in active use."),
  morphology: one(CodeableConcept, "Kind of Structure."),
  location: one(CodeableConcept, "Body site."),
  locationQualifier: many(CodeableConcept, "Body site modifier."),
  description: one(string, "Text description."),
  image: many(Attachment, "Attached images."),
  patient: one(Reference, "Who this is about. Refers to: Patient."),
}), { required: ["patient"] });

