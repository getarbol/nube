// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { instant, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, Coding, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Relationships to other documents. */
export interface DocumentReferenceRelatesTo extends BackboneElement {
  /** The type of relationship that this document has with anther document. */
  code: 'replaces' | 'transforms' | 'signs' | 'appends';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Target of the relationship. Refers to: DocumentReference. */
  target: Reference;
}
/** Relationships to other documents. */
export const DocumentReferenceRelatesTo: FhirSchema<DocumentReferenceRelatesTo> = backbone(
  'DocumentReferenceRelatesTo',
  'Relationships to other documents.',
  () => ({
    code: one(
      oneOf('replaces', 'transforms', 'signs', 'appends'),
      'The type of relationship that this document has with anther document.'
    ),
    target: one(Reference, 'Target of the relationship. Refers to: DocumentReference.'),
  }),
  { required: ['code', 'target'] }
);

/** Document referenced. */
export interface DocumentReferenceContent extends BackboneElement {
  /** Where to access the document. */
  attachment: Attachment;
  /** Format/content rules for the document. */
  format?: Coding;
}
/** Document referenced. */
export const DocumentReferenceContent: FhirSchema<DocumentReferenceContent> = backbone(
  'DocumentReferenceContent',
  'Document referenced.',
  () => ({
    attachment: one(Attachment, 'Where to access the document.'),
    format: one(Coding, 'Format/content rules for the document.'),
  }),
  { required: ['attachment'] }
);

/** Clinical context of document. */
export interface DocumentReferenceContext extends BackboneElement {
  /** Context of the document content. Refers to: Encounter, EpisodeOfCare. */
  encounter?: Reference[];
  /** Main clinical acts documented. */
  event?: CodeableConcept[];
  /** Time of service that is being documented. */
  period?: Period;
  /** Kind of facility where patient was seen. */
  facilityType?: CodeableConcept;
  /** Additional details about where the content was created (e.g. clinical specialty). */
  practiceSetting?: CodeableConcept;
  /** Patient demographics from source. Refers to: Patient. */
  sourcePatientInfo?: Reference;
  /** Related identifiers or resources. */
  related?: Reference[];
}
/** Clinical context of document. */
export const DocumentReferenceContext: FhirSchema<DocumentReferenceContext> = backbone(
  'DocumentReferenceContext',
  'Clinical context of document.',
  () => ({
    encounter: many(Reference, 'Context of the document content. Refers to: Encounter, EpisodeOfCare.'),
    event: many(CodeableConcept, 'Main clinical acts documented.'),
    period: one(Period, 'Time of service that is being documented.'),
    facilityType: one(CodeableConcept, 'Kind of facility where patient was seen.'),
    practiceSetting: one(
      CodeableConcept,
      'Additional details about where the content was created (e.g. clinical specialty).'
    ),
    sourcePatientInfo: one(Reference, 'Patient demographics from source. Refers to: Patient.'),
    related: many(Reference, 'Related identifiers or resources.'),
  })
);

/** A reference to a document of any kind for any purpose. */
export interface DocumentReference extends DomainResource {
  /** Which resource it is. */
  resourceType: 'DocumentReference';
  /** Master Version Specific Identifier. */
  masterIdentifier?: Identifier;
  /** Other identifiers for the document. */
  identifier?: Identifier[];
  /** The status of this document reference. */
  status: 'current' | 'superseded' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The status of the underlying document. */
  docStatus?: 'preliminary' | 'final' | 'amended' | 'entered-in-error';
  /** The id and the extensions of docStatus. */
  _docStatus?: Element;
  /** Kind of document (LOINC if possible). */
  type?: CodeableConcept;
  /** Categorization of document. */
  category?: CodeableConcept[];
  /** Who/what is the subject of the document. Refers to: Patient, Practitioner, Group, Device. */
  subject?: Reference;
  /** When this document reference was created. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Who and/or what authored the document. Refers to: Practitioner, PractitionerRole, Organization, Device, Patient, RelatedPerson. */
  author?: Reference[];
  /** Who/what authenticated the document. Refers to: Practitioner, PractitionerRole, Organization. */
  authenticator?: Reference;
  /** Organization which maintains the document. Refers to: Organization. */
  custodian?: Reference;
  /** Relationships to other documents. */
  relatesTo?: DocumentReferenceRelatesTo[];
  /** Human-readable description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Document security-tags. */
  securityLabel?: CodeableConcept[];
  /** Document referenced. */
  content: DocumentReferenceContent[];
  /** Clinical context of document. */
  context?: DocumentReferenceContext;
}
/** A reference to a document of any kind for any purpose. */
export const DocumentReference: FhirSchema<DocumentReference> = domainResource(
  'DocumentReference',
  'A reference to a document of any kind for any purpose.',
  () => ({
    masterIdentifier: one(Identifier, 'Master Version Specific Identifier.'),
    identifier: many(Identifier, 'Other identifiers for the document.'),
    status: one(oneOf('current', 'superseded', 'entered-in-error'), 'The status of this document reference.'),
    docStatus: one(
      oneOf('preliminary', 'final', 'amended', 'entered-in-error'),
      'The status of the underlying document.'
    ),
    type: one(CodeableConcept, 'Kind of document (LOINC if possible).'),
    category: many(CodeableConcept, 'Categorization of document.'),
    subject: one(
      Reference,
      'Who/what is the subject of the document. Refers to: Patient, Practitioner, Group, Device.'
    ),
    date: one(instant, 'When this document reference was created.'),
    author: many(
      Reference,
      'Who and/or what authored the document. Refers to: Practitioner, PractitionerRole, Organization, Device, Patient, RelatedPerson.'
    ),
    authenticator: one(
      Reference,
      'Who/what authenticated the document. Refers to: Practitioner, PractitionerRole, Organization.'
    ),
    custodian: one(Reference, 'Organization which maintains the document. Refers to: Organization.'),
    relatesTo: many(DocumentReferenceRelatesTo, 'Relationships to other documents.'),
    description: one(string, 'Human-readable description.'),
    securityLabel: many(CodeableConcept, 'Document security-tags.'),
    content: many(DocumentReferenceContent, 'Document referenced.'),
    context: one(DocumentReferenceContext, 'Clinical context of document.'),
  }),
  { required: ['status', 'content'] }
);
