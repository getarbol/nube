// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, many, one, oneOf, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, DataRequirement, Identifier, Reference } from './datatypes';

/** A guidance response is the formal response to a guidance request, including any output parameters returned by the evaluation, as well as the description of any proposed actions to be taken. */
export interface GuidanceResponse extends DomainResource {
  /** Which resource it is. */
  resourceType: 'GuidanceResponse';
  /** The identifier of the request associated with this response, if any. */
  requestIdentifier?: Identifier;
  /** Business identifier. */
  identifier?: Identifier[];
  /** What guidance was requested. */
  moduleUri?: string;
  /** The id and the extensions of moduleUri. */
  _moduleUri?: Element;
  /** What guidance was requested. */
  moduleCanonical?: string;
  /** The id and the extensions of moduleCanonical. */
  _moduleCanonical?: Element;
  /** What guidance was requested. */
  moduleCodeableConcept?: CodeableConcept;
  /** The status of the response. */
  status: 'success' | 'data-requested' | 'data-required' | 'in-progress' | 'failure' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Patient the request was performed for. Refers to: Patient, Group. */
  subject?: Reference;
  /** Encounter during which the response was returned. Refers to: Encounter. */
  encounter?: Reference;
  /** When the guidance response was processed. */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** Device returning the guidance. Refers to: Device. */
  performer?: Reference;
  /** Why guidance is needed. */
  reasonCode?: CodeableConcept[];
  /** Why guidance is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Additional notes about the response. */
  note?: Annotation[];
  /** Messages resulting from the evaluation of the artifact or artifacts. Refers to: OperationOutcome. */
  evaluationMessage?: Reference[];
  /** The output parameters of the evaluation, if any. Refers to: Parameters. */
  outputParameters?: Reference;
  /** Proposed actions, if any. Refers to: CarePlan, RequestGroup. */
  result?: Reference;
  /** Additional required data. */
  dataRequirement?: DataRequirement[];
}
/** A guidance response is the formal response to a guidance request, including any output parameters returned by the evaluation, as well as the description of any proposed actions to be taken. */
export const GuidanceResponse: FhirSchema<GuidanceResponse> = domainResource(
  'GuidanceResponse',
  'A guidance response is the formal response to a guidance request, including any output parameters returned by the evaluation, as well as the description of any proposed actions to be taken.',
  () => ({
    requestIdentifier: one(
      Identifier,
      'The identifier of the request associated with this response, if any.'
    ),
    identifier: many(Identifier, 'Business identifier.'),
    moduleUri: one(uri, 'What guidance was requested.'),
    moduleCanonical: one(canonical, 'What guidance was requested.'),
    moduleCodeableConcept: one(CodeableConcept, 'What guidance was requested.'),
    status: one(
      oneOf('success', 'data-requested', 'data-required', 'in-progress', 'failure', 'entered-in-error'),
      'The status of the response.'
    ),
    subject: one(Reference, 'Patient the request was performed for. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter during which the response was returned. Refers to: Encounter.'),
    occurrenceDateTime: one(dateTime, 'When the guidance response was processed.'),
    performer: one(Reference, 'Device returning the guidance. Refers to: Device.'),
    reasonCode: many(CodeableConcept, 'Why guidance is needed.'),
    reasonReference: many(
      Reference,
      'Why guidance is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    note: many(Annotation, 'Additional notes about the response.'),
    evaluationMessage: many(
      Reference,
      'Messages resulting from the evaluation of the artifact or artifacts. Refers to: OperationOutcome.'
    ),
    outputParameters: one(
      Reference,
      'The output parameters of the evaluation, if any. Refers to: Parameters.'
    ),
    result: one(Reference, 'Proposed actions, if any. Refers to: CarePlan, RequestGroup.'),
    dataRequirement: many(DataRequirement, 'Additional required data.'),
  }),
  {
    required: ['status'],
    requiredChoices: { 'module[x]': ['moduleUri', 'moduleCanonical', 'moduleCodeableConcept'] },
  }
);
