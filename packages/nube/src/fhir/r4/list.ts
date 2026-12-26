// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, collection, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Reference } from './datatypes';

/** Entries in the list. */
export type ListEntry = R4.ListEntry;
export const ListEntry: FhirSchema<ListEntry> = backbone("ListEntry", "Entries in the list.", () => ({
  flag: one(CodeableConcept, "Status/Workflow information about this item."),
  deleted: one(boolean, "If this item is actually marked as deleted."),
  date: one(dateTime, "When item added to list."),
  item: one(Reference, "Actual entry."),
}), { required: ["item"] });

/** A list is a curated collection of resources. */
export type List = R4.List;
export const List: FhirSchema<List> = domainResource("List", "A list is a curated collection of resources.", () => ({
  identifier: many(Identifier, "Business identifier."),
  status: one(oneOf("current", "retired", "entered-in-error"), "Indicates the current state of this list."),
  mode: one(oneOf("working", "snapshot", "changes"), "How this list was prepared - whether it is a working list that is suitable for being maintained on an ongoing basis, or if it represents a snapshot of a list of items from another source, or whether it is a prepared list where items may be marked as added, modified or deleted."),
  title: one(string, "Descriptive name for the list."),
  code: one(CodeableConcept, "What the purpose of this list is."),
  subject: one(Reference, "If all resources have the same subject. Refers to: Patient, Group, Device, Location."),
  encounter: one(Reference, "Context in which list created. Refers to: Encounter."),
  date: one(dateTime, "When the list was prepared."),
  source: one(Reference, "Who and/or what defined the list contents (aka Author). Refers to: Practitioner, PractitionerRole, Patient, Device."),
  orderedBy: one(CodeableConcept, "What order the list has."),
  note: many(Annotation, "Comments about the list."),
  entry: collection(ListEntry, "Entries in the list."),
  emptyReason: one(CodeableConcept, "Why list is empty."),
}), { required: ["status", "mode"] });

