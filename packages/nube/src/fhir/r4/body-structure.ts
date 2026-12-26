// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier, Reference } from './datatypes';

/** Record details about an anatomical structure. */
export interface BodyStructure extends DomainResource {
  /** Which resource it is. */
  resourceType: 'BodyStructure';
  /** Bodystructure identifier. */
  identifier?: Identifier[];
  /** Whether this record is in active use. */
  active?: boolean;
  /** The id and the extensions of active. */
  _active?: Element;
  /** Kind of Structure. */
  morphology?: CodeableConcept;
  /** Body site. */
  location?: CodeableConcept;
  /** Body site modifier. */
  locationQualifier?: CodeableConcept[];
  /** Text description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Attached images. */
  image?: Attachment[];
  /** Who this is about. Refers to: Patient. */
  patient: Reference;
}
/** Record details about an anatomical structure. */
export const BodyStructure: FhirSchema<BodyStructure> = domainResource(
  'BodyStructure',
  'Record details about an anatomical structure.',
  () => ({
    identifier: many(Identifier, 'Bodystructure identifier.'),
    active: one(boolean, 'Whether this record is in active use.'),
    morphology: one(CodeableConcept, 'Kind of Structure.'),
    location: one(CodeableConcept, 'Body site.'),
    locationQualifier: many(CodeableConcept, 'Body site modifier.'),
    description: one(string, 'Text description.'),
    image: many(Attachment, 'Attached images.'),
    patient: one(Reference, 'Who this is about. Refers to: Patient.'),
  }),
  { required: ['patient'] }
);
