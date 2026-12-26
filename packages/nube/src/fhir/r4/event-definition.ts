// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import type { FhirSchema } from '../fhir-object';
import { boolean, date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Identifier, Period, Reference, RelatedArtifact, TriggerDefinition, UsageContext } from './datatypes';

/** The EventDefinition resource provides a reusable description of when a particular event can occur. */
export type EventDefinition = R4.EventDefinition;
export const EventDefinition: FhirSchema<EventDefinition> = domainResource("EventDefinition", "The EventDefinition resource provides a reusable description of when a particular event can occur.", () => ({
  url: one(uri, "Canonical identifier for this event definition, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the event definition."),
  version: one(string, "Business version of the event definition."),
  name: one(string, "Name for this event definition (computer friendly)."),
  title: one(string, "Name for this event definition (human friendly)."),
  subtitle: one(string, "Subordinate title of the event definition."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this event definition."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  subjectCodeableConcept: one(CodeableConcept, "Type of individual the event definition is focused on. Refers to: Group."),
  subjectReference: one(Reference, "Type of individual the event definition is focused on. Refers to: Group."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the event definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for event definition (if applicable)."),
  purpose: one(markdown, "Why this event definition is defined."),
  usage: one(string, "Describes the clinical usage of the event definition."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the event definition was approved by publisher."),
  lastReviewDate: one(date, "When the event definition was last reviewed."),
  effectivePeriod: one(Period, "When the event definition is expected to be used."),
  topic: many(CodeableConcept, "E.g. Education, Treatment, Assessment, etc."),
  author: many(ContactDetail, "Who authored the content."),
  editor: many(ContactDetail, "Who edited the content."),
  reviewer: many(ContactDetail, "Who reviewed the content."),
  endorser: many(ContactDetail, "Who endorsed the content."),
  relatedArtifact: many(RelatedArtifact, "Additional documentation, citations, etc."),
  trigger: many(TriggerDefinition, "\"when\" the event occurs (multiple = 'or')."),
}), { required: ["status", "trigger"], choices: { "subject[x]": ["subjectCodeableConcept", "subjectReference"] } });

