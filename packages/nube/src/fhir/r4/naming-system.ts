// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, many, markdown, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Period, UsageContext } from './datatypes';

/** Unique identifiers used for system. */
export type NamingSystemUniqueId = R4.NamingSystemUniqueId;
export const NamingSystemUniqueId: FhirSchema<NamingSystemUniqueId> = backbone("NamingSystemUniqueId", "Unique identifiers used for system.", () => ({
  type: one(oneOf("oid", "uuid", "uri", "other"), "Identifies the unique identifier scheme used for this particular identifier."),
  value: one(string, "The unique identifier."),
  preferred: one(boolean, "Is this the id that should be used for this type."),
  comment: one(string, "Notes about identifier usage."),
  period: one(Period, "When is identifier valid?"),
}), { required: ["type", "value"] });

/** A curated namespace that issues unique symbols within that namespace for the identification of concepts, people, devices, etc. */
export type NamingSystem = R4.NamingSystem;
export const NamingSystem: FhirSchema<NamingSystem> = domainResource("NamingSystem", "A curated namespace that issues unique symbols within that namespace for the identification of concepts, people, devices, etc.", () => ({
  name: one(string, "Name for this naming system (computer friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this naming system."),
  kind: one(oneOf("codesystem", "identifier", "root"), "Indicates the purpose for the naming system - what kinds of things does it make unique?"),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  responsible: one(string, "Who maintains system namespace?"),
  type: one(CodeableConcept, "e.g. driver, provider, patient, bank etc."),
  description: one(markdown, "Natural language description of the naming system."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for naming system (if applicable)."),
  usage: one(string, "How/where is it used."),
  uniqueId: many(NamingSystemUniqueId, "Unique identifiers used for system."),
}), { required: ["name", "status", "kind", "date", "uniqueId"] });

