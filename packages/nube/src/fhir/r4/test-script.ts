// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  code,
  dateTime,
  id,
  integer,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, Reference, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** An abstract server representing a client or sender in a message exchange. */
export interface TestScriptOrigin extends BackboneElement {
  /** The index of the abstract origin server starting at 1. */
  index: number;
  /** The id and the extensions of index. */
  _index?: Element;
  /** The type of origin profile the test system supports. */
  profile: Coding;
}
/** An abstract server representing a client or sender in a message exchange. */
export const TestScriptOrigin: FhirSchema<TestScriptOrigin> = backbone(
  'TestScriptOrigin',
  'An abstract server representing a client or sender in a message exchange.',
  () => ({
    index: one(integer, 'The index of the abstract origin server starting at 1.'),
    profile: one(Coding, 'The type of origin profile the test system supports.'),
  }),
  { required: ['index', 'profile'] }
);

/** An abstract server representing a destination or receiver in a message exchange. */
export interface TestScriptDestination extends BackboneElement {
  /** The index of the abstract destination server starting at 1. */
  index: number;
  /** The id and the extensions of index. */
  _index?: Element;
  /** The type of destination profile the test system supports. */
  profile: Coding;
}
/** An abstract server representing a destination or receiver in a message exchange. */
export const TestScriptDestination: FhirSchema<TestScriptDestination> = backbone(
  'TestScriptDestination',
  'An abstract server representing a destination or receiver in a message exchange.',
  () => ({
    index: one(integer, 'The index of the abstract destination server starting at 1.'),
    profile: one(Coding, 'The type of destination profile the test system supports.'),
  }),
  { required: ['index', 'profile'] }
);

/** Links to the FHIR specification. */
export interface TestScriptMetadataLink extends BackboneElement {
  /** URL to the specification. */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Short description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
}
/** Links to the FHIR specification. */
export const TestScriptMetadataLink: FhirSchema<TestScriptMetadataLink> = backbone(
  'TestScriptMetadataLink',
  'Links to the FHIR specification.',
  () => ({
    url: one(uri, 'URL to the specification.'),
    description: one(string, 'Short description.'),
  }),
  { required: ['url'] }
);

/** Capabilities that are assumed to function correctly on the FHIR server being tested. */
export interface TestScriptMetadataCapability extends BackboneElement {
  /** Are the capabilities required? */
  required: boolean;
  /** The id and the extensions of required. */
  _required?: Element;
  /** Are the capabilities validated? */
  validated: boolean;
  /** The id and the extensions of validated. */
  _validated?: Element;
  /** The expected capabilities of the server. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Which origin server these requirements apply to. */
  origin?: number[];
  /** The id and the extensions of origin. */
  _origin?: (Element | null)[];
  /** Which server these requirements apply to. */
  destination?: number;
  /** The id and the extensions of destination. */
  _destination?: Element;
  /** Links to the FHIR specification. */
  link?: string[];
  /** The id and the extensions of link. */
  _link?: (Element | null)[];
  /** Required Capability Statement. Refers to: CapabilityStatement. */
  capabilities: string;
  /** The id and the extensions of capabilities. */
  _capabilities?: Element;
}
/** Capabilities that are assumed to function correctly on the FHIR server being tested. */
export const TestScriptMetadataCapability: FhirSchema<TestScriptMetadataCapability> = backbone(
  'TestScriptMetadataCapability',
  'Capabilities that are assumed to function correctly on the FHIR server being tested.',
  () => ({
    required: one(boolean, 'Are the capabilities required?'),
    validated: one(boolean, 'Are the capabilities validated?'),
    description: one(string, 'The expected capabilities of the server.'),
    origin: many(integer, 'Which origin server these requirements apply to.'),
    destination: one(integer, 'Which server these requirements apply to.'),
    link: many(uri, 'Links to the FHIR specification.'),
    capabilities: one(canonical, 'Required Capability Statement. Refers to: CapabilityStatement.'),
  }),
  { required: ['required', 'validated', 'capabilities'] }
);

/** Required capability that is assumed to function correctly on the FHIR server being tested. */
export interface TestScriptMetadata extends BackboneElement {
  /** Links to the FHIR specification. */
  link?: TestScriptMetadataLink[];
  /** Capabilities that are assumed to function correctly on the FHIR server being tested. */
  capability: TestScriptMetadataCapability[];
}
/** Required capability that is assumed to function correctly on the FHIR server being tested. */
export const TestScriptMetadata: FhirSchema<TestScriptMetadata> = backbone(
  'TestScriptMetadata',
  'Required capability that is assumed to function correctly on the FHIR server being tested.',
  () => ({
    link: many(TestScriptMetadataLink, 'Links to the FHIR specification.'),
    capability: many(
      TestScriptMetadataCapability,
      'Capabilities that are assumed to function correctly on the FHIR server being tested.'
    ),
  }),
  { required: ['capability'] }
);

/** Fixture in the test script - by reference (uri). */
export interface TestScriptFixture extends BackboneElement {
  /** Whether or not to implicitly create the fixture during setup. */
  autocreate: boolean;
  /** The id and the extensions of autocreate. */
  _autocreate?: Element;
  /** Whether or not to implicitly delete the fixture during teardown. */
  autodelete: boolean;
  /** The id and the extensions of autodelete. */
  _autodelete?: Element;
  /** Reference of the resource. */
  resource?: Reference;
}
/** Fixture in the test script - by reference (uri). */
export const TestScriptFixture: FhirSchema<TestScriptFixture> = backbone(
  'TestScriptFixture',
  'Fixture in the test script - by reference (uri).',
  () => ({
    autocreate: one(boolean, 'Whether or not to implicitly create the fixture during setup.'),
    autodelete: one(boolean, 'Whether or not to implicitly delete the fixture during teardown.'),
    resource: one(Reference, 'Reference of the resource.'),
  }),
  { required: ['autocreate', 'autodelete'] }
);

/** Placeholder for evaluated elements. */
export interface TestScriptVariable extends BackboneElement {
  /** Descriptive name for this variable. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Default, hard-coded, or user-defined value for this variable. */
  defaultValue?: string;
  /** The id and the extensions of defaultValue. */
  _defaultValue?: Element;
  /** Natural language description of the variable. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The FHIRPath expression against the fixture body. */
  expression?: string;
  /** The id and the extensions of expression. */
  _expression?: Element;
  /** HTTP header field name for source. */
  headerField?: string;
  /** The id and the extensions of headerField. */
  _headerField?: Element;
  /** Hint help text for default value to enter. */
  hint?: string;
  /** The id and the extensions of hint. */
  _hint?: Element;
  /** XPath or JSONPath against the fixture body. */
  path?: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** Fixture Id of source expression or headerField within this variable. */
  sourceId?: string;
  /** The id and the extensions of sourceId. */
  _sourceId?: Element;
}
/** Placeholder for evaluated elements. */
export const TestScriptVariable: FhirSchema<TestScriptVariable> = backbone(
  'TestScriptVariable',
  'Placeholder for evaluated elements.',
  () => ({
    name: one(string, 'Descriptive name for this variable.'),
    defaultValue: one(string, 'Default, hard-coded, or user-defined value for this variable.'),
    description: one(string, 'Natural language description of the variable.'),
    expression: one(string, 'The FHIRPath expression against the fixture body.'),
    headerField: one(string, 'HTTP header field name for source.'),
    hint: one(string, 'Hint help text for default value to enter.'),
    path: one(string, 'XPath or JSONPath against the fixture body.'),
    sourceId: one(id, 'Fixture Id of source expression or headerField within this variable.'),
  }),
  { required: ['name'] }
);

/** Each operation can have one or more header elements. */
export interface TestScriptSetupActionOperationRequestHeader extends BackboneElement {
  /** HTTP header field name. */
  field: string;
  /** The id and the extensions of field. */
  _field?: Element;
  /** HTTP headerfield value. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Each operation can have one or more header elements. */
export const TestScriptSetupActionOperationRequestHeader: FhirSchema<TestScriptSetupActionOperationRequestHeader> =
  backbone(
    'TestScriptSetupActionOperationRequestHeader',
    'Each operation can have one or more header elements.',
    () => ({
      field: one(string, 'HTTP header field name.'),
      value: one(string, 'HTTP headerfield value.'),
    }),
    { required: ['field', 'value'] }
  );

/** The setup operation to perform. */
export interface TestScriptSetupActionOperation extends BackboneElement {
  /** The operation code type that will be executed. */
  type?: Coding;
  /** Resource type. */
  resource?:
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
    | 'VisionPrescription';
  /** The id and the extensions of resource. */
  _resource?: Element;
  /** Tracking/logging operation label. */
  label?: string;
  /** The id and the extensions of label. */
  _label?: Element;
  /** Tracking/reporting operation description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Mime type to accept in the payload of the response, with charset etc. */
  accept?: string;
  /** The id and the extensions of accept. */
  _accept?: Element;
  /** Mime type of the request payload contents, with charset etc. */
  contentType?: string;
  /** The id and the extensions of contentType. */
  _contentType?: Element;
  /** Server responding to the request. */
  destination?: number;
  /** The id and the extensions of destination. */
  _destination?: Element;
  /** Whether or not to send the request url in encoded format. */
  encodeRequestUrl: boolean;
  /** The id and the extensions of encodeRequestUrl. */
  _encodeRequestUrl?: Element;
  /** The HTTP method the test engine MUST use for this operation regardless of any other operation details. */
  method?: 'delete' | 'get' | 'options' | 'patch' | 'post' | 'put' | 'head';
  /** The id and the extensions of method. */
  _method?: Element;
  /** Server initiating the request. */
  origin?: number;
  /** The id and the extensions of origin. */
  _origin?: Element;
  /** Explicitly defined path parameters. */
  params?: string;
  /** The id and the extensions of params. */
  _params?: Element;
  /** Each operation can have one or more header elements. */
  requestHeader?: TestScriptSetupActionOperationRequestHeader[];
  /** Fixture Id of mapped request. */
  requestId?: string;
  /** The id and the extensions of requestId. */
  _requestId?: Element;
  /** Fixture Id of mapped response. */
  responseId?: string;
  /** The id and the extensions of responseId. */
  _responseId?: Element;
  /** Fixture Id of body for PUT and POST requests. */
  sourceId?: string;
  /** The id and the extensions of sourceId. */
  _sourceId?: Element;
  /** Id of fixture used for extracting the [id], [type], and [vid] for GET requests. */
  targetId?: string;
  /** The id and the extensions of targetId. */
  _targetId?: Element;
  /** Request URL. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
}
/** The setup operation to perform. */
export const TestScriptSetupActionOperation: FhirSchema<TestScriptSetupActionOperation> = backbone(
  'TestScriptSetupActionOperation',
  'The setup operation to perform.',
  () => ({
    type: one(Coding, 'The operation code type that will be executed.'),
    resource: one(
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
        'VisionPrescription'
      ),
      'Resource type.'
    ),
    label: one(string, 'Tracking/logging operation label.'),
    description: one(string, 'Tracking/reporting operation description.'),
    accept: one(code, 'Mime type to accept in the payload of the response, with charset etc.'),
    contentType: one(code, 'Mime type of the request payload contents, with charset etc.'),
    destination: one(integer, 'Server responding to the request.'),
    encodeRequestUrl: one(boolean, 'Whether or not to send the request url in encoded format.'),
    method: one(
      oneOf('delete', 'get', 'options', 'patch', 'post', 'put', 'head'),
      'The HTTP method the test engine MUST use for this operation regardless of any other operation details.'
    ),
    origin: one(integer, 'Server initiating the request.'),
    params: one(string, 'Explicitly defined path parameters.'),
    requestHeader: many(
      TestScriptSetupActionOperationRequestHeader,
      'Each operation can have one or more header elements.'
    ),
    requestId: one(id, 'Fixture Id of mapped request.'),
    responseId: one(id, 'Fixture Id of mapped response.'),
    sourceId: one(id, 'Fixture Id of body for PUT and POST requests.'),
    targetId: one(id, 'Id of fixture used for extracting the [id], [type], and [vid] for GET requests.'),
    url: one(string, 'Request URL.'),
  }),
  { required: ['encodeRequestUrl'] }
);

/** The assertion to perform. */
export interface TestScriptSetupActionAssert extends BackboneElement {
  /** Tracking/logging assertion label. */
  label?: string;
  /** The id and the extensions of label. */
  _label?: Element;
  /** Tracking/reporting assertion description. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The direction to use for the assertion. */
  direction?: 'response' | 'request';
  /** The id and the extensions of direction. */
  _direction?: Element;
  /** Id of the source fixture to be evaluated. */
  compareToSourceId?: string;
  /** The id and the extensions of compareToSourceId. */
  _compareToSourceId?: Element;
  /** The FHIRPath expression to evaluate against the source fixture. */
  compareToSourceExpression?: string;
  /** The id and the extensions of compareToSourceExpression. */
  _compareToSourceExpression?: Element;
  /** XPath or JSONPath expression to evaluate against the source fixture. */
  compareToSourcePath?: string;
  /** The id and the extensions of compareToSourcePath. */
  _compareToSourcePath?: Element;
  /** Mime type to compare against the 'Content-Type' header. */
  contentType?: string;
  /** The id and the extensions of contentType. */
  _contentType?: Element;
  /** The FHIRPath expression to be evaluated. */
  expression?: string;
  /** The id and the extensions of expression. */
  _expression?: Element;
  /** HTTP header field name. */
  headerField?: string;
  /** The id and the extensions of headerField. */
  _headerField?: Element;
  /** Fixture Id of minimum content resource. */
  minimumId?: string;
  /** The id and the extensions of minimumId. */
  _minimumId?: Element;
  /** Perform validation on navigation links? */
  navigationLinks?: boolean;
  /** The id and the extensions of navigationLinks. */
  _navigationLinks?: Element;
  /** The operator type defines the conditional behavior of the assert. */
  operator?:
    | 'equals'
    | 'notEquals'
    | 'in'
    | 'notIn'
    | 'greaterThan'
    | 'lessThan'
    | 'empty'
    | 'notEmpty'
    | 'contains'
    | 'notContains'
    | 'eval';
  /** The id and the extensions of operator. */
  _operator?: Element;
  /** XPath or JSONPath expression. */
  path?: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** The request method or HTTP operation code to compare against that used by the client system under test. */
  requestMethod?: 'delete' | 'get' | 'options' | 'patch' | 'post' | 'put' | 'head';
  /** The id and the extensions of requestMethod. */
  _requestMethod?: Element;
  /** Request URL comparison value. */
  requestURL?: string;
  /** The id and the extensions of requestURL. */
  _requestURL?: Element;
  /** Resource type. */
  resource?:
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
    | 'VisionPrescription';
  /** The id and the extensions of resource. */
  _resource?: Element;
  /** okay | created | noContent | notModified | bad | forbidden | notFound | methodNotAllowed | conflict | gone | preconditionFailed | unprocessable. */
  response?:
    | 'okay'
    | 'created'
    | 'noContent'
    | 'notModified'
    | 'bad'
    | 'forbidden'
    | 'notFound'
    | 'methodNotAllowed'
    | 'conflict'
    | 'gone'
    | 'preconditionFailed'
    | 'unprocessable';
  /** The id and the extensions of response. */
  _response?: Element;
  /** HTTP response code to test. */
  responseCode?: string;
  /** The id and the extensions of responseCode. */
  _responseCode?: Element;
  /** Fixture Id of source expression or headerField. */
  sourceId?: string;
  /** The id and the extensions of sourceId. */
  _sourceId?: Element;
  /** Profile Id of validation profile reference. */
  validateProfileId?: string;
  /** The id and the extensions of validateProfileId. */
  _validateProfileId?: Element;
  /** The value to compare to. */
  value?: string;
  /** The id and the extensions of value. */
  _value?: Element;
  /** Will this assert produce a warning only on error? */
  warningOnly: boolean;
  /** The id and the extensions of warningOnly. */
  _warningOnly?: Element;
}
/** The assertion to perform. */
export const TestScriptSetupActionAssert: FhirSchema<TestScriptSetupActionAssert> = backbone(
  'TestScriptSetupActionAssert',
  'The assertion to perform.',
  () => ({
    label: one(string, 'Tracking/logging assertion label.'),
    description: one(string, 'Tracking/reporting assertion description.'),
    direction: one(oneOf('response', 'request'), 'The direction to use for the assertion.'),
    compareToSourceId: one(string, 'Id of the source fixture to be evaluated.'),
    compareToSourceExpression: one(string, 'The FHIRPath expression to evaluate against the source fixture.'),
    compareToSourcePath: one(string, 'XPath or JSONPath expression to evaluate against the source fixture.'),
    contentType: one(code, "Mime type to compare against the 'Content-Type' header."),
    expression: one(string, 'The FHIRPath expression to be evaluated.'),
    headerField: one(string, 'HTTP header field name.'),
    minimumId: one(string, 'Fixture Id of minimum content resource.'),
    navigationLinks: one(boolean, 'Perform validation on navigation links?'),
    operator: one(
      oneOf(
        'equals',
        'notEquals',
        'in',
        'notIn',
        'greaterThan',
        'lessThan',
        'empty',
        'notEmpty',
        'contains',
        'notContains',
        'eval'
      ),
      'The operator type defines the conditional behavior of the assert.'
    ),
    path: one(string, 'XPath or JSONPath expression.'),
    requestMethod: one(
      oneOf('delete', 'get', 'options', 'patch', 'post', 'put', 'head'),
      'The request method or HTTP operation code to compare against that used by the client system under test.'
    ),
    requestURL: one(string, 'Request URL comparison value.'),
    resource: one(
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
        'VisionPrescription'
      ),
      'Resource type.'
    ),
    response: one(
      oneOf(
        'okay',
        'created',
        'noContent',
        'notModified',
        'bad',
        'forbidden',
        'notFound',
        'methodNotAllowed',
        'conflict',
        'gone',
        'preconditionFailed',
        'unprocessable'
      ),
      'okay | created | noContent | notModified | bad | forbidden | notFound | methodNotAllowed | conflict | gone | preconditionFailed | unprocessable.'
    ),
    responseCode: one(string, 'HTTP response code to test.'),
    sourceId: one(id, 'Fixture Id of source expression or headerField.'),
    validateProfileId: one(id, 'Profile Id of validation profile reference.'),
    value: one(string, 'The value to compare to.'),
    warningOnly: one(boolean, 'Will this assert produce a warning only on error?'),
  }),
  { required: ['warningOnly'] }
);

/** A setup operation or assert to perform. */
export interface TestScriptSetupAction extends BackboneElement {
  /** The setup operation to perform. */
  operation?: TestScriptSetupActionOperation;
  /** The assertion to perform. */
  assert?: TestScriptSetupActionAssert;
}
/** A setup operation or assert to perform. */
export const TestScriptSetupAction: FhirSchema<TestScriptSetupAction> = backbone(
  'TestScriptSetupAction',
  'A setup operation or assert to perform.',
  () => ({
    operation: one(TestScriptSetupActionOperation, 'The setup operation to perform.'),
    assert: one(TestScriptSetupActionAssert, 'The assertion to perform.'),
  })
);

/** A series of required setup operations before tests are executed. */
export interface TestScriptSetup extends BackboneElement {
  /** A setup operation or assert to perform. */
  action: TestScriptSetupAction[];
}
/** A series of required setup operations before tests are executed. */
export const TestScriptSetup: FhirSchema<TestScriptSetup> = backbone(
  'TestScriptSetup',
  'A series of required setup operations before tests are executed.',
  () => ({
    action: many(TestScriptSetupAction, 'A setup operation or assert to perform.'),
  }),
  { required: ['action'] }
);

/** A test operation or assert to perform. */
export interface TestScriptTestAction extends BackboneElement {
  /** The setup operation to perform. */
  operation?: TestScriptSetupActionOperation;
  /** The setup assertion to perform. */
  assert?: TestScriptSetupActionAssert;
}
/** A test operation or assert to perform. */
export const TestScriptTestAction: FhirSchema<TestScriptTestAction> = backbone(
  'TestScriptTestAction',
  'A test operation or assert to perform.',
  () => ({
    operation: one(TestScriptSetupActionOperation, 'The setup operation to perform.'),
    assert: one(TestScriptSetupActionAssert, 'The setup assertion to perform.'),
  })
);

/** A test in this script. */
export interface TestScriptTest extends BackboneElement {
  /** Tracking/logging name of this test. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Tracking/reporting short description of the test. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** A test operation or assert to perform. */
  action: TestScriptTestAction[];
}
/** A test in this script. */
export const TestScriptTest: FhirSchema<TestScriptTest> = backbone(
  'TestScriptTest',
  'A test in this script.',
  () => ({
    name: one(string, 'Tracking/logging name of this test.'),
    description: one(string, 'Tracking/reporting short description of the test.'),
    action: many(TestScriptTestAction, 'A test operation or assert to perform.'),
  }),
  { required: ['action'] }
);

/** One or more teardown operations to perform. */
export interface TestScriptTeardownAction extends BackboneElement {
  /** The teardown operation to perform. */
  operation: TestScriptSetupActionOperation;
}
/** One or more teardown operations to perform. */
export const TestScriptTeardownAction: FhirSchema<TestScriptTeardownAction> = backbone(
  'TestScriptTeardownAction',
  'One or more teardown operations to perform.',
  () => ({
    operation: one(TestScriptSetupActionOperation, 'The teardown operation to perform.'),
  }),
  { required: ['operation'] }
);

/** A series of required clean up steps. */
export interface TestScriptTeardown extends BackboneElement {
  /** One or more teardown operations to perform. */
  action: TestScriptTeardownAction[];
}
/** A series of required clean up steps. */
export const TestScriptTeardown: FhirSchema<TestScriptTeardown> = backbone(
  'TestScriptTeardown',
  'A series of required clean up steps.',
  () => ({
    action: many(TestScriptTeardownAction, 'One or more teardown operations to perform.'),
  }),
  { required: ['action'] }
);

/** A structured set of tests against a FHIR server or client implementation to determine compliance against the FHIR specification. */
export interface TestScript extends DomainResource {
  /** Which resource it is. */
  resourceType: 'TestScript';
  /** Canonical identifier for this test script, represented as a URI (globally unique). */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Additional identifier for the test script. */
  identifier?: Identifier;
  /** Business version of the test script. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this test script (computer friendly). */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this test script (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this test script. */
  status: 'draft' | 'active' | 'retired' | 'unknown';
  /** The id and the extensions of status. */
  _status?: Element;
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
  /** Natural language description of the test script. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for test script (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this test script is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** An abstract server representing a client or sender in a message exchange. */
  origin?: TestScriptOrigin[];
  /** An abstract server representing a destination or receiver in a message exchange. */
  destination?: TestScriptDestination[];
  /** Required capability that is assumed to function correctly on the FHIR server being tested. */
  metadata?: TestScriptMetadata;
  /** Fixture in the test script - by reference (uri). */
  fixture?: TestScriptFixture[];
  /** Reference of the validation profile. */
  profile?: Reference[];
  /** Placeholder for evaluated elements. */
  variable?: TestScriptVariable[];
  /** A series of required setup operations before tests are executed. */
  setup?: TestScriptSetup;
  /** A test in this script. */
  test?: TestScriptTest[];
  /** A series of required clean up steps. */
  teardown?: TestScriptTeardown;
}
/** A structured set of tests against a FHIR server or client implementation to determine compliance against the FHIR specification. */
export const TestScript: FhirSchema<TestScript> = domainResource(
  'TestScript',
  'A structured set of tests against a FHIR server or client implementation to determine compliance against the FHIR specification.',
  () => ({
    url: one(uri, 'Canonical identifier for this test script, represented as a URI (globally unique).'),
    identifier: one(Identifier, 'Additional identifier for the test script.'),
    version: one(string, 'Business version of the test script.'),
    name: one(string, 'Name for this test script (computer friendly).'),
    title: one(string, 'Name for this test script (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this test script.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the test script.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for test script (if applicable).'),
    purpose: one(markdown, 'Why this test script is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    origin: many(
      TestScriptOrigin,
      'An abstract server representing a client or sender in a message exchange.'
    ),
    destination: many(
      TestScriptDestination,
      'An abstract server representing a destination or receiver in a message exchange.'
    ),
    metadata: one(
      TestScriptMetadata,
      'Required capability that is assumed to function correctly on the FHIR server being tested.'
    ),
    fixture: many(TestScriptFixture, 'Fixture in the test script - by reference (uri).'),
    profile: many(Reference, 'Reference of the validation profile.'),
    variable: many(TestScriptVariable, 'Placeholder for evaluated elements.'),
    setup: one(TestScriptSetup, 'A series of required setup operations before tests are executed.'),
    test: many(TestScriptTest, 'A test in this script.'),
    teardown: one(TestScriptTeardown, 'A series of required clean up steps.'),
  }),
  { required: ['url', 'name', 'status'] }
);
