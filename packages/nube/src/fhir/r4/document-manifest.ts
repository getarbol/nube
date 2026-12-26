// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Related things. */
export interface DocumentManifestRelated extends BackboneElement {
  /** Identifiers of things that are related. */
  identifier?: Identifier;
  /** Related Resource. */
  ref?: Reference;
}
/** Related things. */
export const DocumentManifestRelated: FhirSchema<DocumentManifestRelated> = backbone(
  'DocumentManifestRelated',
  'Related things.',
  () => ({
    identifier: one(Identifier, 'Identifiers of things that are related.'),
    ref: one(Reference, 'Related Resource.'),
  })
);

/** A collection of documents compiled for a purpose together with metadata that applies to the collection. */
export interface DocumentManifest extends DomainResource {
  /** Which resource it is. */
  resourceType: 'DocumentManifest';
  /** Unique Identifier for the set of documents. */
  masterIdentifier?: Identifier;
  /** Other identifiers for the manifest. */
  identifier?: Identifier[];
  /** The status of this document manifest. */
  status: 'current' | 'superseded' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Kind of document set. */
  type?: CodeableConcept;
  /** The subject of the set of documents. Refers to: Patient, Practitioner, Group, Device. */
  subject?: Reference;
  /** When this document manifest created. */
  created?: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Who and/or what authored the DocumentManifest. Refers to: Practitioner, PractitionerRole, Organization, Device, Patient, RelatedPerson. */
  author?: Reference[];
  /** Intended to get notified about this set of documents. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization. */
  recipient?: Reference[];
  /** The source system/application/software. */
  source?: string;
  /** The id and the extensions of source. */
  _source?: Element;
  /** Human-readable description (title). */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Items in manifest. */
  content: Reference[];
  /** Related things. */
  related?: DocumentManifestRelated[];
}
/** A collection of documents compiled for a purpose together with metadata that applies to the collection. */
export const DocumentManifest: FhirSchema<DocumentManifest> = domainResource(
  'DocumentManifest',
  'A collection of documents compiled for a purpose together with metadata that applies to the collection.',
  () => ({
    masterIdentifier: one(Identifier, 'Unique Identifier for the set of documents.'),
    identifier: many(Identifier, 'Other identifiers for the manifest.'),
    status: one(oneOf('current', 'superseded', 'entered-in-error'), 'The status of this document manifest.'),
    type: one(CodeableConcept, 'Kind of document set.'),
    subject: one(
      Reference,
      'The subject of the set of documents. Refers to: Patient, Practitioner, Group, Device.'
    ),
    created: one(dateTime, 'When this document manifest created.'),
    author: many(
      Reference,
      'Who and/or what authored the DocumentManifest. Refers to: Practitioner, PractitionerRole, Organization, Device, Patient, RelatedPerson.'
    ),
    recipient: many(
      Reference,
      'Intended to get notified about this set of documents. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization.'
    ),
    source: one(uri, 'The source system/application/software.'),
    description: one(string, 'Human-readable description (title).'),
    content: many(Reference, 'Items in manifest.'),
    related: many(DocumentManifestRelated, 'Related things.'),
  }),
  { required: ['status', 'content'] }
);
