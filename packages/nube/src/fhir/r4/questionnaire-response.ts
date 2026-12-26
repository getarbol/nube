// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  date,
  dateTime,
  decimal,
  integer,
  itself,
  many,
  one,
  oneOf,
  string,
  time,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, Coding, Identifier, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** The response(s) to the question. */
export interface QuestionnaireResponseItemAnswer extends BackboneElement {
  /** Single-valued answer to the question. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Single-valued answer to the question. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Single-valued answer to the question. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Single-valued answer to the question. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Single-valued answer to the question. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Single-valued answer to the question. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Single-valued answer to the question. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Single-valued answer to the question. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Single-valued answer to the question. */
  valueAttachment?: Attachment;
  /** Single-valued answer to the question. */
  valueCoding?: Coding;
  /** Single-valued answer to the question. */
  valueQuantity?: Quantity;
  /** Single-valued answer to the question. */
  valueReference?: Reference;
  /** Nested groups and questions. */
  item?: QuestionnaireResponseItem[];
}
const QuestionnaireResponseItemAnswer: FhirSchema<QuestionnaireResponseItemAnswer> = backbone(
  'QuestionnaireResponseItemAnswer',
  'The response(s) to the question.',
  () => ({
    valueBoolean: one(boolean, 'Single-valued answer to the question.'),
    valueDecimal: one(decimal, 'Single-valued answer to the question.'),
    valueInteger: one(integer, 'Single-valued answer to the question.'),
    valueDate: one(date, 'Single-valued answer to the question.'),
    valueDateTime: one(dateTime, 'Single-valued answer to the question.'),
    valueTime: one(time, 'Single-valued answer to the question.'),
    valueString: one(string, 'Single-valued answer to the question.'),
    valueUri: one(uri, 'Single-valued answer to the question.'),
    valueAttachment: one(Attachment, 'Single-valued answer to the question.'),
    valueCoding: one(Coding, 'Single-valued answer to the question.'),
    valueQuantity: one(Quantity, 'Single-valued answer to the question.'),
    valueReference: one(Reference, 'Single-valued answer to the question.'),
    item: many(itself('QuestionnaireResponseItem'), 'Nested groups and questions.'),
  }),
  {
    choices: {
      'value[x]': [
        'valueBoolean',
        'valueDecimal',
        'valueInteger',
        'valueDate',
        'valueDateTime',
        'valueTime',
        'valueString',
        'valueUri',
        'valueAttachment',
        'valueCoding',
        'valueQuantity',
        'valueReference',
      ],
    },
  }
);

/** Groups and questions. */
export interface QuestionnaireResponseItem extends BackboneElement {
  /** Pointer to specific item from Questionnaire. */
  linkId: string;
  /** The id and the extensions of linkId. */
  _linkId?: Element;
  /** ElementDefinition - details for the item. */
  definition?: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
  /** Name for group or question text. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** The response(s) to the question. */
  answer?: QuestionnaireResponseItemAnswer[];
  /** Nested questionnaire response items. */
  item?: QuestionnaireResponseItem[];
}
/** Groups and questions. */
export const QuestionnaireResponseItem: FhirSchema<QuestionnaireResponseItem> = backbone(
  'QuestionnaireResponseItem',
  'Groups and questions.',
  () => ({
    linkId: one(string, 'Pointer to specific item from Questionnaire.'),
    definition: one(uri, 'ElementDefinition - details for the item.'),
    text: one(string, 'Name for group or question text.'),
    answer: many(QuestionnaireResponseItemAnswer, 'The response(s) to the question.'),
    item: many(itself('QuestionnaireResponseItem'), 'Nested questionnaire response items.'),
  }),
  { required: ['linkId'] }
);

/** A structured set of questions and their answers. */
export interface QuestionnaireResponse extends DomainResource {
  /** Which resource it is. */
  resourceType: 'QuestionnaireResponse';
  /** Unique id for this set of answers. */
  identifier?: Identifier;
  /** Request fulfilled by this QuestionnaireResponse. Refers to: CarePlan, ServiceRequest. */
  basedOn?: Reference[];
  /** Part of this action. Refers to: Observation, Procedure. */
  partOf?: Reference[];
  /** Form being answered. Refers to: Questionnaire. */
  questionnaire?: string;
  /** The id and the extensions of questionnaire. */
  _questionnaire?: Element;
  /** The position of the questionnaire response within its overall lifecycle. */
  status: 'in-progress' | 'completed' | 'amended' | 'entered-in-error' | 'stopped';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The subject of the questions. */
  subject?: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Date the answers were gathered. */
  authored?: string;
  /** The id and the extensions of authored. */
  _authored?: Element;
  /** Person who received and recorded the answers. Refers to: Device, Practitioner, PractitionerRole, Patient, RelatedPerson, Organization. */
  author?: Reference;
  /** The person who answered the questions. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson. */
  source?: Reference;
  /** Groups and questions. */
  item?: QuestionnaireResponseItem[];
}
/** A structured set of questions and their answers. */
export const QuestionnaireResponse: FhirSchema<QuestionnaireResponse> = domainResource(
  'QuestionnaireResponse',
  'A structured set of questions and their answers.',
  () => ({
    identifier: one(Identifier, 'Unique id for this set of answers.'),
    basedOn: many(
      Reference,
      'Request fulfilled by this QuestionnaireResponse. Refers to: CarePlan, ServiceRequest.'
    ),
    partOf: many(Reference, 'Part of this action. Refers to: Observation, Procedure.'),
    questionnaire: one(canonical, 'Form being answered. Refers to: Questionnaire.'),
    status: one(
      oneOf('in-progress', 'completed', 'amended', 'entered-in-error', 'stopped'),
      'The position of the questionnaire response within its overall lifecycle.'
    ),
    subject: one(Reference, 'The subject of the questions.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    authored: one(dateTime, 'Date the answers were gathered.'),
    author: one(
      Reference,
      'Person who received and recorded the answers. Refers to: Device, Practitioner, PractitionerRole, Patient, RelatedPerson, Organization.'
    ),
    source: one(
      Reference,
      'The person who answered the questions. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    item: many(QuestionnaireResponseItem, 'Groups and questions.'),
  }),
  { required: ['status'] }
);
