// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, itself, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Narrative, Period, Reference } from './datatypes';

/** Attests to accuracy of composition. */
export type CompositionAttester = R4.CompositionAttester;
export const CompositionAttester: FhirSchema<CompositionAttester> = backbone("CompositionAttester", "Attests to accuracy of composition.", () => ({
  mode: one(oneOf("personal", "professional", "legal", "official"), "The type of attestation the authenticator offers."),
  time: one(dateTime, "When the composition was attested."),
  party: one(Reference, "Who attested the composition. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole, Organization."),
}), { required: ["mode"] });

/** Relationships to other compositions/documents. */
export type CompositionRelatesTo = R4.CompositionRelatesTo;
export const CompositionRelatesTo: FhirSchema<CompositionRelatesTo> = backbone("CompositionRelatesTo", "Relationships to other compositions/documents.", () => ({
  code: one(oneOf("replaces", "transforms", "signs", "appends"), "The type of relationship that this composition has with anther composition or document."),
  targetIdentifier: one(Identifier, "Target of the relationship. Refers to: Composition."),
  targetReference: one(Reference, "Target of the relationship. Refers to: Composition."),
}), { required: ["code"], requiredChoices: { "target[x]": ["targetIdentifier", "targetReference"] } });

/** The clinical service(s) being documented. */
export type CompositionEvent = R4.CompositionEvent;
export const CompositionEvent: FhirSchema<CompositionEvent> = backbone("CompositionEvent", "The clinical service(s) being documented.", () => ({
  code: many(CodeableConcept, "Code(s) that apply to the event being documented."),
  period: one(Period, "The period covered by the documentation."),
  detail: many(Reference, "The event(s) being documented."),
}));

/** Composition is broken into sections. */
export type CompositionSection = R4.CompositionSection;
export const CompositionSection: FhirSchema<CompositionSection> = backbone("CompositionSection", "Composition is broken into sections.", () => ({
  title: one(string, "Label for section (e.g. for ToC)."),
  code: one(CodeableConcept, "Classification of section (recommended)."),
  author: many(Reference, "Who and/or what authored the section. Refers to: Practitioner, PractitionerRole, Device, Patient, RelatedPerson, Organization."),
  focus: one(Reference, "Who/what the section is about, when it is not about the subject of composition."),
  text: one(Narrative, "Text summary of the section, for human interpretation."),
  mode: one(oneOf("working", "snapshot", "changes"), "How the entry list was prepared - whether it is a working list that is suitable for being maintained on an ongoing basis, or if it represents a snapshot of a list of items from another source, or whether it is a prepared list where items may be marked as added, modified or deleted."),
  orderedBy: one(CodeableConcept, "Order of section entries."),
  entry: many(Reference, "A reference to data that supports this section."),
  emptyReason: one(CodeableConcept, "Why the section is empty."),
  section: many(itself("CompositionSection"), "Nested Section."),
}));

/** A set of healthcare-related information that is assembled together into a single logical package that provides a single coherent statement of meaning, establishes its own context and that has clinical attestation with regard to who is making the statement. */
export type Composition = R4.Composition;
export const Composition: FhirSchema<Composition> = domainResource("Composition", "A set of healthcare-related information that is assembled together into a single logical package that provides a single coherent statement of meaning, establishes its own context and that has clinical attestation with regard to who is making the statement.", () => ({
  identifier: one(Identifier, "Version-independent identifier for the Composition."),
  status: one(oneOf("preliminary", "final", "amended", "entered-in-error"), "The workflow/clinical status of this composition."),
  type: one(CodeableConcept, "Kind of composition (LOINC if possible)."),
  category: many(CodeableConcept, "Categorization of Composition."),
  subject: one(Reference, "Who and/or what the composition is about."),
  encounter: one(Reference, "Context of the Composition. Refers to: Encounter."),
  date: one(dateTime, "Composition editing time."),
  author: many(Reference, "Who and/or what authored the composition. Refers to: Practitioner, PractitionerRole, Device, Patient, RelatedPerson, Organization."),
  title: one(string, "Human Readable name/title."),
  confidentiality: one(oneOf("U", "L", "M", "N", "R", "V"), "As defined by affinity domain."),
  attester: many(CompositionAttester, "Attests to accuracy of composition."),
  custodian: one(Reference, "Organization which maintains the composition. Refers to: Organization."),
  relatesTo: many(CompositionRelatesTo, "Relationships to other compositions/documents."),
  event: many(CompositionEvent, "The clinical service(s) being documented."),
  section: many(CompositionSection, "Composition is broken into sections."),
}), { required: ["status", "type", "date", "author", "title"] });

