// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  code,
  dateTime,
  integer,
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ContactDetail, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** ValueSet details if this is coded. */
export interface OperationDefinitionParameterBinding extends BackboneElement {
  /** Indicates the degree of conformance expectations associated with this binding - that is, the degree to which the provided value set must be adhered to in the instances. */
  strength: 'required' | 'extensible' | 'preferred' | 'example';
  /** The id and the extensions of strength. */
  _strength?: Element;
  /** Source of value set. Refers to: ValueSet. */
  valueSet: string;
  /** The id and the extensions of valueSet. */
  _valueSet?: Element;
}
/** ValueSet details if this is coded. */
export const OperationDefinitionParameterBinding: FhirSchema<OperationDefinitionParameterBinding> = backbone(
  'OperationDefinitionParameterBinding',
  'ValueSet details if this is coded.',
  () => ({
    strength: one(
      oneOf('required', 'extensible', 'preferred', 'example'),
      'Indicates the degree of conformance expectations associated with this binding - that is, the degree to which the provided value set must be adhered to in the instances.'
    ),
    valueSet: one(canonical, 'Source of value set. Refers to: ValueSet.'),
  }),
  { required: ['strength', 'valueSet'] }
);

/** References to this parameter. */
export interface OperationDefinitionParameterReferencedFrom extends BackboneElement {
  /** Referencing parameter. */
  source: string;
  /** The id and the extensions of source. */
  _source?: Element;
  /** Element id of reference. */
  sourceId?: string;
  /** The id and the extensions of sourceId. */
  _sourceId?: Element;
}
/** References to this parameter. */
export const OperationDefinitionParameterReferencedFrom: FhirSchema<OperationDefinitionParameterReferencedFrom> =
  backbone(
    'OperationDefinitionParameterReferencedFrom',
    'References to this parameter.',
    () => ({
      source: one(string, 'Referencing parameter.'),
      sourceId: one(string, 'Element id of reference.'),
    }),
    { required: ['source'] }
  );

/** Parameters for the operation/query. */
export interface OperationDefinitionParameter extends BackboneElement {
  /** Name in Parameters.parameter.name or in URL. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Whether this is an input or an output parameter. */
  use: 'in' | 'out';
  /** The id and the extensions of use. */
  _use?: Element;
  /** Minimum Cardinality. */
  min: number;
  /** The id and the extensions of min. */
  _min?: Element;
  /** Maximum Cardinality (a number or *). */
  max: string;
  /** The id and the extensions of max. */
  _max?: Element;
  /** Description of meaning/use. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** What type this parameter has. */
  type?:
    | 'Address'
    | 'Age'
    | 'Annotation'
    | 'Attachment'
    | 'BackboneElement'
    | 'CodeableConcept'
    | 'Coding'
    | 'ContactDetail'
    | 'ContactPoint'
    | 'Contributor'
    | 'Count'
    | 'DataRequirement'
    | 'Distance'
    | 'Dosage'
    | 'Duration'
    | 'Element'
    | 'ElementDefinition'
    | 'Expression'
    | 'Extension'
    | 'HumanName'
    | 'Identifier'
    | 'MarketingStatus'
    | 'Meta'
    | 'Money'
    | 'MoneyQuantity'
    | 'Narrative'
    | 'ParameterDefinition'
    | 'Period'
    | 'Population'
    | 'ProdCharacteristic'
    | 'ProductShelfLife'
    | 'Quantity'
    | 'Range'
    | 'Ratio'
    | 'Reference'
    | 'RelatedArtifact'
    | 'SampledData'
    | 'Signature'
    | 'SimpleQuantity'
    | 'SubstanceAmount'
    | 'Timing'
    | 'TriggerDefinition'
    | 'UsageContext'
    | 'base64Binary'
    | 'boolean'
    | 'canonical'
    | 'code'
    | 'date'
    | 'dateTime'
    | 'decimal'
    | 'id'
    | 'instant'
    | 'integer'
    | 'markdown'
    | 'oid'
    | 'positiveInt'
    | 'string'
    | 'time'
    | 'unsignedInt'
    | 'uri'
    | 'url'
    | 'uuid'
    | 'xhtml'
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
    | 'Type'
    | 'Any';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Used when the type is "Reference" or "canonical", and identifies a profile structure or implementation Guide that applies to the target of the reference this parameter refers to. If any profiles are specified, then the content must conform to at least one of them. Refers to: StructureDefinition. */
  targetProfile?: string[];
  /** The id and the extensions of targetProfile. */
  _targetProfile?: (Element | null)[];
  /** How the parameter is understood as a search parameter. */
  searchType?:
    | 'number'
    | 'date'
    | 'string'
    | 'token'
    | 'reference'
    | 'composite'
    | 'quantity'
    | 'uri'
    | 'special';
  /** The id and the extensions of searchType. */
  _searchType?: Element;
  /** ValueSet details if this is coded. */
  binding?: OperationDefinitionParameterBinding;
  /** References to this parameter. */
  referencedFrom?: OperationDefinitionParameterReferencedFrom[];
  /** Parts of a nested Parameter. */
  part?: OperationDefinitionParameter[];
}
/** Parameters for the operation/query. */
export const OperationDefinitionParameter: FhirSchema<OperationDefinitionParameter> = backbone(
  'OperationDefinitionParameter',
  'Parameters for the operation/query.',
  () => ({
    name: one(code, 'Name in Parameters.parameter.name or in URL.'),
    use: one(oneOf('in', 'out'), 'Whether this is an input or an output parameter.'),
    min: one(integer, 'Minimum Cardinality.'),
    max: one(string, 'Maximum Cardinality (a number or *).'),
    documentation: one(string, 'Description of meaning/use.'),
    type: one(
      oneOf(
        'Address',
        'Age',
        'Annotation',
        'Attachment',
        'BackboneElement',
        'CodeableConcept',
        'Coding',
        'ContactDetail',
        'ContactPoint',
        'Contributor',
        'Count',
        'DataRequirement',
        'Distance',
        'Dosage',
        'Duration',
        'Element',
        'ElementDefinition',
        'Expression',
        'Extension',
        'HumanName',
        'Identifier',
        'MarketingStatus',
        'Meta',
        'Money',
        'MoneyQuantity',
        'Narrative',
        'ParameterDefinition',
        'Period',
        'Population',
        'ProdCharacteristic',
        'ProductShelfLife',
        'Quantity',
        'Range',
        'Ratio',
        'Reference',
        'RelatedArtifact',
        'SampledData',
        'Signature',
        'SimpleQuantity',
        'SubstanceAmount',
        'Timing',
        'TriggerDefinition',
        'UsageContext',
        'base64Binary',
        'boolean',
        'canonical',
        'code',
        'date',
        'dateTime',
        'decimal',
        'id',
        'instant',
        'integer',
        'markdown',
        'oid',
        'positiveInt',
        'string',
        'time',
        'unsignedInt',
        'uri',
        'url',
        'uuid',
        'xhtml',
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
        'VisionPrescription',
        'Type',
        'Any'
      ),
      'What type this parameter has.'
    ),
    targetProfile: many(
      canonical,
      'Used when the type is "Reference" or "canonical", and identifies a profile structure or implementation Guide that applies to the target of the reference this parameter refers to. If any profiles are specified, then the content must conform to at least one of them. Refers to: StructureDefinition.'
    ),
    searchType: one(
      oneOf('number', 'date', 'string', 'token', 'reference', 'composite', 'quantity', 'uri', 'special'),
      'How the parameter is understood as a search parameter.'
    ),
    binding: one(OperationDefinitionParameterBinding, 'ValueSet details if this is coded.'),
    referencedFrom: many(OperationDefinitionParameterReferencedFrom, 'References to this parameter.'),
    part: many(itself('OperationDefinitionParameter'), 'Parts of a nested Parameter.'),
  }),
  { required: ['name', 'use', 'min', 'max'] }
);

/** Define overloaded variants for when generating code. */
export interface OperationDefinitionOverload extends BackboneElement {
  /** Name of parameter to include in overload. */
  parameterName?: string[];
  /** The id and the extensions of parameterName. */
  _parameterName?: (Element | null)[];
  /** Comments to go on overload. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
}
/** Define overloaded variants for when generating code. */
export const OperationDefinitionOverload: FhirSchema<OperationDefinitionOverload> = backbone(
  'OperationDefinitionOverload',
  'Define overloaded variants for when generating code.',
  () => ({
    parameterName: many(string, 'Name of parameter to include in overload.'),
    comment: one(string, 'Comments to go on overload.'),
  })
);

/** A formal computable definition of an operation (on the RESTful interface) or a named query (using the search interaction). */
export interface OperationDefinition extends DomainResource {
  /** Which resource it is. */
  resourceType: 'OperationDefinition';
  /** Canonical identifier for this operation definition, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Business version of the operation definition. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this operation definition (computer friendly). */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this operation definition (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this operation definition. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Whether this is an operation or a named query. */
  kind: 'operation' | 'query';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** For testing purposes, not real usage. */
  experimental?: boolean;
  /** The id and the extensions of experimental. */
  _experimental?: Element;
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
  /** Natural language description of the operation definition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for operation definition (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this operation definition is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Whether content is changed by the operation. */
  affectsState?: boolean;
  /** The id and the extensions of affectsState. */
  _affectsState?: Element;
  /** Name used to invoke the operation. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Additional information about use. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Marks this as a profile of the base. Refers to: OperationDefinition. */
  base?: string;
  /** The id and the extensions of base. */
  _base?: Element;
  /** Types this operation applies to. */
  resource?: (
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
  /** The id and the extensions of resource. */
  _resource?: (Element | null)[];
  /** Invoke at the system level? */
  system: boolean;
  /** The id and the extensions of system. */
  _system?: Element;
  /** Invoke at the type level? */
  type: boolean;
  /** The id and the extensions of type. */
  _type?: Element;
  /** Invoke on an instance? */
  instance: boolean;
  /** The id and the extensions of instance. */
  _instance?: Element;
  /** Validation information for in parameters. Refers to: StructureDefinition. */
  inputProfile?: string;
  /** The id and the extensions of inputProfile. */
  _inputProfile?: Element;
  /** Validation information for out parameters. Refers to: StructureDefinition. */
  outputProfile?: string;
  /** The id and the extensions of outputProfile. */
  _outputProfile?: Element;
  /** Parameters for the operation/query. */
  parameter?: OperationDefinitionParameter[];
  /** Define overloaded variants for when generating code. */
  overload?: OperationDefinitionOverload[];
}
/** A formal computable definition of an operation (on the RESTful interface) or a named query (using the search interaction). */
export const OperationDefinition: FhirSchema<OperationDefinition> = domainResource(
  'OperationDefinition',
  'A formal computable definition of an operation (on the RESTful interface) or a named query (using the search interaction).',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this operation definition, represented as a URI (globally unique).'
    ),
    version: one(string, 'Business version of the operation definition.'),
    name: one(string, 'Name for this operation definition (computer friendly).'),
    title: one(string, 'Name for this operation definition (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this operation definition.'),
    kind: one(oneOf('operation', 'query'), 'Whether this is an operation or a named query.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the operation definition.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for operation definition (if applicable).'),
    purpose: one(markdown, 'Why this operation definition is defined.'),
    affectsState: one(boolean, 'Whether content is changed by the operation.'),
    code: one(code, 'Name used to invoke the operation.'),
    comment: one(markdown, 'Additional information about use.'),
    base: one(canonical, 'Marks this as a profile of the base. Refers to: OperationDefinition.'),
    resource: many(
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
      'Types this operation applies to.'
    ),
    system: one(boolean, 'Invoke at the system level?'),
    type: one(boolean, 'Invoke at the type level?'),
    instance: one(boolean, 'Invoke on an instance?'),
    inputProfile: one(canonical, 'Validation information for in parameters. Refers to: StructureDefinition.'),
    outputProfile: one(
      canonical,
      'Validation information for out parameters. Refers to: StructureDefinition.'
    ),
    parameter: many(OperationDefinitionParameter, 'Parameters for the operation/query.'),
    overload: many(OperationDefinitionOverload, 'Define overloaded variants for when generating code.'),
  }),
  { required: ['name', 'status', 'kind', 'code', 'system', 'type', 'instance'] }
);
