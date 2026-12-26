// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { date, many, one } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** Basic is used for handling concepts not yet defined in FHIR, narrative-only resources that don't map to an existing resource, and custom resources not appropriate for inclusion in the FHIR specification. */
export interface Basic extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Basic';
  /** Business identifier. */
  identifier?: Identifier[];
  /** Kind of Resource. */
  code: CodeableConcept;
  /** Identifies the focus of this resource. */
  subject?: Reference;
  /** When created. */
  created?: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Who created. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson, Organization. */
  author?: Reference;
}
/** Basic is used for handling concepts not yet defined in FHIR, narrative-only resources that don't map to an existing resource, and custom resources not appropriate for inclusion in the FHIR specification. */
export const Basic: FhirSchema<Basic> = domainResource(
  'Basic',
  "Basic is used for handling concepts not yet defined in FHIR, narrative-only resources that don't map to an existing resource, and custom resources not appropriate for inclusion in the FHIR specification.",
  () => ({
    identifier: many(Identifier, 'Business identifier.'),
    code: one(CodeableConcept, 'Kind of Resource.'),
    subject: one(Reference, 'Identifies the focus of this resource.'),
    created: one(date, 'When created.'),
    author: one(
      Reference,
      'Who created. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson, Organization.'
    ),
  }),
  { required: ['code'] }
);
