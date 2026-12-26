// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, instant, integer, many, one, oneOf, string, time } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Annotation,
  CodeableConcept,
  Identifier,
  Period,
  Quantity,
  Range,
  Ratio,
  Reference,
  SampledData,
  Timing,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Provides guide for interpretation. */
export interface ObservationReferenceRange extends BackboneElement {
  /** Low Range, if relevant. */
  low?: Quantity;
  /** High Range, if relevant. */
  high?: Quantity;
  /** Reference range qualifier. */
  type?: CodeableConcept;
  /** Reference range population. */
  appliesTo?: CodeableConcept[];
  /** Applicable age range, if relevant. */
  age?: Range;
  /** Text based reference range in an observation. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
}
/** Provides guide for interpretation. */
export const ObservationReferenceRange: FhirSchema<ObservationReferenceRange> = backbone(
  'ObservationReferenceRange',
  'Provides guide for interpretation.',
  () => ({
    low: one(Quantity, 'Low Range, if relevant.'),
    high: one(Quantity, 'High Range, if relevant.'),
    type: one(CodeableConcept, 'Reference range qualifier.'),
    appliesTo: many(CodeableConcept, 'Reference range population.'),
    age: one(Range, 'Applicable age range, if relevant.'),
    text: one(string, 'Text based reference range in an observation.'),
  })
);

/** Component results. */
export interface ObservationComponent extends BackboneElement {
  /** Type of component observation (code / type). */
  code: CodeableConcept;
  /** Actual component result. */
  valueQuantity?: Quantity;
  /** Actual component result. */
  valueCodeableConcept?: CodeableConcept;
  /** Actual component result. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Actual component result. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Actual component result. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Actual component result. */
  valueRange?: Range;
  /** Actual component result. */
  valueRatio?: Ratio;
  /** Actual component result. */
  valueSampledData?: SampledData;
  /** Actual component result. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Actual component result. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Actual component result. */
  valuePeriod?: Period;
  /** Why the component result is missing. */
  dataAbsentReason?: CodeableConcept;
  /** High, low, normal, etc. */
  interpretation?: CodeableConcept[];
  /** Provides guide for interpretation of component result. */
  referenceRange?: ObservationReferenceRange[];
}
/** Component results. */
export const ObservationComponent: FhirSchema<ObservationComponent> = backbone(
  'ObservationComponent',
  'Component results.',
  () => ({
    code: one(CodeableConcept, 'Type of component observation (code / type).'),
    valueQuantity: one(Quantity, 'Actual component result.'),
    valueCodeableConcept: one(CodeableConcept, 'Actual component result.'),
    valueString: one(string, 'Actual component result.'),
    valueBoolean: one(boolean, 'Actual component result.'),
    valueInteger: one(integer, 'Actual component result.'),
    valueRange: one(Range, 'Actual component result.'),
    valueRatio: one(Ratio, 'Actual component result.'),
    valueSampledData: one(SampledData, 'Actual component result.'),
    valueTime: one(time, 'Actual component result.'),
    valueDateTime: one(dateTime, 'Actual component result.'),
    valuePeriod: one(Period, 'Actual component result.'),
    dataAbsentReason: one(CodeableConcept, 'Why the component result is missing.'),
    interpretation: many(CodeableConcept, 'High, low, normal, etc.'),
    referenceRange: many(ObservationReferenceRange, 'Provides guide for interpretation of component result.'),
  }),
  {
    required: ['code'],
    choices: {
      'value[x]': [
        'valueQuantity',
        'valueCodeableConcept',
        'valueString',
        'valueBoolean',
        'valueInteger',
        'valueRange',
        'valueRatio',
        'valueSampledData',
        'valueTime',
        'valueDateTime',
        'valuePeriod',
      ],
    },
  }
);

/** Measurements and simple assertions made about a patient, device or other subject. */
export interface Observation extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Observation';
  /** Business Identifier for observation. */
  identifier?: Identifier[];
  /** Fulfills plan, proposal or order. Refers to: CarePlan, DeviceRequest, ImmunizationRecommendation, MedicationRequest, NutritionOrder, ServiceRequest. */
  basedOn?: Reference[];
  /** Part of referenced event. Refers to: MedicationAdministration, MedicationDispense, MedicationStatement, Procedure, Immunization, ImagingStudy. */
  partOf?: Reference[];
  /** The status of the result value. */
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
  /** Classification of type of observation. */
  category?: CodeableConcept[];
  /** Type of observation (code / type). */
  code: CodeableConcept;
  /** Who and/or what the observation is about. Refers to: Patient, Group, Device, Location. */
  subject?: Reference;
  /** What the observation is about, when it is not about the subject of record. */
  focus?: Reference[];
  /** Healthcare event during which this observation is made. Refers to: Encounter. */
  encounter?: Reference;
  /** Clinically relevant time/time-period for observation. */
  effectiveDateTime?: string;
  /** The id and the extensions of effectiveDateTime. */
  _effectiveDateTime?: Element;
  /** Clinically relevant time/time-period for observation. */
  effectivePeriod?: Period;
  /** Clinically relevant time/time-period for observation. */
  effectiveTiming?: Timing;
  /** Clinically relevant time/time-period for observation. */
  effectiveInstant?: string;
  /** The id and the extensions of effectiveInstant. */
  _effectiveInstant?: Element;
  /** Date/Time this version was made available. */
  issued?: string;
  /** The id and the extensions of issued. */
  _issued?: Element;
  /** Who is responsible for the observation. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, RelatedPerson. */
  performer?: Reference[];
  /** Actual result. */
  valueQuantity?: Quantity;
  /** Actual result. */
  valueCodeableConcept?: CodeableConcept;
  /** Actual result. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Actual result. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Actual result. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Actual result. */
  valueRange?: Range;
  /** Actual result. */
  valueRatio?: Ratio;
  /** Actual result. */
  valueSampledData?: SampledData;
  /** Actual result. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Actual result. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Actual result. */
  valuePeriod?: Period;
  /** Why the result is missing. */
  dataAbsentReason?: CodeableConcept;
  /** High, low, normal, etc. */
  interpretation?: CodeableConcept[];
  /** Comments about the observation. */
  note?: Annotation[];
  /** Observed body part. */
  bodySite?: CodeableConcept;
  /** How it was done. */
  method?: CodeableConcept;
  /** Specimen used for this observation. Refers to: Specimen. */
  specimen?: Reference;
  /** (Measurement) Device. Refers to: Device, DeviceMetric. */
  device?: Reference;
  /** Provides guide for interpretation. */
  referenceRange?: ObservationReferenceRange[];
  /** Related resource that belongs to the Observation group. Refers to: Observation, QuestionnaireResponse, MolecularSequence. */
  hasMember?: Reference[];
  /** Related measurements the observation is made from. Refers to: DocumentReference, ImagingStudy, Media, QuestionnaireResponse, Observation, MolecularSequence. */
  derivedFrom?: Reference[];
  /** Component results. */
  component?: ObservationComponent[];
}
/** Measurements and simple assertions made about a patient, device or other subject. */
export const Observation: FhirSchema<Observation> = domainResource(
  'Observation',
  'Measurements and simple assertions made about a patient, device or other subject.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for observation.'),
    basedOn: many(
      Reference,
      'Fulfills plan, proposal or order. Refers to: CarePlan, DeviceRequest, ImmunizationRecommendation, MedicationRequest, NutritionOrder, ServiceRequest.'
    ),
    partOf: many(
      Reference,
      'Part of referenced event. Refers to: MedicationAdministration, MedicationDispense, MedicationStatement, Procedure, Immunization, ImagingStudy.'
    ),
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
      'The status of the result value.'
    ),
    category: many(CodeableConcept, 'Classification of type of observation.'),
    code: one(CodeableConcept, 'Type of observation (code / type).'),
    subject: one(
      Reference,
      'Who and/or what the observation is about. Refers to: Patient, Group, Device, Location.'
    ),
    focus: many(Reference, 'What the observation is about, when it is not about the subject of record.'),
    encounter: one(
      Reference,
      'Healthcare event during which this observation is made. Refers to: Encounter.'
    ),
    effectiveDateTime: one(dateTime, 'Clinically relevant time/time-period for observation.'),
    effectivePeriod: one(Period, 'Clinically relevant time/time-period for observation.'),
    effectiveTiming: one(Timing, 'Clinically relevant time/time-period for observation.'),
    effectiveInstant: one(instant, 'Clinically relevant time/time-period for observation.'),
    issued: one(instant, 'Date/Time this version was made available.'),
    performer: many(
      Reference,
      'Who is responsible for the observation. Refers to: Practitioner, PractitionerRole, Organization, CareTeam, Patient, RelatedPerson.'
    ),
    valueQuantity: one(Quantity, 'Actual result.'),
    valueCodeableConcept: one(CodeableConcept, 'Actual result.'),
    valueString: one(string, 'Actual result.'),
    valueBoolean: one(boolean, 'Actual result.'),
    valueInteger: one(integer, 'Actual result.'),
    valueRange: one(Range, 'Actual result.'),
    valueRatio: one(Ratio, 'Actual result.'),
    valueSampledData: one(SampledData, 'Actual result.'),
    valueTime: one(time, 'Actual result.'),
    valueDateTime: one(dateTime, 'Actual result.'),
    valuePeriod: one(Period, 'Actual result.'),
    dataAbsentReason: one(CodeableConcept, 'Why the result is missing.'),
    interpretation: many(CodeableConcept, 'High, low, normal, etc.'),
    note: many(Annotation, 'Comments about the observation.'),
    bodySite: one(CodeableConcept, 'Observed body part.'),
    method: one(CodeableConcept, 'How it was done.'),
    specimen: one(Reference, 'Specimen used for this observation. Refers to: Specimen.'),
    device: one(Reference, '(Measurement) Device. Refers to: Device, DeviceMetric.'),
    referenceRange: many(ObservationReferenceRange, 'Provides guide for interpretation.'),
    hasMember: many(
      Reference,
      'Related resource that belongs to the Observation group. Refers to: Observation, QuestionnaireResponse, MolecularSequence.'
    ),
    derivedFrom: many(
      Reference,
      'Related measurements the observation is made from. Refers to: DocumentReference, ImagingStudy, Media, QuestionnaireResponse, Observation, MolecularSequence.'
    ),
    component: many(ObservationComponent, 'Component results.'),
  }),
  {
    required: ['status', 'code'],
    choices: {
      'effective[x]': ['effectiveDateTime', 'effectivePeriod', 'effectiveTiming', 'effectiveInstant'],
      'value[x]': [
        'valueQuantity',
        'valueCodeableConcept',
        'valueString',
        'valueBoolean',
        'valueInteger',
        'valueRange',
        'valueRatio',
        'valueSampledData',
        'valueTime',
        'valueDateTime',
        'valuePeriod',
      ],
    },
  }
);
