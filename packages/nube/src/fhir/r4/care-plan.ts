// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Period, Quantity, Reference, Timing } from './datatypes';
import type { BackboneElement } from './extension';

/** In-line definition of activity. */
export interface CarePlanActivityDetail extends BackboneElement {
  /** A description of the kind of resource the in-line definition of a care plan activity is representing. */
  kind?:
    | 'Appointment'
    | 'CommunicationRequest'
    | 'DeviceRequest'
    | 'MedicationRequest'
    | 'NutritionOrder'
    | 'Task'
    | 'ServiceRequest'
    | 'VisionPrescription';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Instantiates FHIR protocol or definition. Refers to: PlanDefinition, ActivityDefinition, Questionnaire, Measure, OperationDefinition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** Detail type of activity. */
  code?: CodeableConcept;
  /** Why activity should be done or why activity was prohibited. */
  reasonCode?: CodeableConcept[];
  /** Why activity is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference. */
  reasonReference?: Reference[];
  /** Goals this activity relates to. Refers to: Goal. */
  goal?: Reference[];
  /** Identifies what progress is being made for the specific activity. */
  status:
    | 'not-started'
    | 'scheduled'
    | 'in-progress'
    | 'on-hold'
    | 'completed'
    | 'cancelled'
    | 'stopped'
    | 'unknown'
    | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Reason for current status. */
  statusReason?: CodeableConcept;
  /** If true, activity is prohibiting action. */
  doNotPerform?: boolean;
  /** The id and the extensions of doNotPerform. */
  _doNotPerform?: Element;
  /** When activity is to occur. */
  scheduledTiming?: Timing;
  /** When activity is to occur. */
  scheduledPeriod?: Period;
  /** When activity is to occur. */
  scheduledString?: string;
  /** The id and the extensions of scheduledString. */
  _scheduledString?: Element;
  /** Where it should happen. Refers to: Location. */
  location?: Reference;
  /** Who will be responsible? Refers to: Practitioner, PractitionerRole, Organization, RelatedPerson, Patient, CareTeam, HealthcareService, Device. */
  performer?: Reference[];
  /** What is to be administered/supplied. Refers to: Medication, Substance. */
  productCodeableConcept?: CodeableConcept;
  /** What is to be administered/supplied. Refers to: Medication, Substance. */
  productReference?: Reference;
  /** How to consume/day? */
  dailyAmount?: Quantity;
  /** How much to administer/supply/consume. */
  quantity?: Quantity;
  /** Extra info describing activity to perform. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
}
/** In-line definition of activity. */
export const CarePlanActivityDetail: FhirSchema<CarePlanActivityDetail> = backbone(
  'CarePlanActivityDetail',
  'In-line definition of activity.',
  () => ({
    kind: one(
      oneOf(
        'Appointment',
        'CommunicationRequest',
        'DeviceRequest',
        'MedicationRequest',
        'NutritionOrder',
        'Task',
        'ServiceRequest',
        'VisionPrescription'
      ),
      'A description of the kind of resource the in-line definition of a care plan activity is representing.'
    ),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: PlanDefinition, ActivityDefinition, Questionnaire, Measure, OperationDefinition.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    code: one(CodeableConcept, 'Detail type of activity.'),
    reasonCode: many(CodeableConcept, 'Why activity should be done or why activity was prohibited.'),
    reasonReference: many(
      Reference,
      'Why activity is needed. Refers to: Condition, Observation, DiagnosticReport, DocumentReference.'
    ),
    goal: many(Reference, 'Goals this activity relates to. Refers to: Goal.'),
    status: one(
      oneOf(
        'not-started',
        'scheduled',
        'in-progress',
        'on-hold',
        'completed',
        'cancelled',
        'stopped',
        'unknown',
        'entered-in-error'
      ),
      'Identifies what progress is being made for the specific activity.'
    ),
    statusReason: one(CodeableConcept, 'Reason for current status.'),
    doNotPerform: one(boolean, 'If true, activity is prohibiting action.'),
    scheduledTiming: one(Timing, 'When activity is to occur.'),
    scheduledPeriod: one(Period, 'When activity is to occur.'),
    scheduledString: one(string, 'When activity is to occur.'),
    location: one(Reference, 'Where it should happen. Refers to: Location.'),
    performer: many(
      Reference,
      'Who will be responsible? Refers to: Practitioner, PractitionerRole, Organization, RelatedPerson, Patient, CareTeam, HealthcareService, Device.'
    ),
    productCodeableConcept: one(
      CodeableConcept,
      'What is to be administered/supplied. Refers to: Medication, Substance.'
    ),
    productReference: one(
      Reference,
      'What is to be administered/supplied. Refers to: Medication, Substance.'
    ),
    dailyAmount: one(Quantity, 'How to consume/day?'),
    quantity: one(Quantity, 'How much to administer/supply/consume.'),
    description: one(string, 'Extra info describing activity to perform.'),
  }),
  {
    required: ['status'],
    choices: {
      'scheduled[x]': ['scheduledTiming', 'scheduledPeriod', 'scheduledString'],
      'product[x]': ['productCodeableConcept', 'productReference'],
    },
  }
);

/** Action to occur as part of plan. */
export interface CarePlanActivity extends BackboneElement {
  /** Results of the activity. */
  outcomeCodeableConcept?: CodeableConcept[];
  /** Appointment, Encounter, Procedure, etc. */
  outcomeReference?: Reference[];
  /** Comments about the activity status/progress. */
  progress?: Annotation[];
  /** Activity details defined in specific resource. Refers to: Appointment, CommunicationRequest, DeviceRequest, MedicationRequest, NutritionOrder, Task, ServiceRequest, VisionPrescription, RequestGroup. */
  reference?: Reference;
  /** In-line definition of activity. */
  detail?: CarePlanActivityDetail;
}
/** Action to occur as part of plan. */
export const CarePlanActivity: FhirSchema<CarePlanActivity> = backbone(
  'CarePlanActivity',
  'Action to occur as part of plan.',
  () => ({
    outcomeCodeableConcept: many(CodeableConcept, 'Results of the activity.'),
    outcomeReference: many(Reference, 'Appointment, Encounter, Procedure, etc.'),
    progress: many(Annotation, 'Comments about the activity status/progress.'),
    reference: one(
      Reference,
      'Activity details defined in specific resource. Refers to: Appointment, CommunicationRequest, DeviceRequest, MedicationRequest, NutritionOrder, Task, ServiceRequest, VisionPrescription, RequestGroup.'
    ),
    detail: one(CarePlanActivityDetail, 'In-line definition of activity.'),
  })
);

/** Describes the intention of how one or more practitioners intend to deliver care for a particular patient, group or community for a period of time, possibly limited to care for a specific condition or set of conditions. */
export interface CarePlan extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CarePlan';
  /** External Ids for this plan. */
  identifier?: Identifier[];
  /** Instantiates FHIR protocol or definition. Refers to: PlanDefinition, Questionnaire, Measure, ActivityDefinition, OperationDefinition. */
  instantiatesCanonical?: string[];
  /** The id and the extensions of instantiatesCanonical. */
  _instantiatesCanonical?: (Element | null)[];
  /** Instantiates external protocol or definition. */
  instantiatesUri?: string[];
  /** The id and the extensions of instantiatesUri. */
  _instantiatesUri?: (Element | null)[];
  /** Fulfills CarePlan. Refers to: CarePlan. */
  basedOn?: Reference[];
  /** CarePlan replaced by this CarePlan. Refers to: CarePlan. */
  replaces?: Reference[];
  /** Part of referenced CarePlan. Refers to: CarePlan. */
  partOf?: Reference[];
  /** Indicates whether the plan is currently being acted upon, represents future intentions or is now a historical record. */
  status: 'draft' | 'active' | 'on-hold' | 'revoked' | 'completed' | 'entered-in-error' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Indicates the level of authority/intentionality associated with the care plan and where the care plan fits into the workflow chain. */
  intent: 'proposal' | 'plan' | 'order' | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** Type of plan. */
  category?: CodeableConcept[];
  /** Human-friendly name for the care plan. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Summary of nature of plan. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Who the care plan is for. Refers to: Patient, Group. */
  subject: Reference;
  /** Encounter created as part of. Refers to: Encounter. */
  encounter?: Reference;
  /** Time period plan covers. */
  period?: Period;
  /** Date record was first recorded. */
  created?: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Who is the designated responsible party. Refers to: Patient, Practitioner, PractitionerRole, Device, RelatedPerson, Organization, CareTeam. */
  author?: Reference;
  /** Who provided the content of the care plan. Refers to: Patient, Practitioner, PractitionerRole, Device, RelatedPerson, Organization, CareTeam. */
  contributor?: Reference[];
  /** Who's involved in plan? Refers to: CareTeam. */
  careTeam?: Reference[];
  /** Health issues this plan addresses. Refers to: Condition. */
  addresses?: Reference[];
  /** Information considered as part of plan. */
  supportingInfo?: Reference[];
  /** Desired outcome of plan. Refers to: Goal. */
  goal?: Reference[];
  /** Action to occur as part of plan. */
  activity?: CarePlanActivity[];
  /** Comments about the plan. */
  note?: Annotation[];
}
/** Describes the intention of how one or more practitioners intend to deliver care for a particular patient, group or community for a period of time, possibly limited to care for a specific condition or set of conditions. */
export const CarePlan: FhirSchema<CarePlan> = domainResource(
  'CarePlan',
  'Describes the intention of how one or more practitioners intend to deliver care for a particular patient, group or community for a period of time, possibly limited to care for a specific condition or set of conditions.',
  () => ({
    identifier: many(Identifier, 'External Ids for this plan.'),
    instantiatesCanonical: many(
      canonical,
      'Instantiates FHIR protocol or definition. Refers to: PlanDefinition, Questionnaire, Measure, ActivityDefinition, OperationDefinition.'
    ),
    instantiatesUri: many(uri, 'Instantiates external protocol or definition.'),
    basedOn: many(Reference, 'Fulfills CarePlan. Refers to: CarePlan.'),
    replaces: many(Reference, 'CarePlan replaced by this CarePlan. Refers to: CarePlan.'),
    partOf: many(Reference, 'Part of referenced CarePlan. Refers to: CarePlan.'),
    status: one(
      oneOf('draft', 'active', 'on-hold', 'revoked', 'completed', 'entered-in-error', 'unknown'),
      'Indicates whether the plan is currently being acted upon, represents future intentions or is now a historical record.'
    ),
    intent: one(
      oneOf('proposal', 'plan', 'order', 'option'),
      'Indicates the level of authority/intentionality associated with the care plan and where the care plan fits into the workflow chain.'
    ),
    category: many(CodeableConcept, 'Type of plan.'),
    title: one(string, 'Human-friendly name for the care plan.'),
    description: one(string, 'Summary of nature of plan.'),
    subject: one(Reference, 'Who the care plan is for. Refers to: Patient, Group.'),
    encounter: one(Reference, 'Encounter created as part of. Refers to: Encounter.'),
    period: one(Period, 'Time period plan covers.'),
    created: one(dateTime, 'Date record was first recorded.'),
    author: one(
      Reference,
      'Who is the designated responsible party. Refers to: Patient, Practitioner, PractitionerRole, Device, RelatedPerson, Organization, CareTeam.'
    ),
    contributor: many(
      Reference,
      'Who provided the content of the care plan. Refers to: Patient, Practitioner, PractitionerRole, Device, RelatedPerson, Organization, CareTeam.'
    ),
    careTeam: many(Reference, "Who's involved in plan? Refers to: CareTeam."),
    addresses: many(Reference, 'Health issues this plan addresses. Refers to: Condition.'),
    supportingInfo: many(Reference, 'Information considered as part of plan.'),
    goal: many(Reference, 'Desired outcome of plan. Refers to: Goal.'),
    activity: many(CarePlanActivity, 'Action to occur as part of plan.'),
    note: many(Annotation, 'Comments about the plan.'),
  }),
  { required: ['status', 'intent', 'subject'] }
);
