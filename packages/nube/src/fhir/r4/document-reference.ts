// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { instant, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Coding, Identifier, Period, Reference } from './datatypes';

/** Relationships to other documents. */
export type DocumentReferenceRelatesTo = R4.DocumentReferenceRelatesTo;
export const DocumentReferenceRelatesTo: FhirSchema<DocumentReferenceRelatesTo> = backbone("DocumentReferenceRelatesTo", "Relationships to other documents.", () => ({
  code: one(oneOf("replaces", "transforms", "signs", "appends"), "The type of relationship that this document has with anther document."),
  target: one(Reference, "Target of the relationship. Refers to: DocumentReference."),
}), { required: ["code", "target"] });

/** Document referenced. */
export type DocumentReferenceContent = R4.DocumentReferenceContent;
export const DocumentReferenceContent: FhirSchema<DocumentReferenceContent> = backbone("DocumentReferenceContent", "Document referenced.", () => ({
  attachment: one(Attachment, "Where to access the document."),
  format: one(Coding, "Format/content rules for the document."),
}), { required: ["attachment"] });

/** Clinical context of document. */
export type DocumentReferenceContext = R4.DocumentReferenceContext;
export const DocumentReferenceContext: FhirSchema<DocumentReferenceContext> = backbone("DocumentReferenceContext", "Clinical context of document.", () => ({
  encounter: many(Reference, "Context of the document content. Refers to: Encounter, EpisodeOfCare."),
  event: many(CodeableConcept, "Main clinical acts documented."),
  period: one(Period, "Time of service that is being documented."),
  facilityType: one(CodeableConcept, "Kind of facility where patient was seen."),
  practiceSetting: one(CodeableConcept, "Additional details about where the content was created (e.g. clinical specialty)."),
  sourcePatientInfo: one(Reference, "Patient demographics from source. Refers to: Patient."),
  related: many(Reference, "Related identifiers or resources."),
}));

/** A reference to a document of any kind for any purpose. */
export type DocumentReference = R4.DocumentReference;
export const DocumentReference: FhirSchema<DocumentReference> = domainResource("DocumentReference", "A reference to a document of any kind for any purpose.", () => ({
  masterIdentifier: one(Identifier, "Master Version Specific Identifier."),
  identifier: many(Identifier, "Other identifiers for the document."),
  status: one(oneOf("current", "superseded", "entered-in-error"), "The status of this document reference."),
  docStatus: one(oneOf("preliminary", "final", "amended", "entered-in-error"), "The status of the underlying document."),
  type: one(CodeableConcept, "Kind of document (LOINC if possible)."),
  category: many(CodeableConcept, "Categorization of document."),
  subject: one(Reference, "Who/what is the subject of the document. Refers to: Patient, Practitioner, Group, Device."),
  date: one(instant, "When this document reference was created."),
  author: many(Reference, "Who and/or what authored the document. Refers to: Practitioner, PractitionerRole, Organization, Device, Patient, RelatedPerson."),
  authenticator: one(Reference, "Who/what authenticated the document. Refers to: Practitioner, PractitionerRole, Organization."),
  custodian: one(Reference, "Organization which maintains the document. Refers to: Organization."),
  relatesTo: many(DocumentReferenceRelatesTo, "Relationships to other documents."),
  description: one(string, "Human-readable description."),
  securityLabel: many(CodeableConcept, "Document security-tags."),
  content: many(DocumentReferenceContent, "Document referenced."),
  context: one(DocumentReferenceContext, "Clinical context of document."),
}), { required: ["status", "content"] });

