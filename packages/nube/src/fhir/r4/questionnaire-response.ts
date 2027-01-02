// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, choice, date, dateTime, decimal, integer, itself, listedCode, many, one, required, string, time, uri } from '../fields';
import { domainResource } from '../resource';
import { Attachment, Coding, Identifier, Quantity, Reference } from './datatypes';

const QuestionnaireResponseItemAnswer: FhirSchema<R4.QuestionnaireResponseItemAnswer> = backbone("QuestionnaireResponseItemAnswer", "The response(s) to the question.", () => ({
  value: choice({ boolean, decimal, integer, date, dateTime, time, string, uri, Attachment, Coding, Quantity, Reference }, "Single-valued answer to the question."),
  item: many(itself("QuestionnaireResponseItem"), "Nested groups and questions."),
}));

/** Groups and questions. */
export type QuestionnaireResponseItem = R4.QuestionnaireResponseItem;
export const QuestionnaireResponseItem: FhirSchema<QuestionnaireResponseItem> = backbone("QuestionnaireResponseItem", "Groups and questions.", () => ({
  linkId: required(one(string, "Pointer to specific item from Questionnaire.")),
  definition: one(uri, "ElementDefinition - details for the item."),
  text: one(string, "Name for group or question text."),
  answer: many(QuestionnaireResponseItemAnswer),
  item: many(itself("QuestionnaireResponseItem"), "Nested questionnaire response items."),
}));

/** A structured set of questions and their answers. */
export type QuestionnaireResponse = R4.QuestionnaireResponse;
export const QuestionnaireResponse: FhirSchema<QuestionnaireResponse> = domainResource("QuestionnaireResponse", "A structured set of questions and their answers.", () => ({
  identifier: one(Identifier, "Unique id for this set of answers."),
  basedOn: many(Reference, "Request fulfilled by this QuestionnaireResponse. Refers to: CarePlan, ServiceRequest."),
  partOf: many(Reference, "Part of this action. Refers to: Observation, Procedure."),
  questionnaire: one(canonical, "Form being answered. Refers to: Questionnaire."),
  status: required(one(listedCode("in-progress", "completed", "amended", "entered-in-error", "stopped"), "The position of the questionnaire response within its overall lifecycle.")),
  subject: one(Reference, "The subject of the questions."),
  encounter: one(Reference, "Encounter created as part of. Refers to: Encounter."),
  authored: one(dateTime, "Date the answers were gathered."),
  author: one(Reference, "Person who received and recorded the answers. Refers to: Device, Practitioner, PractitionerRole, Patient, RelatedPerson, Organization."),
  source: one(Reference, "The person who answered the questions. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson."),
  item: many(QuestionnaireResponseItem),
}));

