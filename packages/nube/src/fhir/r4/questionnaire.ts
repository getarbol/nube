// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  date,
  dateTime,
  decimal,
  integer,
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  time,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import {
  Attachment,
  CodeableConcept,
  Coding,
  ContactDetail,
  Identifier,
  Period,
  Quantity,
  Reference,
  UsageContext,
} from './datatypes';
import type { BackboneElement } from './extension';

/** Only allow data when. */
export interface QuestionnaireItemEnableWhen extends BackboneElement {
  /** Question that determines whether item is enabled. */
  question: string;
  /** The id and the extensions of question. */
  _question?: Element;
  /** Specifies the criteria by which the question is enabled. */
  operator: 'exists' | '=' | '!=' | '>' | '<' | '>=' | '<=';
  /** The id and the extensions of operator. */
  _operator?: Element;
  /** Value for question comparison based on operator. */
  answerBoolean?: boolean;
  /** The id and the extensions of answerBoolean. */
  _answerBoolean?: Element;
  /** Value for question comparison based on operator. */
  answerDecimal?: number;
  /** The id and the extensions of answerDecimal. */
  _answerDecimal?: Element;
  /** Value for question comparison based on operator. */
  answerInteger?: number;
  /** The id and the extensions of answerInteger. */
  _answerInteger?: Element;
  /** Value for question comparison based on operator. */
  answerDate?: string;
  /** The id and the extensions of answerDate. */
  _answerDate?: Element;
  /** Value for question comparison based on operator. */
  answerDateTime?: string;
  /** The id and the extensions of answerDateTime. */
  _answerDateTime?: Element;
  /** Value for question comparison based on operator. */
  answerTime?: string;
  /** The id and the extensions of answerTime. */
  _answerTime?: Element;
  /** Value for question comparison based on operator. */
  answerString?: string;
  /** The id and the extensions of answerString. */
  _answerString?: Element;
  /** Value for question comparison based on operator. */
  answerCoding?: Coding;
  /** Value for question comparison based on operator. */
  answerQuantity?: Quantity;
  /** Value for question comparison based on operator. */
  answerReference?: Reference;
}
/** Only allow data when. */
export const QuestionnaireItemEnableWhen: FhirSchema<QuestionnaireItemEnableWhen> = backbone(
  'QuestionnaireItemEnableWhen',
  'Only allow data when.',
  () => ({
    question: one(string, 'Question that determines whether item is enabled.'),
    operator: one(
      oneOf('exists', '=', '!=', '>', '<', '>=', '<='),
      'Specifies the criteria by which the question is enabled.'
    ),
    answerBoolean: one(boolean, 'Value for question comparison based on operator.'),
    answerDecimal: one(decimal, 'Value for question comparison based on operator.'),
    answerInteger: one(integer, 'Value for question comparison based on operator.'),
    answerDate: one(date, 'Value for question comparison based on operator.'),
    answerDateTime: one(dateTime, 'Value for question comparison based on operator.'),
    answerTime: one(time, 'Value for question comparison based on operator.'),
    answerString: one(string, 'Value for question comparison based on operator.'),
    answerCoding: one(Coding, 'Value for question comparison based on operator.'),
    answerQuantity: one(Quantity, 'Value for question comparison based on operator.'),
    answerReference: one(Reference, 'Value for question comparison based on operator.'),
  }),
  {
    required: ['question', 'operator'],
    requiredChoices: {
      'answer[x]': [
        'answerBoolean',
        'answerDecimal',
        'answerInteger',
        'answerDate',
        'answerDateTime',
        'answerTime',
        'answerString',
        'answerCoding',
        'answerQuantity',
        'answerReference',
      ],
    },
  }
);

/** Permitted answer. */
export interface QuestionnaireItemAnswerOption extends BackboneElement {
  /** Answer value. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Answer value. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Answer value. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Answer value. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Answer value. */
  valueCoding?: Coding;
  /** Answer value. */
  valueReference?: Reference;
  /** Whether option is selected by default. */
  initialSelected?: boolean;
  /** The id and the extensions of initialSelected. */
  _initialSelected?: Element;
}
/** Permitted answer. */
export const QuestionnaireItemAnswerOption: FhirSchema<QuestionnaireItemAnswerOption> = backbone(
  'QuestionnaireItemAnswerOption',
  'Permitted answer.',
  () => ({
    valueInteger: one(integer, 'Answer value.'),
    valueDate: one(date, 'Answer value.'),
    valueTime: one(time, 'Answer value.'),
    valueString: one(string, 'Answer value.'),
    valueCoding: one(Coding, 'Answer value.'),
    valueReference: one(Reference, 'Answer value.'),
    initialSelected: one(boolean, 'Whether option is selected by default.'),
  }),
  {
    requiredChoices: {
      'value[x]': ['valueInteger', 'valueDate', 'valueTime', 'valueString', 'valueCoding', 'valueReference'],
    },
  }
);

/** Initial value(s) when item is first rendered. */
export interface QuestionnaireItemInitial extends BackboneElement {
  /** Actual value for initializing the question. */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Actual value for initializing the question. */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Actual value for initializing the question. */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Actual value for initializing the question. */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Actual value for initializing the question. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Actual value for initializing the question. */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Actual value for initializing the question. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Actual value for initializing the question. */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Actual value for initializing the question. */
  valueAttachment?: Attachment;
  /** Actual value for initializing the question. */
  valueCoding?: Coding;
  /** Actual value for initializing the question. */
  valueQuantity?: Quantity;
  /** Actual value for initializing the question. */
  valueReference?: Reference;
}
/** Initial value(s) when item is first rendered. */
export const QuestionnaireItemInitial: FhirSchema<QuestionnaireItemInitial> = backbone(
  'QuestionnaireItemInitial',
  'Initial value(s) when item is first rendered.',
  () => ({
    valueBoolean: one(boolean, 'Actual value for initializing the question.'),
    valueDecimal: one(decimal, 'Actual value for initializing the question.'),
    valueInteger: one(integer, 'Actual value for initializing the question.'),
    valueDate: one(date, 'Actual value for initializing the question.'),
    valueDateTime: one(dateTime, 'Actual value for initializing the question.'),
    valueTime: one(time, 'Actual value for initializing the question.'),
    valueString: one(string, 'Actual value for initializing the question.'),
    valueUri: one(uri, 'Actual value for initializing the question.'),
    valueAttachment: one(Attachment, 'Actual value for initializing the question.'),
    valueCoding: one(Coding, 'Actual value for initializing the question.'),
    valueQuantity: one(Quantity, 'Actual value for initializing the question.'),
    valueReference: one(Reference, 'Actual value for initializing the question.'),
  }),
  {
    requiredChoices: {
      'value[x]': [
        'valueBoolean',
        'valueDecimal',
        'valueInteger',
        'valueDate',
        'valueDateTime',
        'valueTime',
        'valueString',
        'valueUri',
        'valueAttachment',
        'valueCoding',
        'valueQuantity',
        'valueReference',
      ],
    },
  }
);

/** Questions and sections within the Questionnaire. */
export interface QuestionnaireItem extends BackboneElement {
  /** Unique id for item in questionnaire. */
  linkId: string;
  /** The id and the extensions of linkId. */
  _linkId?: Element;
  /** ElementDefinition - details for the item. */
  definition?: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
  /** Corresponding concept for this item in a terminology. */
  code?: Coding[];
  /** E.g. "1(a)", "2.5.3". */
  prefix?: string;
  /** The id and the extensions of prefix. */
  _prefix?: Element;
  /** Primary text for the item. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** The type of questionnaire item this is - whether text for display, a grouping of other items or a particular type of data to be captured (string, integer, coded choice, etc.). */
  type:
    | 'group'
    | 'display'
    | 'question'
    | 'boolean'
    | 'decimal'
    | 'integer'
    | 'date'
    | 'dateTime'
    | 'time'
    | 'string'
    | 'text'
    | 'url'
    | 'choice'
    | 'open-choice'
    | 'attachment'
    | 'reference'
    | 'quantity';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Only allow data when. */
  enableWhen?: QuestionnaireItemEnableWhen[];
  /** Controls how multiple enableWhen values are interpreted - whether all or any must be true. */
  enableBehavior?: 'all' | 'any';
  /** The id and the extensions of enableBehavior. */
  _enableBehavior?: Element;
  /** Whether the item must be included in data results. */
  required?: boolean;
  /** The id and the extensions of required. */
  _required?: Element;
  /** Whether the item may repeat. */
  repeats?: boolean;
  /** The id and the extensions of repeats. */
  _repeats?: Element;
  /** Don't allow human editing. */
  readOnly?: boolean;
  /** The id and the extensions of readOnly. */
  _readOnly?: Element;
  /** No more than this many characters. */
  maxLength?: number;
  /** The id and the extensions of maxLength. */
  _maxLength?: Element;
  /** Valueset containing permitted answers. Refers to: ValueSet. */
  answerValueSet?: string;
  /** The id and the extensions of answerValueSet. */
  _answerValueSet?: Element;
  /** Permitted answer. */
  answerOption?: QuestionnaireItemAnswerOption[];
  /** Initial value(s) when item is first rendered. */
  initial?: QuestionnaireItemInitial[];
  /** Nested questionnaire items. */
  item?: QuestionnaireItem[];
}
/** Questions and sections within the Questionnaire. */
export const QuestionnaireItem: FhirSchema<QuestionnaireItem> = backbone(
  'QuestionnaireItem',
  'Questions and sections within the Questionnaire.',
  () => ({
    linkId: one(string, 'Unique id for item in questionnaire.'),
    definition: one(uri, 'ElementDefinition - details for the item.'),
    code: many(Coding, 'Corresponding concept for this item in a terminology.'),
    prefix: one(string, 'E.g. "1(a)", "2.5.3".'),
    text: one(string, 'Primary text for the item.'),
    type: one(
      oneOf(
        'group',
        'display',
        'question',
        'boolean',
        'decimal',
        'integer',
        'date',
        'dateTime',
        'time',
        'string',
        'text',
        'url',
        'choice',
        'open-choice',
        'attachment',
        'reference',
        'quantity'
      ),
      'The type of questionnaire item this is - whether text for display, a grouping of other items or a particular type of data to be captured (string, integer, coded choice, etc.).'
    ),
    enableWhen: many(QuestionnaireItemEnableWhen, 'Only allow data when.'),
    enableBehavior: one(
      oneOf('all', 'any'),
      'Controls how multiple enableWhen values are interpreted - whether all or any must be true.'
    ),
    required: one(boolean, 'Whether the item must be included in data results.'),
    repeats: one(boolean, 'Whether the item may repeat.'),
    readOnly: one(boolean, "Don't allow human editing."),
    maxLength: one(integer, 'No more than this many characters.'),
    answerValueSet: one(canonical, 'Valueset containing permitted answers. Refers to: ValueSet.'),
    answerOption: many(QuestionnaireItemAnswerOption, 'Permitted answer.'),
    initial: many(QuestionnaireItemInitial, 'Initial value(s) when item is first rendered.'),
    item: many(itself('QuestionnaireItem'), 'Nested questionnaire items.'),
  }),
  { required: ['linkId', 'type'] }
);

/** A structured set of questions intended to guide the collection of answers from end-users. */
export interface Questionnaire extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Questionnaire';
  /** Canonical identifier for this questionnaire, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the questionnaire. */
  identifier?: Identifier[];
  /** Business version of the questionnaire. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this questionnaire (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this questionnaire (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Instantiates protocol or definition. Refers to: Questionnaire. */
  derivedFrom?: string[];
  /** The id and the extensions of derivedFrom. */
  _derivedFrom?: (Element | null)[];
  /** The status of this questionnaire. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
  /** Resource that can be subject of QuestionnaireResponse. */
  subjectType?: (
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
    | 'VisionPrescription'
  )[];
  /** The id and the extensions of subjectType. */
  _subjectType?: (Element | null)[];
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
  /** Natural language description of the questionnaire. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for questionnaire (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this questionnaire is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** When the questionnaire was approved by publisher. */
  approvalDate?: string;
  /** The id and the extensions of approvalDate. */
  _approvalDate?: Element;
  /** When the questionnaire was last reviewed. */
  lastReviewDate?: string;
  /** The id and the extensions of lastReviewDate. */
  _lastReviewDate?: Element;
  /** When the questionnaire is expected to be used. */
  effectivePeriod?: Period;
  /** Concept that represents the overall questionnaire. */
  code?: Coding[];
  /** Questions and sections within the Questionnaire. */
  item?: QuestionnaireItem[];
}
/** A structured set of questions intended to guide the collection of answers from end-users. */
export const Questionnaire: FhirSchema<Questionnaire> = domainResource(
  'Questionnaire',
  'A structured set of questions intended to guide the collection of answers from end-users.',
  () => ({
    url: one(uri, 'Canonical identifier for this questionnaire, represented as a URI (globally unique).'),
    identifier: many(Identifier, 'Additional identifier for the questionnaire.'),
    version: one(string, 'Business version of the questionnaire.'),
    name: one(string, 'Name for this questionnaire (computer friendly).'),
    title: one(string, 'Name for this questionnaire (human friendly).'),
    derivedFrom: many(canonical, 'Instantiates protocol or definition. Refers to: Questionnaire.'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this questionnaire.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    subjectType: many(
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
      'Resource that can be subject of QuestionnaireResponse.'
    ),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the questionnaire.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for questionnaire (if applicable).'),
    purpose: one(markdown, 'Why this questionnaire is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    approvalDate: one(date, 'When the questionnaire was approved by publisher.'),
    lastReviewDate: one(date, 'When the questionnaire was last reviewed.'),
    effectivePeriod: one(Period, 'When the questionnaire is expected to be used.'),
    code: many(Coding, 'Concept that represents the overall questionnaire.'),
    item: many(QuestionnaireItem, 'Questions and sections within the Questionnaire.'),
  }),
  { required: ['status'] }
);
