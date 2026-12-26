// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Adverse Reaction Events linked to exposure to substance. */
export interface AllergyIntoleranceReaction extends BackboneElement {
  /** Specific substance or pharmaceutical product considered to be responsible for event. */
  substance?: CodeableConcept;
  /** Clinical symptoms/signs associated with the Event. */
  manifestation: CodeableConcept[];
  /** Description of the event as a whole. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Date(/time) when manifestations showed. */
  onset?: string;
  /** The id and the extensions of onset. */
  _onset?: Element;
  /** Clinical assessment of the severity of the reaction event as a whole, potentially considering multiple different manifestations. */
  severity?: 'mild' | 'moderate' | 'severe';
  /** The id and the extensions of severity. */
  _severity?: Element;
  /** How the subject was exposed to the substance. */
  exposureRoute?: CodeableConcept;
  /** Text about event not captured in other fields. */
  note?: Annotation[];
}
/** Adverse Reaction Events linked to exposure to substance. */
export const AllergyIntoleranceReaction: FhirSchema<AllergyIntoleranceReaction> = backbone(
  'AllergyIntoleranceReaction',
  'Adverse Reaction Events linked to exposure to substance.',
  () => ({
    substance: one(
      CodeableConcept,
      'Specific substance or pharmaceutical product considered to be responsible for event.'
    ),
    manifestation: many(CodeableConcept, 'Clinical symptoms/signs associated with the Event.'),
    description: one(string, 'Description of the event as a whole.'),
    onset: one(dateTime, 'Date(/time) when manifestations showed.'),
    severity: one(
      oneOf('mild', 'moderate', 'severe'),
      'Clinical assessment of the severity of the reaction event as a whole, potentially considering multiple different manifestations.'
    ),
    exposureRoute: one(CodeableConcept, 'How the subject was exposed to the substance.'),
    note: many(Annotation, 'Text about event not captured in other fields.'),
  }),
  { required: ['manifestation'] }
);

/** Risk of harmful or undesirable, physiological response which is unique to an individual and associated with exposure to a substance. */
export interface AllergyIntolerance extends DomainResource {
  /** Which resource it is. */
  resourceType: 'AllergyIntolerance';
  /** External ids for this item. */
  identifier?: Identifier[];
  /** The clinical status of the allergy or intolerance. */
  clinicalStatus?: CodeableConcept;
  /** Assertion about certainty associated with the propensity, or potential risk, of a reaction to the identified substance (including pharmaceutical product). */
  verificationStatus?: CodeableConcept;
  /** Identification of the underlying physiological mechanism for the reaction risk. */
  type?: 'allergy' | 'intolerance';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Category of the identified substance. */
  category?: ('food' | 'medication' | 'environment' | 'biologic')[];
  /** The id and the extensions of category. */
  _category?: (Element | null)[];
  /** Estimate of the potential clinical harm, or seriousness, of the reaction to the identified substance. */
  criticality?: 'low' | 'high' | 'unable-to-assess';
  /** The id and the extensions of criticality. */
  _criticality?: Element;
  /** Code that identifies the allergy or intolerance. */
  code?: CodeableConcept;
  /** Who the sensitivity is for. Refers to: Patient. */
  patient: Reference;
  /** Encounter when the allergy or intolerance was asserted. Refers to: Encounter. */
  encounter?: Reference;
  /** When allergy or intolerance was identified. */
  onsetDateTime?: string;
  /** The id and the extensions of onsetDateTime. */
  _onsetDateTime?: Element;
  /** When allergy or intolerance was identified. */
  onsetAge?: Quantity;
  /** When allergy or intolerance was identified. */
  onsetPeriod?: Period;
  /** When allergy or intolerance was identified. */
  onsetRange?: Range;
  /** When allergy or intolerance was identified. */
  onsetString?: string;
  /** The id and the extensions of onsetString. */
  _onsetString?: Element;
  /** Date first version of the resource instance was recorded. */
  recordedDate?: string;
  /** The id and the extensions of recordedDate. */
  _recordedDate?: Element;
  /** Who recorded the sensitivity. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson. */
  recorder?: Reference;
  /** Source of the information about the allergy. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole. */
  asserter?: Reference;
  /** Date(/time) of last known occurrence of a reaction. */
  lastOccurrence?: string;
  /** The id and the extensions of lastOccurrence. */
  _lastOccurrence?: Element;
  /** Additional text not captured in other fields. */
  note?: Annotation[];
  /** Adverse Reaction Events linked to exposure to substance. */
  reaction?: AllergyIntoleranceReaction[];
}
/** Risk of harmful or undesirable, physiological response which is unique to an individual and associated with exposure to a substance. */
export const AllergyIntolerance: FhirSchema<AllergyIntolerance> = domainResource(
  'AllergyIntolerance',
  'Risk of harmful or undesirable, physiological response which is unique to an individual and associated with exposure to a substance.',
  () => ({
    identifier: many(Identifier, 'External ids for this item.'),
    clinicalStatus: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical': [
          'active',
          'inactive',
          'resolved',
        ],
      }),
      'The clinical status of the allergy or intolerance.'
    ),
    verificationStatus: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/allergyintolerance-verification': [
          'unconfirmed',
          'confirmed',
          'refuted',
          'entered-in-error',
        ],
      }),
      'Assertion about certainty associated with the propensity, or potential risk, of a reaction to the identified substance (including pharmaceutical product).'
    ),
    type: one(
      oneOf('allergy', 'intolerance'),
      'Identification of the underlying physiological mechanism for the reaction risk.'
    ),
    category: many(
      oneOf('food', 'medication', 'environment', 'biologic'),
      'Category of the identified substance.'
    ),
    criticality: one(
      oneOf('low', 'high', 'unable-to-assess'),
      'Estimate of the potential clinical harm, or seriousness, of the reaction to the identified substance.'
    ),
    code: one(CodeableConcept, 'Code that identifies the allergy or intolerance.'),
    patient: one(Reference, 'Who the sensitivity is for. Refers to: Patient.'),
    encounter: one(
      Reference,
      'Encounter when the allergy or intolerance was asserted. Refers to: Encounter.'
    ),
    onsetDateTime: one(dateTime, 'When allergy or intolerance was identified.'),
    onsetAge: one(Quantity, 'When allergy or intolerance was identified.'),
    onsetPeriod: one(Period, 'When allergy or intolerance was identified.'),
    onsetRange: one(Range, 'When allergy or intolerance was identified.'),
    onsetString: one(string, 'When allergy or intolerance was identified.'),
    recordedDate: one(dateTime, 'Date first version of the resource instance was recorded.'),
    recorder: one(
      Reference,
      'Who recorded the sensitivity. Refers to: Practitioner, PractitionerRole, Patient, RelatedPerson.'
    ),
    asserter: one(
      Reference,
      'Source of the information about the allergy. Refers to: Patient, RelatedPerson, Practitioner, PractitionerRole.'
    ),
    lastOccurrence: one(dateTime, 'Date(/time) of last known occurrence of a reaction.'),
    note: many(Annotation, 'Additional text not captured in other fields.'),
    reaction: many(AllergyIntoleranceReaction, 'Adverse Reaction Events linked to exposure to substance.'),
  }),
  {
    required: ['patient'],
    choices: {
      'onset[x]': ['onsetDateTime', 'onsetAge', 'onsetPeriod', 'onsetRange', 'onsetString'],
    },
  }
);
