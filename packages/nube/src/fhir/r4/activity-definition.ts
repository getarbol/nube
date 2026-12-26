// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  CodeableConcept,
  ContactDetail,
  Dosage,
  Expression,
  Identifier,
  Period,
  Quantity,
  Range,
  Reference,
  RelatedArtifact,
  Timing,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Who should participate in the action. */
export interface ActivityDefinitionParticipant extends BackboneElement {
  /** The type of participant in the action. */
  type: 'patient' | 'practitioner' | 'related-person' | 'device';
  /** The id and the extensions of type. */
  _type?: Element;
  /** E.g. Nurse, Surgeon, Parent, etc. */
  role?: CodeableConcept;
}
/** Who should participate in the action. */
export const ActivityDefinitionParticipant: FhirSchema<ActivityDefinitionParticipant> = backbone(
  'ActivityDefinitionParticipant',
  'Who should participate in the action.',
  () => ({
    type: one(
      oneOf('patient', 'practitioner', 'related-person', 'device'),
      'The type of participant in the action.'
    ),
    role: one(CodeableConcept, 'E.g. Nurse, Surgeon, Parent, etc.'),
  }),
  { required: ['type'] }
);

/** Dynamic aspects of the definition. */
export interface ActivityDefinitionDynamicValue extends BackboneElement {
  /** The path to the element to be set dynamically. */
  path: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** An expression that provides the dynamic value for the customization. */
  expression: Expression;
}
/** Dynamic aspects of the definition. */
export const ActivityDefinitionDynamicValue: FhirSchema<ActivityDefinitionDynamicValue> = backbone(
  'ActivityDefinitionDynamicValue',
  'Dynamic aspects of the definition.',
  () => ({
    path: one(string, 'The path to the element to be set dynamically.'),
    expression: one(Expression, 'An expression that provides the dynamic value for the customization.'),
  }),
  { required: ['path', 'expression'] }
);

/** This resource allows for the definition of some activity to be performed, independent of a particular patient, practitioner, or other performance context. */
export interface ActivityDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ActivityDefinition';
  /** Canonical identifier for this activity definition, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the activity definition. */
  identifier?: Identifier[];
  /** Business version of the activity definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this activity definition (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this activity definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Subordinate title of the activity definition. */
  subtitle?: string;
  /** The id and the extensions of subtitle. */
  _subtitle?: Element;
  /** The status of this activity definition. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Type of individual the activity definition is intended for. Refers to: Group. */
  subjectCodeableConcept?: CodeableConcept;
  /** Type of individual the activity definition is intended for. Refers to: Group. */
  subjectReference?: Reference;
  /** Date last changed. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Natural language description of the activity definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for activity definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this activity definition is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Describes the clinical usage of the activity definition. */
  usage?: string;
  /** The id and the extensions of usage. */
  _usage?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the activity definition was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the activity definition was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the activity definition is expected to be used. */
  effectivePeriod?: Period;
  /** E.g. Education, Treatment, Assessment, etc. */
  topic?: CodeableConcept[];
  /** Who authored the content. */
  author?: ContactDetail[];
  /** Who edited the content. */
  editor?: ContactDetail[];
  /** Who reviewed the content. */
  reviewer?: ContactDetail[];
  /** Who endorsed the content. */
  endorser?: ContactDetail[];
  /** Additional documentation, citations, etc. */
  relatedArtifact?: RelatedArtifact[];
  /** Logic used by the activity definition. Refers to: Library. */
  library?: string[];
  /** The id and the extensions of library. */
  _library?: (Element | null)[];
  /** Kind of resource. */
  kind?:
    | 'Appointment'
    | 'AppointmentResponse'
    | 'CarePlan'
    | 'Claim'
    | 'CommunicationRequest'
    | 'Contract'
    | 'DeviceRequest'
    | 'EnrollmentRequest'
    | 'ImmunizationRecommendation'
    | 'MedicationRequest'
    | 'NutritionOrder'
    | 'ServiceRequest'
    | 'SupplyRequest'
    | 'Task'
    | 'VisionPrescription';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** What profile the resource needs to conform to. Refers to: StructureDefinition. */
  profile?: string;
  /** The id and the extensions of profile. */
  _profile?: Element;
  /** Detail type of activity. */
  code?: CodeableConcept;
  /** Indicates the level of authority/intentionality associated with the activity and where the request should fit into the workflow chain. */
  intent?:
    | 'proposal'
    | 'plan'
    | 'directive'
    | 'order'
    | 'original-order'
    | 'reflex-order'
    | 'filler-order'
    | 'instance-order'
    | 'option';
  /** The id and the extensions of intent. */
  _intent?: Element;
  /** Indicates how quickly the activity should be addressed with respect to other requests. */
  priority?: 'routine' | 'urgent' | 'asap' | 'stat';
  /** The id and the extensions of priority. */
  _priority?: Element;
  /** True if the activity should not be performed. */
  doNotPerform?: boolean;
  /** The id and the extensions of doNotPerform. */
  _doNotPerform?: Element;
  /** When activity is to occur. */
  timingTiming?: Timing;
  /** When activity is to occur. */
  timingDateTime?: string;
  /** The id and the extensions of timingDateTime. */
  _timingDateTime?: Element;
  /** When activity is to occur. */
  timingAge?: Quantity;
  /** When activity is to occur. */
  timingPeriod?: Period;
  /** When activity is to occur. */
  timingRange?: Range;
  /** When activity is to occur. */
  timingDuration?: Quantity;
  /** Where it should happen. Refers to: Location. */
  location?: Reference;
  /** Who should participate in the action. */
  participant?: ActivityDefinitionParticipant[];
  /** What's administered/supplied. Refers to: Medication, Substance. */
  productReference?: Reference;
  /** What's administered/supplied. Refers to: Medication, Substance. */
  productCodeableConcept?: CodeableConcept;
  /** How much is administered/consumed/supplied. */
  quantity?: Quantity;
  /** Detailed dosage instructions. */
  dosage?: Dosage[];
  /** What part of body to perform on. */
  bodySite?: CodeableConcept[];
  /** What specimens are required to perform this action. Refers to: SpecimenDefinition. */
  specimenRequirement?: Reference[];
  /** What observations are required to perform this action. Refers to: ObservationDefinition. */
  observationRequirement?: Reference[];
  /** What observations must be produced by this action. Refers to: ObservationDefinition. */
  observationResultRequirement?: Reference[];
  /** Transform to apply the template. Refers to: StructureMap. */
  transform?: string;
  /** The id and the extensions of transform. */
  _transform?: Element;
  /** Dynamic aspects of the definition. */
  dynamicValue?: ActivityDefinitionDynamicValue[];
}
/** This resource allows for the definition of some activity to be performed, independent of a particular patient, practitioner, or other performance context. */
export const ActivityDefinition: FhirSchema<ActivityDefinition> = domainResource(
  'ActivityDefinition',
  'This resource allows for the definition of some activity to be performed, independent of a particular patient, practitioner, or other performance context.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this activity definition, represented as a URI (globally unique).'
    ),
    identifier: many(Identifier, 'Additional identifier for the activity definition.'),
    version: one(string, 'Business version of the activity definition.'),
    name: one(string, 'Name for this activity definition (computer friendly).'),
    title: one(string, 'Name for this activity definition (human friendly).'),
    subtitle: one(string, 'Subordinate title of the activity definition.'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this activity definition.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    subjectCodeableConcept: one(
      CodeableConcept,
      'Type of individual the activity definition is intended for. Refers to: Group.'
    ),
    subjectReference: one(
      Reference,
      'Type of individual the activity definition is intended for. Refers to: Group.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the activity definition.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for activity definition (if applicable).'),
    purpose: one(markdown, 'Why this activity definition is defined.'),
    usage: one(string, 'Describes the clinical usage of the activity definition.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the activity definition was approved by publisher.'),
    lastReviewDate: one(date, 'When the activity definition was last reviewed.'),
    effectivePeriod: one(Period, 'When the activity definition is expected to be used.'),
    topic: many(CodeableConcept, 'E.g. Education, Treatment, Assessment, etc.'),
    author: many(ContactDetail, 'Who authored the content.'),
    editor: many(ContactDetail, 'Who edited the content.'),
    reviewer: many(ContactDetail, 'Who reviewed the content.'),
    endorser: many(ContactDetail, 'Who endorsed the content.'),
    relatedArtifact: many(RelatedArtifact, 'Additional documentation, citations, etc.'),
    library: many(canonical, 'Logic used by the activity definition. Refers to: Library.'),
    kind: one(
      oneOf(
        'Appointment',
        'AppointmentResponse',
        'CarePlan',
        'Claim',
        'CommunicationRequest',
        'Contract',
        'DeviceRequest',
        'EnrollmentRequest',
        'ImmunizationRecommendation',
        'MedicationRequest',
        'NutritionOrder',
        'ServiceRequest',
        'SupplyRequest',
        'Task',
        'VisionPrescription'
      ),
      'Kind of resource.'
    ),
    profile: one(canonical, 'What profile the resource needs to conform to. Refers to: StructureDefinition.'),
    code: one(CodeableConcept, 'Detail type of activity.'),
    intent: one(
      oneOf(
        'proposal',
        'plan',
        'directive',
        'order',
        'original-order',
        'reflex-order',
        'filler-order',
        'instance-order',
        'option'
      ),
      'Indicates the level of authority/intentionality associated with the activity and where the request should fit into the workflow chain.'
    ),
    priority: one(
      oneOf('routine', 'urgent', 'asap', 'stat'),
      'Indicates how quickly the activity should be addressed with respect to other requests.'
    ),
    doNotPerform: one(boolean, 'True if the activity should not be performed.'),
    timingTiming: one(Timing, 'When activity is to occur.'),
    timingDateTime: one(dateTime, 'When activity is to occur.'),
    timingAge: one(Quantity, 'When activity is to occur.'),
    timingPeriod: one(Period, 'When activity is to occur.'),
    timingRange: one(Range, 'When activity is to occur.'),
    timingDuration: one(Quantity, 'When activity is to occur.'),
    location: one(Reference, 'Where it should happen. Refers to: Location.'),
    participant: many(ActivityDefinitionParticipant, 'Who should participate in the action.'),
    productReference: one(Reference, "What's administered/supplied. Refers to: Medication, Substance."),
    productCodeableConcept: one(
      CodeableConcept,
      "What's administered/supplied. Refers to: Medication, Substance."
    ),
    quantity: one(Quantity, 'How much is administered/consumed/supplied.'),
    dosage: many(Dosage, 'Detailed dosage instructions.'),
    bodySite: many(CodeableConcept, 'What part of body to perform on.'),
    specimenRequirement: many(
      Reference,
      'What specimens are required to perform this action. Refers to: SpecimenDefinition.'
    ),
    observationRequirement: many(
      Reference,
      'What observations are required to perform this action. Refers to: ObservationDefinition.'
    ),
    observationResultRequirement: many(
      Reference,
      'What observations must be produced by this action. Refers to: ObservationDefinition.'
    ),
    transform: one(canonical, 'Transform to apply the template. Refers to: StructureMap.'),
    dynamicValue: many(ActivityDefinitionDynamicValue, 'Dynamic aspects of the definition.'),
  }),
  {
    required: ['status'],
    choices: {
      'subject[x]': ['subjectCodeableConcept', 'subjectReference'],
      'timing[x]': [
        'timingTiming',
        'timingDateTime',
        'timingAge',
        'timingPeriod',
        'timingRange',
        'timingDuration',
      ],
      'product[x]': ['productReference', 'productCodeableConcept'],
    },
  }
);
