// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  dateTime,
  many,
  markdown,
  one,
  oneOf,
  string,
  unsignedInt,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Resource(s) that are the subject of the event. */
export interface MessageDefinitionFocus extends BackboneElement {
  /** Type of resource. */
  code:
    | 'Account'
    | 'ActivityDefinition'
    | 'AdverseEvent'
    | 'AllergyIntolerance'
    | 'Appointment'
    | 'AppointmentResponse'
    | 'AuditEvent'
    | 'Basic'
    | 'Binary'
    | 'BiologicallyDerivedProduct'
    | 'BodyStructure'
    | 'Bundle'
    | 'CapabilityStatement'
    | 'CarePlan'
    | 'CareTeam'
    | 'CatalogEntry'
    | 'ChargeItem'
    | 'ChargeItemDefinition'
    | 'Claim'
    | 'ClaimResponse'
    | 'ClinicalImpression'
    | 'CodeSystem'
    | 'Communication'
    | 'CommunicationRequest'
    | 'CompartmentDefinition'
    | 'Composition'
    | 'ConceptMap'
    | 'Condition'
    | 'Consent'
    | 'Contract'
    | 'Coverage'
    | 'CoverageEligibilityRequest'
    | 'CoverageEligibilityResponse'
    | 'DetectedIssue'
    | 'Device'
    | 'DeviceDefinition'
    | 'DeviceMetric'
    | 'DeviceRequest'
    | 'DeviceUseStatement'
    | 'DiagnosticReport'
    | 'DocumentManifest'
    | 'DocumentReference'
    | 'DomainResource'
    | 'EffectEvidenceSynthesis'
    | 'Encounter'
    | 'Endpoint'
    | 'EnrollmentRequest'
    | 'EnrollmentResponse'
    | 'EpisodeOfCare'
    | 'EventDefinition'
    | 'Evidence'
    | 'EvidenceVariable'
    | 'ExampleScenario'
    | 'ExplanationOfBenefit'
    | 'FamilyMemberHistory'
    | 'Flag'
    | 'Goal'
    | 'GraphDefinition'
    | 'Group'
    | 'GuidanceResponse'
    | 'HealthcareService'
    | 'ImagingStudy'
    | 'Immunization'
    | 'ImmunizationEvaluation'
    | 'ImmunizationRecommendation'
    | 'ImplementationGuide'
    | 'InsurancePlan'
    | 'Invoice'
    | 'Library'
    | 'Linkage'
    | 'List'
    | 'Location'
    | 'Measure'
    | 'MeasureReport'
    | 'Media'
    | 'Medication'
    | 'MedicationAdministration'
    | 'MedicationDispense'
    | 'MedicationKnowledge'
    | 'MedicationRequest'
    | 'MedicationStatement'
    | 'MedicinalProduct'
    | 'MedicinalProductAuthorization'
    | 'MedicinalProductContraindication'
    | 'MedicinalProductIndication'
    | 'MedicinalProductIngredient'
    | 'MedicinalProductInteraction'
    | 'MedicinalProductManufactured'
    | 'MedicinalProductPackaged'
    | 'MedicinalProductPharmaceutical'
    | 'MedicinalProductUndesirableEffect'
    | 'MessageDefinition'
    | 'MessageHeader'
    | 'MolecularSequence'
    | 'NamingSystem'
    | 'NutritionOrder'
    | 'Observation'
    | 'ObservationDefinition'
    | 'OperationDefinition'
    | 'OperationOutcome'
    | 'Organization'
    | 'OrganizationAffiliation'
    | 'Parameters'
    | 'Patient'
    | 'PaymentNotice'
    | 'PaymentReconciliation'
    | 'Person'
    | 'PlanDefinition'
    | 'Practitioner'
    | 'PractitionerRole'
    | 'Procedure'
    | 'Provenance'
    | 'Questionnaire'
    | 'QuestionnaireResponse'
    | 'RelatedPerson'
    | 'RequestGroup'
    | 'ResearchDefinition'
    | 'ResearchElementDefinition'
    | 'ResearchStudy'
    | 'ResearchSubject'
    | 'Resource'
    | 'RiskAssessment'
    | 'RiskEvidenceSynthesis'
    | 'Schedule'
    | 'SearchParameter'
    | 'ServiceRequest'
    | 'Slot'
    | 'Specimen'
    | 'SpecimenDefinition'
    | 'StructureDefinition'
    | 'StructureMap'
    | 'Subscription'
    | 'Substance'
    | 'SubstanceNucleicAcid'
    | 'SubstancePolymer'
    | 'SubstanceProtein'
    | 'SubstanceReferenceInformation'
    | 'SubstanceSourceMaterial'
    | 'SubstanceSpecification'
    | 'SupplyDelivery'
    | 'SupplyRequest'
    | 'Task'
    | 'TerminologyCapabilities'
    | 'TestReport'
    | 'TestScript'
    | 'ValueSet'
    | 'VerificationResult'
    | 'VisionPrescription';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Profile that must be adhered to by focus. Refers to: StructureDefinition. */
  profile?: string;
  /** The id and the extensions of profile. */
  _profile?: Element;
  /** Minimum number of focuses of this type. */
  min: number;
  /** The id and the extensions of min. */
  _min?: Element;
  /** Maximum number of focuses of this type. */
  max?: string;
  /** The id and the extensions of max. */
  _max?: Element;
}
/** Resource(s) that are the subject of the event. */
export const MessageDefinitionFocus: FhirSchema<MessageDefinitionFocus> = backbone(
  'MessageDefinitionFocus',
  'Resource(s) that are the subject of the event.',
  () => ({
    code: one(
      oneOf(
        'Account',
        'ActivityDefinition',
        'AdverseEvent',
        'AllergyIntolerance',
        'Appointment',
        'AppointmentResponse',
        'AuditEvent',
        'Basic',
        'Binary',
        'BiologicallyDerivedProduct',
        'BodyStructure',
        'Bundle',
        'CapabilityStatement',
        'CarePlan',
        'CareTeam',
        'CatalogEntry',
        'ChargeItem',
        'ChargeItemDefinition',
        'Claim',
        'ClaimResponse',
        'ClinicalImpression',
        'CodeSystem',
        'Communication',
        'CommunicationRequest',
        'CompartmentDefinition',
        'Composition',
        'ConceptMap',
        'Condition',
        'Consent',
        'Contract',
        'Coverage',
        'CoverageEligibilityRequest',
        'CoverageEligibilityResponse',
        'DetectedIssue',
        'Device',
        'DeviceDefinition',
        'DeviceMetric',
        'DeviceRequest',
        'DeviceUseStatement',
        'DiagnosticReport',
        'DocumentManifest',
        'DocumentReference',
        'DomainResource',
        'EffectEvidenceSynthesis',
        'Encounter',
        'Endpoint',
        'EnrollmentRequest',
        'EnrollmentResponse',
        'EpisodeOfCare',
        'EventDefinition',
        'Evidence',
        'EvidenceVariable',
        'ExampleScenario',
        'ExplanationOfBenefit',
        'FamilyMemberHistory',
        'Flag',
        'Goal',
        'GraphDefinition',
        'Group',
        'GuidanceResponse',
        'HealthcareService',
        'ImagingStudy',
        'Immunization',
        'ImmunizationEvaluation',
        'ImmunizationRecommendation',
        'ImplementationGuide',
        'InsurancePlan',
        'Invoice',
        'Library',
        'Linkage',
        'List',
        'Location',
        'Measure',
        'MeasureReport',
        'Media',
        'Medication',
        'MedicationAdministration',
        'MedicationDispense',
        'MedicationKnowledge',
        'MedicationRequest',
        'MedicationStatement',
        'MedicinalProduct',
        'MedicinalProductAuthorization',
        'MedicinalProductContraindication',
        'MedicinalProductIndication',
        'MedicinalProductIngredient',
        'MedicinalProductInteraction',
        'MedicinalProductManufactured',
        'MedicinalProductPackaged',
        'MedicinalProductPharmaceutical',
        'MedicinalProductUndesirableEffect',
        'MessageDefinition',
        'MessageHeader',
        'MolecularSequence',
        'NamingSystem',
        'NutritionOrder',
        'Observation',
        'ObservationDefinition',
        'OperationDefinition',
        'OperationOutcome',
        'Organization',
        'OrganizationAffiliation',
        'Parameters',
        'Patient',
        'PaymentNotice',
        'PaymentReconciliation',
        'Person',
        'PlanDefinition',
        'Practitioner',
        'PractitionerRole',
        'Procedure',
        'Provenance',
        'Questionnaire',
        'QuestionnaireResponse',
        'RelatedPerson',
        'RequestGroup',
        'ResearchDefinition',
        'ResearchElementDefinition',
        'ResearchStudy',
        'ResearchSubject',
        'Resource',
        'RiskAssessment',
        'RiskEvidenceSynthesis',
        'Schedule',
        'SearchParameter',
        'ServiceRequest',
        'Slot',
        'Specimen',
        'SpecimenDefinition',
        'StructureDefinition',
        'StructureMap',
        'Subscription',
        'Substance',
        'SubstanceNucleicAcid',
        'SubstancePolymer',
        'SubstanceProtein',
        'SubstanceReferenceInformation',
        'SubstanceSourceMaterial',
        'SubstanceSpecification',
        'SupplyDelivery',
        'SupplyRequest',
        'Task',
        'TerminologyCapabilities',
        'TestReport',
        'TestScript',
        'ValueSet',
        'VerificationResult',
        'VisionPrescription'
      ),
      'Type of resource.'
    ),
    profile: one(canonical, 'Profile that must be adhered to by focus. Refers to: StructureDefinition.'),
    min: one(unsignedInt, 'Minimum number of focuses of this type.'),
    max: one(string, 'Maximum number of focuses of this type.'),
  }),
  { required: ['code', 'min'] }
);

/** Responses to this message. */
export interface MessageDefinitionAllowedResponse extends BackboneElement {
  /** Reference to allowed message definition response. Refers to: MessageDefinition. */
  message: string;
  /** The id and the extensions of message. */
  _message?: Element;
  /** When should this response be used. */
  situation?: string;
  /** The id and the extensions of situation. */
  _situation?: Element;
}
/** Responses to this message. */
export const MessageDefinitionAllowedResponse: FhirSchema<MessageDefinitionAllowedResponse> = backbone(
  'MessageDefinitionAllowedResponse',
  'Responses to this message.',
  () => ({
    message: one(
      canonical,
      'Reference to allowed message definition response. Refers to: MessageDefinition.'
    ),
    situation: one(markdown, 'When should this response be used.'),
  }),
  { required: ['message'] }
);

/** Defines the characteristics of a message that can be shared between systems, including the type of event that initiates the message, the content to be transmitted and what response(s), if any, are permitted. */
export interface MessageDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MessageDefinition';
  /** Business Identifier for a given MessageDefinition. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Primary key for the message definition on a given server. */
  identifier?: Identifier[];
  /** Business version of the message definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this message definition (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this message definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Takes the place of. Refers to: MessageDefinition. */
  replaces?: string[];
  /** The id and the extensions of replaces. */
  _replaces?: (Element | null)[];
  /** The status of this message definition. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Date last changed. */
  date: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Name of the publisher (organization or individual). */
  publisher?: string;
  /** The id and the extensions of publisher. */
  _publisher?: Element;
  /** Contact details for the publisher. */
  contact?: ContactDetail[];
  /** Natural language description of the message definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for message definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this message definition is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** Definition this one is based on. Refers to: MessageDefinition. */
  base?: string;
  /** The id and the extensions of base. */
  _base?: Element;
  /** Protocol/workflow this is part of. Refers to: ActivityDefinition, PlanDefinition. */
  parent?: string[];
  /** The id and the extensions of parent. */
  _parent?: (Element | null)[];
  /** Event code or link to the EventDefinition. */
  eventCoding?: Coding;
  /** Event code or link to the EventDefinition. */
  eventUri?: string;
  /** The id and the extensions of eventUri. */
  _eventUri?: Element;
  /** The impact of the content of the message. */
  category?: 'consequence' | 'currency' | 'notification';
  /** The id and the extensions of category. */
  _category?: Element;
  /** Resource(s) that are the subject of the event. */
  focus?: MessageDefinitionFocus[];
  /** Declare at a message definition level whether a response is required or only upon error or success, or never. */
  responseRequired?: 'always' | 'on-error' | 'never' | 'on-success';
  /** The id and the extensions of responseRequired. */
  _responseRequired?: Element;
  /** Responses to this message. */
  allowedResponse?: MessageDefinitionAllowedResponse[];
  /** Canonical reference to a GraphDefinition. Refers to: GraphDefinition. */
  graph?: string[];
  /** The id and the extensions of graph. */
  _graph?: (Element | null)[];
}
/** Defines the characteristics of a message that can be shared between systems, including the type of event that initiates the message, the content to be transmitted and what response(s), if any, are permitted. */
export const MessageDefinition: FhirSchema<MessageDefinition> = domainResource(
  'MessageDefinition',
  'Defines the characteristics of a message that can be shared between systems, including the type of event that initiates the message, the content to be transmitted and what response(s), if any, are permitted.',
  () => ({
    url: one(uri, 'Business Identifier for a given MessageDefinition.'),
    identifier: many(Identifier, 'Primary key for the message definition on a given server.'),
    version: one(string, 'Business version of the message definition.'),
    name: one(string, 'Name for this message definition (computer friendly).'),
    title: one(string, 'Name for this message definition (human friendly).'),
    replaces: many(canonical, 'Takes the place of. Refers to: MessageDefinition.'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this message definition.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the message definition.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for message definition (if applicable).'),
    purpose: one(markdown, 'Why this message definition is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    base: one(canonical, 'Definition this one is based on. Refers to: MessageDefinition.'),
    parent: many(
      canonical,
      'Protocol/workflow this is part of. Refers to: ActivityDefinition, PlanDefinition.'
    ),
    eventCoding: one(Coding, 'Event code or link to the EventDefinition.'),
    eventUri: one(uri, 'Event code or link to the EventDefinition.'),
    category: one(
      oneOf('consequence', 'currency', 'notification'),
      'The impact of the content of the message.'
    ),
    focus: many(MessageDefinitionFocus, 'Resource(s) that are the subject of the event.'),
    responseRequired: one(
      oneOf('always', 'on-error', 'never', 'on-success'),
      'Declare at a message definition level whether a response is required or only upon error or success, or never.'
    ),
    allowedResponse: many(MessageDefinitionAllowedResponse, 'Responses to this message.'),
    graph: many(canonical, 'Canonical reference to a GraphDefinition. Refers to: GraphDefinition.'),
  }),
  { required: ['status', 'date'], requiredChoices: { 'event[x]': ['eventCoding', 'eventUri'] } }
);
