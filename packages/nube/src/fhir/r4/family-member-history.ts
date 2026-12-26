// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Condition that the related person had. */
export interface FamilyMemberHistoryCondition extends BackboneElement {
  /** Condition suffered by relation. */
  code: CodeableConcept;
  /** Indicates what happened following the condition. */
  outcome?: CodeableConcept;
  /** Whether the condition contributed to the cause of death. */
  contributedToDeath?: boolean;
  /** The id and the extensions of contributedToDeath. */
  _contributedToDeath?: Element;
  /** When condition first manifested. */
  onsetAge?: Quantity;
  /** When condition first manifested. */
  onsetRange?: Range;
  /** When condition first manifested. */
  onsetPeriod?: Period;
  /** When condition first manifested. */
  onsetString?: string;
  /** The id and the extensions of onsetString. */
  _onsetString?: Element;
  /** Extra information about condition. */
  note?: Annotation[];
}
/** Condition that the related person had. */
export const FamilyMemberHistoryCondition: FhirSchema<FamilyMemberHistoryCondition> = backbone(
  'FamilyMemberHistoryCondition',
  'Condition that the related person had.',
  () => ({
    code: one(CodeableConcept, 'Condition suffered by relation.'),
    outcome: one(CodeableConcept, 'Indicates what happened following the condition.'),
    contributedToDeath: one(boolean, 'Whether the condition contributed to the cause of death.'),
    onsetAge: one(Quantity, 'When condition first manifested.'),
    onsetRange: one(Range, 'When condition first manifested.'),
    onsetPeriod: one(Period, 'When condition first manifested.'),
    onsetString: one(string, 'When condition first manifested.'),
    note: many(Annotation, 'Extra information about condition.'),
  }),
  {
    required: ['code'],
    choices: { 'onset[x]': ['onsetAge', 'onsetRange', 'onsetPeriod', 'onsetString'] },
  }
);

/** Significant health conditions for a person related to the patient relevant in the context of care for the patient. */
export interface FamilyMemberHistory extends DomainResource {
  /** Which resource it is. */
  resourceType: 'FamilyMemberHistory';
  /** External Id(s) for this record. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: PlanDefinition, Questionnaire, ActivityDefinition, Measure, OperationDefinition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** A code specifying the status of the record of the family history of a specific family member. */
  status: 'partial' | 'completed' | 'entered-in-error' | 'health-unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Describes why the family member's history is not available. */
  dataAbsentReason?: CodeableConcept;
  /** Patient history is about. Refers to: Patient. */
  patient: Reference;
  /** When history was recorded or last updated. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** The family member described. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Relationship to the subject. */
  relationship: CodeableConcept;
  /** The birth sex of the family member. */
  sex?: CodeableConcept;
  /** (approximate) date of birth. */
  bornPeriod?: Period;
  /** (approximate) date of birth. */
  bornDate?: string;
  /** The id and the extensions of bornDate. */
  _bornDate?: Element;
  /** (approximate) date of birth. */
  bornString?: string;
  /** The id and the extensions of bornString. */
  _bornString?: Element;
  /** (approximate) age. */
  ageAge?: Quantity;
  /** (approximate) age. */
  ageRange?: Range;
  /** (approximate) age. */
  ageString?: string;
  /** The id and the extensions of ageString. */
  _ageString?: Element;
  /** Age is estimated? */
  estimatedAge?: boolean;
  /** The id and the extensions of estimatedAge. */
  _estimatedAge?: Element;
  /** Dead? How old/when? */
  deceasedBoolean?: boolean;
  /** The id and the extensions of deceasedBoolean. */
  _deceasedBoolean?: Element;
  /** Dead? How old/when? */
  deceasedAge?: Quantity;
  /** Dead? How old/when? */
  deceasedRange?: Range;
  /** Dead? How old/when? */
  deceasedDate?: string;
  /** The id and the extensions of deceasedDate. */
  _deceasedDate?: Element;
  /** Dead? How old/when? */
  deceasedString?: string;
  /** The id and the extensions of deceasedString. */
  _deceasedString?: Element;
  /** Why was family member history performed? */
  reasonCode?: CodeableConcept[];
  /** Why was family member history performed? Refers to: Condition, Observation, AllergyIntolerance, QuestionnaireResponse, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** General note about related person. */
  note?: Annotation[];
  /** Condition that the related person had. */
  condition?: FamilyMemberHistoryCondition[];
}
/** Significant health conditions for a person related to the patient relevant in the context of care for the patient. */
export const FamilyMemberHistory: FhirSchema<FamilyMemberHistory> = domainResource(
  'FamilyMemberHistory',
  'Significant health conditions for a person related to the patient relevant in the context of care for the patient.',
  () => ({
    identifier: many(Identifier, 'External Id(s) for this record.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: PlanDefinition, Questionnaire, ActivityDefinition, Measure, OperationDefinition.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    status: one(
      oneOf('partial', 'completed', 'entered-in-error', 'health-unknown'),
      'A code specifying the status of the record of the family history of a specific family member.'
    ),
    dataAbsentReason: one(CodeableConcept, "Describes why the family member's history is not available."),
    patient: one(Reference, 'Patient history is about. Refers to: Patient.'),
    date: one(dateTime, 'When history was recorded or last updated.'),
    name: one(string, 'The family member described.'),
    relationship: one(CodeableConcept, 'Relationship to the subject.'),
    sex: one(CodeableConcept, 'The birth sex of the family member.'),
    bornPeriod: one(Period, '(approximate) date of birth.'),
    bornDate: one(date, '(approximate) date of birth.'),
    bornString: one(string, '(approximate) date of birth.'),
    ageAge: one(Quantity, '(approximate) age.'),
    ageRange: one(Range, '(approximate) age.'),
    ageString: one(string, '(approximate) age.'),
    estimatedAge: one(boolean, 'Age is estimated?'),
    deceasedBoolean: one(boolean, 'Dead? How old/when?'),
    deceasedAge: one(Quantity, 'Dead? How old/when?'),
    deceasedRange: one(Range, 'Dead? How old/when?'),
    deceasedDate: one(date, 'Dead? How old/when?'),
    deceasedString: one(string, 'Dead? How old/when?'),
    reasonCode: many(CodeableConcept, 'Why was family member history performed?'),
    reasonReference: many(
      Reference,
      'Why was family member history performed? Refers to: Condition, Observation, AllergyIntolerance, QuestionnaireResponse, DiagnosticReport, DocumentReference.'
    ),
    note: many(Annotation, 'General note about related person.'),
    condition: many(FamilyMemberHistoryCondition, 'Condition that the related person had.'),
  }),
  {
    required: ['status', 'patient', 'relationship'],
    choices: {
      'born[x]': ['bornPeriod', 'bornDate', 'bornString'],
      'age[x]': ['ageAge', 'ageRange', 'ageString'],
      'deceased[x]': ['deceasedBoolean', 'deceasedAge', 'deceasedRange', 'deceasedDate', 'deceasedString'],
    },
  }
);
