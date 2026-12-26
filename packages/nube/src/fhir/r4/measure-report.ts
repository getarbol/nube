// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { bound, canonical, dateTime, integer, many, one, oneOf } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** The populations in the group. */
export interface MeasureReportGroupPopulation extends BackboneElement {
  /** The type of the population. */
  code?: CodeableConcept;
  /** Size of the population. */
  count?: number;
  /** The id and the extensions of count. */
  _count?: Element;
  /** For subject-list reports, the subject results in this population. Refers to: List. */
  subjectResults?: Reference;
}
/** The populations in the group. */
export const MeasureReportGroupPopulation: FhirSchema<MeasureReportGroupPopulation> = backbone(
  'MeasureReportGroupPopulation',
  'The populations in the group.',
  () => ({
    code: one(CodeableConcept, 'The type of the population.'),
    count: one(integer, 'Size of the population.'),
    subjectResults: one(
      Reference,
      'For subject-list reports, the subject results in this population. Refers to: List.'
    ),
  })
);

/** Stratifier component values. */
export interface MeasureReportGroupStratifierStratumComponent extends BackboneElement {
  /** What stratifier component of the group. */
  code: CodeableConcept;
  /** The stratum component value, e.g. male. */
  value: CodeableConcept;
}
/** Stratifier component values. */
export const MeasureReportGroupStratifierStratumComponent: FhirSchema<MeasureReportGroupStratifierStratumComponent> =
  backbone(
    'MeasureReportGroupStratifierStratumComponent',
    'Stratifier component values.',
    () => ({
      code: one(CodeableConcept, 'What stratifier component of the group.'),
      value: one(CodeableConcept, 'The stratum component value, e.g. male.'),
    }),
    { required: ['code', 'value'] }
  );

/** Population results in this stratum. */
export interface MeasureReportGroupStratifierStratumPopulation extends BackboneElement {
  /** The type of the population. */
  code?: CodeableConcept;
  /** Size of the population. */
  count?: number;
  /** The id and the extensions of count. */
  _count?: Element;
  /** For subject-list reports, the subject results in this population. Refers to: List. */
  subjectResults?: Reference;
}
/** Population results in this stratum. */
export const MeasureReportGroupStratifierStratumPopulation: FhirSchema<MeasureReportGroupStratifierStratumPopulation> =
  backbone('MeasureReportGroupStratifierStratumPopulation', 'Population results in this stratum.', () => ({
    code: one(CodeableConcept, 'The type of the population.'),
    count: one(integer, 'Size of the population.'),
    subjectResults: one(
      Reference,
      'For subject-list reports, the subject results in this population. Refers to: List.'
    ),
  }));

/** Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components. */
export interface MeasureReportGroupStratifierStratum extends BackboneElement {
  /** The stratum value, e.g. male. */
  value?: CodeableConcept;
  /** Stratifier component values. */
  component?: MeasureReportGroupStratifierStratumComponent[];
  /** Population results in this stratum. */
  population?: MeasureReportGroupStratifierStratumPopulation[];
  /** What score this stratum achieved. */
  measureScore?: Quantity;
}
/** Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components. */
export const MeasureReportGroupStratifierStratum: FhirSchema<MeasureReportGroupStratifierStratum> = backbone(
  'MeasureReportGroupStratifierStratum',
  'Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components.',
  () => ({
    value: one(CodeableConcept, 'The stratum value, e.g. male.'),
    component: many(MeasureReportGroupStratifierStratumComponent, 'Stratifier component values.'),
    population: many(MeasureReportGroupStratifierStratumPopulation, 'Population results in this stratum.'),
    measureScore: one(Quantity, 'What score this stratum achieved.'),
  })
);

/** Stratification results. */
export interface MeasureReportGroupStratifier extends BackboneElement {
  /** What stratifier of the group. */
  code?: CodeableConcept[];
  /** Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components. */
  stratum?: MeasureReportGroupStratifierStratum[];
}
/** Stratification results. */
export const MeasureReportGroupStratifier: FhirSchema<MeasureReportGroupStratifier> = backbone(
  'MeasureReportGroupStratifier',
  'Stratification results.',
  () => ({
    code: many(CodeableConcept, 'What stratifier of the group.'),
    stratum: many(
      MeasureReportGroupStratifierStratum,
      'Stratum results, one for each unique value, or set of values, in the stratifier, or stratifier components.'
    ),
  })
);

/** Measure results for each group. */
export interface MeasureReportGroup extends BackboneElement {
  /** Meaning of the group. */
  code?: CodeableConcept;
  /** The populations in the group. */
  population?: MeasureReportGroupPopulation[];
  /** What score this group achieved. */
  measureScore?: Quantity;
  /** Stratification results. */
  stratifier?: MeasureReportGroupStratifier[];
}
/** Measure results for each group. */
export const MeasureReportGroup: FhirSchema<MeasureReportGroup> = backbone(
  'MeasureReportGroup',
  'Measure results for each group.',
  () => ({
    code: one(CodeableConcept, 'Meaning of the group.'),
    population: many(MeasureReportGroupPopulation, 'The populations in the group.'),
    measureScore: one(Quantity, 'What score this group achieved.'),
    stratifier: many(MeasureReportGroupStratifier, 'Stratification results.'),
  })
);

/** The MeasureReport resource contains the results of the calculation of a measure; and optionally a reference to the resources involved in that calculation. */
export interface MeasureReport extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MeasureReport';
  /** Additional identifier for the MeasureReport. */
  identifier?: Identifier[];
  /** The MeasureReport status. */
  status: 'complete' | 'pending' | 'error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** The type of measure report. */
  type: 'individual' | 'subject-list' | 'summary' | 'data-collection';
  /** The id and the extensions of type. */
  _type?: Element;
  /** What measure was calculated. Refers to: Measure. */
  measure: string;
  /** The id and the extensions of measure. */
  _measure?: Element;
  /** What individual(s) the report is for. Refers to: Patient, Practitioner, PractitionerRole, Location, Device, RelatedPerson, Group. */
  subject?: Reference;
  /** When the report was generated. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Who is reporting the data. Refers to: Practitioner, PractitionerRole, Location, Organization. */
  reporter?: Reference;
  /** What period the report covers. */
  period: Period;
  /** Whether improvement in the measure is noted by an increase or decrease in the measure score. */
  improvementNotation?: CodeableConcept;
  /** Measure results for each group. */
  group?: MeasureReportGroup[];
  /** What data was used to calculate the measure score. */
  evaluatedResource?: Reference[];
}
/** The MeasureReport resource contains the results of the calculation of a measure; and optionally a reference to the resources involved in that calculation. */
export const MeasureReport: FhirSchema<MeasureReport> = domainResource(
  'MeasureReport',
  'The MeasureReport resource contains the results of the calculation of a measure; and optionally a reference to the resources involved in that calculation.',
  () => ({
    identifier: many(Identifier, 'Additional identifier for the MeasureReport.'),
    status: one(oneOf('complete', 'pending', 'error'), 'The MeasureReport status.'),
    type: one(
      oneOf('individual', 'subject-list', 'summary', 'data-collection'),
      'The type of measure report.'
    ),
    measure: one(canonical, 'What measure was calculated. Refers to: Measure.'),
    subject: one(
      Reference,
      'What individual(s) the report is for. Refers to: Patient, Practitioner, PractitionerRole, Location, Device, RelatedPerson, Group.'
    ),
    date: one(dateTime, 'When the report was generated.'),
    reporter: one(
      Reference,
      'Who is reporting the data. Refers to: Practitioner, PractitionerRole, Location, Organization.'
    ),
    period: one(Period, 'What period the report covers.'),
    improvementNotation: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/measure-improvement-notation': ['increase', 'decrease'],
      }),
      'Whether improvement in the measure is noted by an increase or decrease in the measure score.'
    ),
    group: many(MeasureReportGroup, 'Measure results for each group.'),
    evaluatedResource: many(Reference, 'What data was used to calculate the measure score.'),
  }),
  { required: ['status', 'type', 'measure', 'period'] }
);
