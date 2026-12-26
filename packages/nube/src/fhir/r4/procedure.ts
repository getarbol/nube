// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** The people who performed the procedure. */
export interface ProcedurePerformer extends BackboneElement {
  /** Type of performance. */
  function?: CodeableConcept;
  /** The reference to the practitioner. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device. */
  actor: Reference;
  /** Organization the device or practitioner was acting for. Refers to: Organization. */
  onBehalfOf?: Reference;
}
/** The people who performed the procedure. */
export const ProcedurePerformer: FhirSchema<ProcedurePerformer> = backbone(
  'ProcedurePerformer',
  'The people who performed the procedure.',
  () => ({
    function: one(CodeableConcept, 'Type of performance.'),
    actor: one(
      Reference,
      'The reference to the practitioner. Refers to: Practitioner, PractitionerRole, Organization, Patient, RelatedPerson, Device.'
    ),
    onBehalfOf: one(
      Reference,
      'Organization the device or practitioner was acting for. Refers to: Organization.'
    ),
  }),
  { required: ['actor'] }
);

/** Manipulated, implanted, or removed device. */
export interface ProcedureFocalDevice extends BackboneElement {
  /** Kind of change to device. */
  action?: CodeableConcept;
  /** Device that was changed. Refers to: Device. */
  manipulated: Reference;
}
/** Manipulated, implanted, or removed device. */
export const ProcedureFocalDevice: FhirSchema<ProcedureFocalDevice> = backbone(
  'ProcedureFocalDevice',
  'Manipulated, implanted, or removed device.',
  () => ({
    action: one(CodeableConcept, 'Kind of change to device.'),
    manipulated: one(Reference, 'Device that was changed. Refers to: Device.'),
  }),
  { required: ['manipulated'] }
);

/** An action that is or was performed on or for a patient. */
export interface Procedure extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Procedure';
  /** External Identifiers for this procedure. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: PlanDefinition, ActivityDefinition, Measure, OperationDefinition, Questionnaire. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** A request for this procedure. Refers to: CarePlan, ServiceRequest. */
  basedOn?: Reference[];
  /** Part of referenced event. Refers to: Procedure, Observation, MedicationAdministration. */
  partOf?: Reference[];
  /** A code specifying the state of the procedure. */
  status:
    | 'preparation'
    | 'in-progress'
    | 'not-done'
    | 'on-hold'
    | 'stopped'
    | 'completed'
    | 'entered-in-error'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** Classification of the procedure. */
  category?: CodeableConcept;
  /** Identification of the procedure. */
  code?: CodeableConcept;
  /** Who the procedure was performed on. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** When the procedure was performed. */
  performedDateTime?: string;
  /** The id and the extensions of performedDateTime. */
  _performedDateTime?: Element;
  /** When the procedure was performed. */
  performedPeriod?: Period;
  /** When the procedure was performed. */
  performedString?: string;
  /** The id and the extensions of performedString. */
  _performedString?: Element;
  /** When the procedure was performed. */
  performedAge?: Quantity;
  /** When the procedure was performed. */
  performedRange?: Range;
  /** Who recorded the procedure. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole. */
  recorder?: Reference;
  /** Person who asserts this procedure. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole. */
  asserter?: Reference;
  /** The people who performed the procedure. */
  performer?: ProcedurePerformer[];
  /** Where the procedure happened. Refers to: Location. */
  location?: Reference;
  /** Coded reason procedure performed. */
  reasonCode?: CodeableConcept[];
  /** The justification that the procedure was performed. Refers to: Condition, Observation, Procedure, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Target body sites. */
  bodySite?: CodeableConcept[];
  /** The result of procedure. */
  outcome?: CodeableConcept;
  /** Any report resulting from the procedure. Refers to: DiagnosticReport, DocumentReference, Composition. */
  report?: Reference[];
  /** Complication following the procedure. */
  complication?: CodeableConcept[];
  /** A condition that is a result of the procedure. Refers to: Condition. */
  complicationDetail?: Reference[];
  /** Instructions for follow up. */
  followUp?: CodeableConcept[];
  /** Additional information about the procedure. */
  note?: Annotation[];
  /** Manipulated, implanted, or removed device. */
  focalDevice?: ProcedureFocalDevice[];
  /** Items used during procedure. Refers to: Device, Medication, Substance. */
  usedReference?: Reference[];
  /** Coded items used during the procedure. */
  usedCode?: CodeableConcept[];
}
/** An action that is or was performed on or for a patient. */
export const Procedure: FhirSchema<Procedure> = domainResource(
  'Procedure',
  'An action that is or was performed on or for a patient.',
  () => ({
    identifier: many(Identifier, 'External Identifiers for this procedure.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: PlanDefinition, ActivityDefinition, Measure, OperationDefinition, Questionnaire.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(Reference, 'A request for this procedure. Refers to: CarePlan, ServiceRequest.'),
    partOf: many(
      Reference,
      'Part of referenced event. Refers to: Procedure, Observation, MedicationAdministration.'
    ),
    status: one(
      oneOf(
        'preparation',
        'in-progress',
        'not-done',
        'on-hold',
        'stopped',
        'completed',
        'entered-in-error',
        'unknown'
      ),
      'A code specifying the state of the procedure.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    category: one(CodeableConcept, 'Classification of the procedure.'),
    code: one(CodeableConcept, 'Identification of the procedure.'),
    subject: one(Reference, 'Who the procedure was performed on. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    performedDateTime: one(dateTime, 'When the procedure was performed.'),
    performedPeriod: one(Period, 'When the procedure was performed.'),
    performedString: one(string, 'When the procedure was performed.'),
    performedAge: one(Quantity, 'When the procedure was performed.'),
    performedRange: one(Range, 'When the procedure was performed.'),
    recorder: one(
      Reference,
      'Who recorded the procedure. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole.'
    ),
    asserter: one(
      Reference,
      'Person who asserts this procedure. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole.'
    ),
    performer: many(ProcedurePerformer, 'The people who performed the procedure.'),
    location: one(Reference, 'Where the procedure happened. Refers to: Location.'),
    reasonCode: many(CodeableConcept, 'Coded reason procedure performed.'),
    reasonReference: many(
      Reference,
      'The justification that the procedure was performed. Refers to: Condition, Observation, Procedure, DiagnosticReport, DocumentReference.'
    ),
    bodySite: many(CodeableConcept, 'Target body sites.'),
    outcome: one(CodeableConcept, 'The result of procedure.'),
    report: many(
      Reference,
      'Any report resulting from the procedure. Refers to: DiagnosticReport, DocumentReference, Composition.'
    ),
    complication: many(CodeableConcept, 'Complication following the procedure.'),
    complicationDetail: many(
      Reference,
      'A condition that is a result of the procedure. Refers to: Condition.'
    ),
    followUp: many(CodeableConcept, 'Instructions for follow up.'),
    note: many(Annotation, 'Additional information about the procedure.'),
    focalDevice: many(ProcedureFocalDevice, 'Manipulated, implanted, or removed device.'),
    usedReference: many(Reference, 'Items used during procedure. Refers to: Device, Medication, Substance.'),
    usedCode: many(CodeableConcept, 'Coded items used during the procedure.'),
  }),
  {
    required: ['status', 'subject'],
    choices: {
      'performed[x]': [
        'performedDateTime',
        'performedPeriod',
        'performedString',
        'performedAge',
        'performedRange',
      ],
    },
  }
);
