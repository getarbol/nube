// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Outcome predicted. */
export interface RiskAssessmentPrediction extends BackboneElement {
  /** Possible outcome for the subject. */
  outcome?: CodeableConcept;
  /** Likelihood of specified outcome. */
  probabilityDecimal?: number;
  /** The id and the extensions of probabilityDecimal. */
  _probabilityDecimal?: Element;
  /** Likelihood of specified outcome. */
  probabilityRange?: Range;
  /** Likelihood of specified outcome as a qualitative value. */
  qualitativeRisk?: CodeableConcept;
  /** Relative likelihood. */
  relativeRisk?: number;
  /** The id and the extensions of relativeRisk. */
  _relativeRisk?: Element;
  /** Timeframe or age range. */
  whenPeriod?: Period;
  /** Timeframe or age range. */
  whenRange?: Range;
  /** Explanation of prediction. */
  rationale?: string;
  /** The id and the extensions of rationale. */
  _rationale?: Element;
}
/** Outcome predicted. */
export const RiskAssessmentPrediction: FhirSchema<RiskAssessmentPrediction> = backbone(
  'RiskAssessmentPrediction',
  'Outcome predicted.',
  () => ({
    outcome: one(CodeableConcept, 'Possible outcome for the subject.'),
    probabilityDecimal: one(decimal, 'Likelihood of specified outcome.'),
    probabilityRange: one(Range, 'Likelihood of specified outcome.'),
    qualitativeRisk: one(CodeableConcept, 'Likelihood of specified outcome as a qualitative value.'),
    relativeRisk: one(decimal, 'Relative likelihood.'),
    whenPeriod: one(Period, 'Timeframe or age range.'),
    whenRange: one(Range, 'Timeframe or age range.'),
    rationale: one(string, 'Explanation of prediction.'),
  }),
  {
    choices: {
      'probability[x]': ['probabilityDecimal', 'probabilityRange'],
      'when[x]': ['whenPeriod', 'whenRange'],
    },
  }
);

/** An assessment of the likely outcome(s) for a patient or other subject as well as the likelihood of each outcome. */
export interface RiskAssessment extends DomainResource {
  /** Which resource it is. */
  resourceType: 'RiskAssessment';
  /** Unique identifier for the assessment. */
  identifier?: Identifier[];
  /** Request fulfilled by this assessment. */
  basedOn?: Reference;
  /** Part of this occurrence. */
  parent?: Reference;
  /** The status of the RiskAssessment, using the same statuses as an Observation. */
  status:
    | 'registered'
    | 'preliminary'
    | 'final'
    | 'amended'
    | 'corrected'
    | 'cancelled'
    | 'entered-in-error'
    | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Evaluation mechanism. */
  method?: CodeableConcept;
  /** Type of assessment. */
  code?: CodeableConcept;
  /** Who/what does assessment apply to? Refers to: Patient, Group. */
  subject: Reference;
  /** Where was assessment performed? Refers to: Encounter. */
  encounter?: Reference;
  /** When was assessment made? */
  occurrenceDateTime?: string;
  /** The id and the extensions of occurrenceDateTime. */
  _occurrenceDateTime?: Element;
  /** When was assessment made? */
  occurrencePeriod?: Period;
  /** Condition assessed. Refers to: Condition. */
  condition?: Reference;
  /** Who did assessment? Refers to: Practitioner, PractitionerRole, Device. */
  performer?: Reference;
  /** Why the assessment was necessary? */
  reasonCode?: CodeableConcept[];
  /** Why the assessment was necessary? Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Information used in assessment. */
  basis?: Reference[];
  /** Outcome predicted. */
  prediction?: RiskAssessmentPrediction[];
  /** How to reduce risk. */
  mitigation?: string;
  /** The id and the extensions of mitigation. */
  _mitigation?: Element;
  /** Comments on the risk assessment. */
  note?: Annotation[];
}
/** An assessment of the likely outcome(s) for a patient or other subject as well as the likelihood of each outcome. */
export const RiskAssessment: FhirSchema<RiskAssessment> = domainResource(
  'RiskAssessment',
  'An assessment of the likely outcome(s) for a patient or other subject as well as the likelihood of each outcome.',
  () => ({
    identifier: many(Identifier, 'Unique identifier for the assessment.'),
    basedOn: one(Reference, 'Request fulfilled by this assessment.'),
    parent: one(Reference, 'Part of this occurrence.'),
    status: one(
      oneOf(
        'registered',
        'preliminary',
        'final',
        'amended',
        'corrected',
        'cancelled',
        'entered-in-error',
        'unknown'
      ),
      'The status of the RiskAssessment, using the same statuses as an Observation.'
    ),
    method: one(CodeableConcept, 'Evaluation mechanism.'),
    code: one(CodeableConcept, 'Type of assessment.'),
    subject: one(Reference, 'Who/what does assessment apply to? Refers to: Patient, Group.'),
    encounter: one(Reference, 'Where was assessment performed? Refers to: Encounter.'),
    occurrenceDateTime: one(dateTime, 'When was assessment made?'),
    occurrencePeriod: one(Period, 'When was assessment made?'),
    condition: one(Reference, 'Condition assessed. Refers to: Condition.'),
    performer: one(Reference, 'Who did assessment? Refers to: Practitioner, PractitionerRole, Device.'),
    reasonCode: many(CodeableConcept, 'Why the assessment was necessary?'),
    reasonReference: many(
      Reference,
      'Why the assessment was necessary? Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    basis: many(Reference, 'Information used in assessment.'),
    prediction: many(RiskAssessmentPrediction, 'Outcome predicted.'),
    mitigation: one(string, 'How to reduce risk.'),
    note: many(Annotation, 'Comments on the risk assessment.'),
  }),
  {
    required: ['status', 'subject'],
    choices: { 'occurrence[x]': ['occurrenceDateTime', 'occurrencePeriod'] },
  }
);
