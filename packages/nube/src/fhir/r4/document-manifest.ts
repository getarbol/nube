// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';

/** Related things. */
export type DocumentManifestRelated = R4.DocumentManifestRelated;
export const DocumentManifestRelated: FhirSchema<DocumentManifestRelated> = backbone("DocumentManifestRelated", "Related things.", () => ({
  identifier: one(Identifier, "Identifiers of things that are related."),
  ref: one(Reference, "Related Resource."),
}));

/** A collection of documents compiled for a purpose together with metadata that applies to the collection. */
export type DocumentManifest = R4.DocumentManifest;
export const DocumentManifest: FhirSchema<DocumentManifest> = domainResource("DocumentManifest", "A collection of documents compiled for a purpose together with metadata that applies to the collection.", () => ({
  masterIdentifier: one(Identifier, "Unique Identifier for the set of documents."),
  identifier: many(Identifier, "Other identifiers for the manifest."),
  status: one(oneOf("current", "superseded", "entered-in-error"), "The status of this document manifest."),
  type: one(CodeableConcept, "Kind of document set."),
  subject: one(Reference, "The subject of the set of documents. Refers to: Patient, Practitioner, Group, Device."),
  created: one(dateTime, "When this document manifest created."),
  author: many(Reference, "Who and/or what authored the DocumentManifest. Refers to: Practitioner, PractitionerRole, Organization, Device, Patient, RelatedPerson."),
  recipient: many(Reference, "Intended to get notified about this set of documents. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson, Organization."),
  source: one(uri, "The source system/application/software."),
  description: one(string, "Human-readable description (title)."),
  content: many(Reference, "Items in manifest."),
  related: many(DocumentManifestRelated, "Related things."),
}), { required: ["status", "content"] });

