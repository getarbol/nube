// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { bound, dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Information on the possible cause of the event. */
export interface AdverseEventSuspectEntityCausality extends BackboneElement {
  /** Assessment of if the entity caused the event. */
  assessment?: CodeableConcept;
  /** AdverseEvent.suspectEntity.causalityProductRelatedness. */
  productRelatedness?: string;
  /** The id and the extensions of productRelatedness. */
  _productRelatedness?: Element;
  /** AdverseEvent.suspectEntity.causalityAuthor. Refers to: Practitioner, PractitionerRole. */
  author?: Reference;
  /** ProbabilityScale | Bayesian | Checklist. */
  method?: CodeableConcept;
}
/** Information on the possible cause of the event. */
export const AdverseEventSuspectEntityCausality: FhirSchema<AdverseEventSuspectEntityCausality> = backbone(
  'AdverseEventSuspectEntityCausality',
  'Information on the possible cause of the event.',
  () => ({
    assessment: one(CodeableConcept, 'Assessment of if the entity caused the event.'),
    productRelatedness: one(string, 'AdverseEvent.suspectEntity.causalityProductRelatedness.'),
    author: one(
      Reference,
      'AdverseEvent.suspectEntity.causalityAuthor. Refers to: Practitioner, PractitionerRole.'
    ),
    method: one(CodeableConcept, 'ProbabilityScale | Bayesian | Checklist.'),
  })
);

/** The suspected agent causing the adverse event. */
export interface AdverseEventSuspectEntity extends BackboneElement {
  /** Refers to the specific entity that caused the adverse event. Refers to: Immunization, Procedure, Substance, Medication, MedicationAdministration, MedicationStatement, Device. */
  instance: Reference;
  /** Information on the possible cause of the event. */
  causality?: AdverseEventSuspectEntityCausality[];
}
/** The suspected agent causing the adverse event. */
export const AdverseEventSuspectEntity: FhirSchema<AdverseEventSuspectEntity> = backbone(
  'AdverseEventSuspectEntity',
  'The suspected agent causing the adverse event.',
  () => ({
    instance: one(
      Reference,
      'Refers to the specific entity that caused the adverse event. Refers to: Immunization, Procedure, Substance, Medication, MedicationAdministration, MedicationStatement, Device.'
    ),
    causality: many(AdverseEventSuspectEntityCausality, 'Information on the possible cause of the event.'),
  }),
  { required: ['instance'] }
);

/** Actual or potential/avoided event causing unintended physical injury resulting from or contributed to by medical care, a research study or other healthcare setting factors that requires additional monitoring, treatment, or hospitalization, or that results in death. */
export interface AdverseEvent extends DomainResource {
  /** Which resource it is. */
  resourceType: 'AdverseEvent';
  /** Business identifier for the event. */
  identifier?: Identifier;
  /** Whether the event actually happened, or just had the potential to. Note that this is independent of whether anyone was affected or harmed or how severely. */
  actuality: 'actual' | 'potential';
  /** The id and the extensions of actuality. */
  _actuality?: Element;
  /** The overall type of event, intended for search and filtering purposes. */
  category?: CodeableConcept[];
  /** Type of the event itself in relation to the subject. */
  event?: CodeableConcept;
  /** Subject impacted by event. Refers to: Patient, Group, Practitioner, RelatedPerson. */
  subject: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** When the event occurred. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** When the event was detected. */
  detected?: string;
  /** The id and the extensions of detected. */
  _detected?: Element;
  /** When the event was recorded. */
  recordedDate?: string;
  /** The id and the extensions of recordedDate. */
  _recordedDate?: Element;
  /** Effect on the subject due to this event. Refers to: Condition. */
  resultingCondition?: Reference[];
  /** Location where adverse event occurred. Refers to: Location. */
  location?: Reference;
  /** Seriousness of the event. */
  seriousness?: CodeableConcept;
  /** Describes the severity of the adverse event, in relation to the subject. */
  severity?: CodeableConcept;
  /** Describes the type of outcome from the adverse event. */
  outcome?: CodeableConcept;
  /** Who recorded the adverse event. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson. */
  recorder?: Reference;
  /** Who was involved in the adverse event or the potential adverse event. Refers to: Practitioner, PractitionerRole, Device. */
  contributor?: Reference[];
  /** The suspected agent causing the adverse event. */
  suspectEntity?: AdverseEventSuspectEntity[];
  /** AdverseEvent.subjectMedicalHistory. Refers to: Condition, Observation, AllergyIntolerance, FamilyMemberHistory, Immunization, Procedure, Media, DocumentReference. */
  subjectMedicalHistory?: Reference[];
  /** AdverseEvent.referenceDocument. Refers to: DocumentReference. */
  referenceDocument?: Reference[];
  /** AdverseEvent.study. Refers to: ResearchStudy. */
  study?: Reference[];
}
/** Actual or potential/avoided event causing unintended physical injury resulting from or contributed to by medical care, a research study or other healthcare setting factors that requires additional monitoring, treatment, or hospitalization, or that results in death. */
export const AdverseEvent: FhirSchema<AdverseEvent> = domainResource(
  'AdverseEvent',
  'Actual or potential/avoided event causing unintended physical injury resulting from or contributed to by medical care, a research study or other healthcare setting factors that requires additional monitoring, treatment, or hospitalization, or that results in death.',
  () => ({
    identifier: one(Identifier, 'Business identifier for the event.'),
    actuality: one(
      oneOf('actual', 'potential'),
      'Whether the event actually happened, or just had the potential to. Note that this is independent of whether anyone was affected or harmed or how severely.'
    ),
    category: many(CodeableConcept, 'The overall type of event, intended for search and filtering purposes.'),
    event: one(CodeableConcept, 'Type of the event itself in relation to the subject.'),
    subject: one(
      Reference,
      'Subject impacted by event. Refers to: Patient, Group, Practitioner, RelatedPerson.'
    ),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    date: one(dateTime, 'When the event occurred.'),
    detected: one(dateTime, 'When the event was detected.'),
    recordedDate: one(dateTime, 'When the event was recorded.'),
    resultingCondition: many(Reference, 'Effect on the subject due to this event. Refers to: Condition.'),
    location: one(Reference, 'Location where adverse event occurred. Refers to: Location.'),
    seriousness: one(CodeableConcept, 'Seriousness of the event.'),
    severity: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/adverse-event-severity': ['mild', 'moderate', 'severe'],
      }),
      'Describes the severity of the adverse event, in relation to the subject.'
    ),
    outcome: one(
      bound(CodeableConcept, {
        'http://terminology.hl7.org/CodeSystem/adverse-event-outcome': [
          'resolved',
          'recovering',
          'ongoing',
          'resolvedWithSequelae',
          'fatal',
          'unknown',
        ],
      }),
      'Describes the type of outcome from the adverse event.'
    ),
    recorder: one(
      Reference,
      'Who recorded the adverse event. Refers to: Patient, Practitioner, PractitionerRole, RelatedPerson.'
    ),
    contributor: many(
      Reference,
      'Who was involved in the adverse event or the potential adverse event. Refers to: Practitioner, PractitionerRole, Device.'
    ),
    suspectEntity: many(AdverseEventSuspectEntity, 'The suspected agent causing the adverse event.'),
    subjectMedicalHistory: many(
      Reference,
      'AdverseEvent.subjectMedicalHistory. Refers to: Condition, Observation, AllergyIntolerance, FamilyMemberHistory, Immunization, Procedure, Media, DocumentReference.'
    ),
    referenceDocument: many(Reference, 'AdverseEvent.referenceDocument. Refers to: DocumentReference.'),
    study: many(Reference, 'AdverseEvent.study. Refers to: ResearchStudy.'),
  }),
  { required: ['actuality', 'subject'] }
);
