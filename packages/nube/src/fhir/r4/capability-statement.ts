// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  boolean,
  canonical,
  code,
  dateTime,
  many,
  markdown,
  one,
  oneOf,
  string,
  unsignedInt,
  uri,
  url,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Reference, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Software that is covered by this capability statement. */
export interface CapabilityStatementSoftware extends BackboneElement {
  /** A name the software is known by. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Version covered by this statement. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Date this version was released. */
  releaseDate?: string;
  /** The id and the extensions of releaseDate. */
  _releaseDate?: Element;
}
/** Software that is covered by this capability statement. */
export const CapabilityStatementSoftware: FhirSchema<CapabilityStatementSoftware> = backbone(
  'CapabilityStatementSoftware',
  'Software that is covered by this capability statement.',
  () => ({
    name: one(string, 'A name the software is known by.'),
    version: one(string, 'Version covered by this statement.'),
    releaseDate: one(dateTime, 'Date this version was released.'),
  }),
  { required: ['name'] }
);

/** If this describes a specific instance. */
export interface CapabilityStatementImplementation extends BackboneElement {
  /** Describes this specific instance. */
  description: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Base URL for the installation. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Organization that manages the data. Refers to: Organization. */
  custodian?: Reference;
}
/** If this describes a specific instance. */
export const CapabilityStatementImplementation: FhirSchema<CapabilityStatementImplementation> = backbone(
  'CapabilityStatementImplementation',
  'If this describes a specific instance.',
  () => ({
    description: one(string, 'Describes this specific instance.'),
    url: one(url, 'Base URL for the installation.'),
    custodian: one(Reference, 'Organization that manages the data. Refers to: Organization.'),
  }),
  { required: ['description'] }
);

/** Information about security of implementation. */
export interface CapabilityStatementRestSecurity extends BackboneElement {
  /** Adds CORS Headers (http://enable-cors.org/). */
  cors?: boolean;
  /** The id and the extensions of cors. */
  _cors?: Element;
  /** Types of security services that are supported/required by the system. */
  service?: CodeableConcept[];
  /** General description of how security works. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
}
/** Information about security of implementation. */
export const CapabilityStatementRestSecurity: FhirSchema<CapabilityStatementRestSecurity> = backbone(
  'CapabilityStatementRestSecurity',
  'Information about security of implementation.',
  () => ({
    cors: one(boolean, 'Adds CORS Headers (http://enable-cors.org/).'),
    service: many(CodeableConcept, 'Types of security services that are supported/required by the system.'),
    description: one(markdown, 'General description of how security works.'),
  })
);

/** What operations are supported? */
export interface CapabilityStatementRestResourceInteraction extends BackboneElement {
  /** Coded identifier of the operation, supported by the system resource. */
  code:
    | 'read'
    | 'vread'
    | 'update'
    | 'patch'
    | 'delete'
    | 'history-instance'
    | 'history-type'
    | 'create'
    | 'search-type';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Anything special about operation behavior. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** What operations are supported? */
export const CapabilityStatementRestResourceInteraction: FhirSchema<CapabilityStatementRestResourceInteraction> =
  backbone(
    'CapabilityStatementRestResourceInteraction',
    'What operations are supported?',
    () => ({
      code: one(
        oneOf(
          'read',
          'vread',
          'update',
          'patch',
          'delete',
          'history-instance',
          'history-type',
          'create',
          'search-type'
        ),
        'Coded identifier of the operation, supported by the system resource.'
      ),
      documentation: one(markdown, 'Anything special about operation behavior.'),
    }),
    { required: ['code'] }
  );

/** Search parameters supported by implementation. */
export interface CapabilityStatementRestResourceSearchParam extends BackboneElement {
  /** Name of search parameter. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Source of definition for parameter. Refers to: SearchParameter. */
  definition?: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
  /** The type of value a search parameter refers to, and how the content is interpreted. */
  type: 'number' | 'date' | 'string' | 'token' | 'reference' | 'composite' | 'quantity' | 'uri' | 'special';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Server-specific usage. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** Search parameters supported by implementation. */
export const CapabilityStatementRestResourceSearchParam: FhirSchema<CapabilityStatementRestResourceSearchParam> =
  backbone(
    'CapabilityStatementRestResourceSearchParam',
    'Search parameters supported by implementation.',
    () => ({
      name: one(string, 'Name of search parameter.'),
      definition: one(canonical, 'Source of definition for parameter. Refers to: SearchParameter.'),
      type: one(
        oneOf('number', 'date', 'string', 'token', 'reference', 'composite', 'quantity', 'uri', 'special'),
        'The type of value a search parameter refers to, and how the content is interpreted.'
      ),
      documentation: one(markdown, 'Server-specific usage.'),
    }),
    { required: ['name', 'type'] }
  );

/** Definition of a resource operation. */
export interface CapabilityStatementRestResourceOperation extends BackboneElement {
  /** Name by which the operation/query is invoked. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The defined operation/query. Refers to: OperationDefinition. */
  definition: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
  /** Specific details about operation behavior. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** Definition of a resource operation. */
export const CapabilityStatementRestResourceOperation: FhirSchema<CapabilityStatementRestResourceOperation> =
  backbone(
    'CapabilityStatementRestResourceOperation',
    'Definition of a resource operation.',
    () => ({
      name: one(string, 'Name by which the operation/query is invoked.'),
      definition: one(canonical, 'The defined operation/query. Refers to: OperationDefinition.'),
      documentation: one(markdown, 'Specific details about operation behavior.'),
    }),
    { required: ['name', 'definition'] }
  );

/** Resource served on the REST interface. */
export interface CapabilityStatementRestResource extends BackboneElement {
  /** A resource type that is supported. */
  type:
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
  /** The id and the extensions of type. */
  _type?: Element;
  /** Base System profile for all uses of resource. Refers to: StructureDefinition. */
  profile?: string;
  /** The id and the extensions of profile. */
  _profile?: Element;
  /** Profiles for use cases supported. Refers to: StructureDefinition. */
  supportedProfile?: string[];
  /** The id and the extensions of supportedProfile. */
  _supportedProfile?: (Element | null)[];
  /** Additional information about the use of the resource type. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** What operations are supported? */
  interaction?: CapabilityStatementRestResourceInteraction[];
  /** This field is set to no-version to specify that the system does not support (server) or use (client) versioning for this resource type. */
  versioning?: 'no-version' | 'versioned' | 'versioned-update';
  /** The id and the extensions of versioning. */
  _versioning?: Element;
  /** Whether vRead can return past versions. */
  readHistory?: boolean;
  /** The id and the extensions of readHistory. */
  _readHistory?: Element;
  /** If update can commit to a new identity. */
  updateCreate?: boolean;
  /** The id and the extensions of updateCreate. */
  _updateCreate?: Element;
  /** If allows/uses conditional create. */
  conditionalCreate?: boolean;
  /** The id and the extensions of conditionalCreate. */
  _conditionalCreate?: Element;
  /** A code that indicates how the server supports conditional read. */
  conditionalRead?: 'not-supported' | 'modified-since' | 'not-match' | 'full-support';
  /** The id and the extensions of conditionalRead. */
  _conditionalRead?: Element;
  /** If allows/uses conditional update. */
  conditionalUpdate?: boolean;
  /** The id and the extensions of conditionalUpdate. */
  _conditionalUpdate?: Element;
  /** A code that indicates how the server supports conditional delete. */
  conditionalDelete?: 'not-supported' | 'single' | 'multiple';
  /** The id and the extensions of conditionalDelete. */
  _conditionalDelete?: Element;
  /** A set of flags that defines how references are supported. */
  referencePolicy?: ('literal' | 'logical' | 'resolves' | 'enforced' | 'local')[];
  /** The id and the extensions of referencePolicy. */
  _referencePolicy?: (Element | null)[];
  /** _include values supported by the server. */
  searchInclude?: string[];
  /** The id and the extensions of searchInclude. */
  _searchInclude?: (Element | null)[];
  /** _revinclude values supported by the server. */
  searchRevInclude?: string[];
  /** The id and the extensions of searchRevInclude. */
  _searchRevInclude?: (Element | null)[];
  /** Search parameters supported by implementation. */
  searchParam?: CapabilityStatementRestResourceSearchParam[];
  /** Definition of a resource operation. */
  operation?: CapabilityStatementRestResourceOperation[];
}
/** Resource served on the REST interface. */
export const CapabilityStatementRestResource: FhirSchema<CapabilityStatementRestResource> = backbone(
  'CapabilityStatementRestResource',
  'Resource served on the REST interface.',
  () => ({
    type: one(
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
      'A resource type that is supported.'
    ),
    profile: one(canonical, 'Base System profile for all uses of resource. Refers to: StructureDefinition.'),
    supportedProfile: many(canonical, 'Profiles for use cases supported. Refers to: StructureDefinition.'),
    documentation: one(markdown, 'Additional information about the use of the resource type.'),
    interaction: many(CapabilityStatementRestResourceInteraction, 'What operations are supported?'),
    versioning: one(
      oneOf('no-version', 'versioned', 'versioned-update'),
      'This field is set to no-version to specify that the system does not support (server) or use (client) versioning for this resource type.'
    ),
    readHistory: one(boolean, 'Whether vRead can return past versions.'),
    updateCreate: one(boolean, 'If update can commit to a new identity.'),
    conditionalCreate: one(boolean, 'If allows/uses conditional create.'),
    conditionalRead: one(
      oneOf('not-supported', 'modified-since', 'not-match', 'full-support'),
      'A code that indicates how the server supports conditional read.'
    ),
    conditionalUpdate: one(boolean, 'If allows/uses conditional update.'),
    conditionalDelete: one(
      oneOf('not-supported', 'single', 'multiple'),
      'A code that indicates how the server supports conditional delete.'
    ),
    referencePolicy: many(
      oneOf('literal', 'logical', 'resolves', 'enforced', 'local'),
      'A set of flags that defines how references are supported.'
    ),
    searchInclude: many(string, '_include values supported by the server.'),
    searchRevInclude: many(string, '_revinclude values supported by the server.'),
    searchParam: many(
      CapabilityStatementRestResourceSearchParam,
      'Search parameters supported by implementation.'
    ),
    operation: many(CapabilityStatementRestResourceOperation, 'Definition of a resource operation.'),
  }),
  { required: ['type'] }
);

/** What operations are supported? */
export interface CapabilityStatementRestInteraction extends BackboneElement {
  /** A coded identifier of the operation, supported by the system. */
  code: 'transaction' | 'batch' | 'search-system' | 'history-system';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Anything special about operation behavior. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
}
/** What operations are supported? */
export const CapabilityStatementRestInteraction: FhirSchema<CapabilityStatementRestInteraction> = backbone(
  'CapabilityStatementRestInteraction',
  'What operations are supported?',
  () => ({
    code: one(
      oneOf('transaction', 'batch', 'search-system', 'history-system'),
      'A coded identifier of the operation, supported by the system.'
    ),
    documentation: one(markdown, 'Anything special about operation behavior.'),
  }),
  { required: ['code'] }
);

/** If the endpoint is a RESTful one. */
export interface CapabilityStatementRest extends BackboneElement {
  /** Identifies whether this portion of the statement is describing the ability to initiate or receive restful operations. */
  mode: 'client' | 'server';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** General description of implementation. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** Information about security of implementation. */
  security?: CapabilityStatementRestSecurity;
  /** Resource served on the REST interface. */
  resource?: CapabilityStatementRestResource[];
  /** What operations are supported? */
  interaction?: CapabilityStatementRestInteraction[];
  /** Search parameters for searching all resources. */
  searchParam?: CapabilityStatementRestResourceSearchParam[];
  /** Definition of a system level operation. */
  operation?: CapabilityStatementRestResourceOperation[];
  /** Compartments served/used by system. Refers to: CompartmentDefinition. */
  compartment?: string[];
  /** The id and the extensions of compartment. */
  _compartment?: (Element | null)[];
}
/** If the endpoint is a RESTful one. */
export const CapabilityStatementRest: FhirSchema<CapabilityStatementRest> = backbone(
  'CapabilityStatementRest',
  'If the endpoint is a RESTful one.',
  () => ({
    mode: one(
      oneOf('client', 'server'),
      'Identifies whether this portion of the statement is describing the ability to initiate or receive restful operations.'
    ),
    documentation: one(markdown, 'General description of implementation.'),
    security: one(CapabilityStatementRestSecurity, 'Information about security of implementation.'),
    resource: many(CapabilityStatementRestResource, 'Resource served on the REST interface.'),
    interaction: many(CapabilityStatementRestInteraction, 'What operations are supported?'),
    searchParam: many(
      CapabilityStatementRestResourceSearchParam,
      'Search parameters for searching all resources.'
    ),
    operation: many(CapabilityStatementRestResourceOperation, 'Definition of a system level operation.'),
    compartment: many(canonical, 'Compartments served/used by system. Refers to: CompartmentDefinition.'),
  }),
  { required: ['mode'] }
);

/** Where messages should be sent. */
export interface CapabilityStatementMessagingEndpoint extends BackboneElement {
  /** A list of the messaging transport protocol(s) identifiers, supported by this endpoint. */
  protocol: Coding;
  /** Network address or identifier of the end-point. */
  address: string;
  /** The id and the extensions of address. */
  _address?: Element;
}
/** Where messages should be sent. */
export const CapabilityStatementMessagingEndpoint: FhirSchema<CapabilityStatementMessagingEndpoint> =
  backbone(
    'CapabilityStatementMessagingEndpoint',
    'Where messages should be sent.',
    () => ({
      protocol: one(
        Coding,
        'A list of the messaging transport protocol(s) identifiers, supported by this endpoint.'
      ),
      address: one(url, 'Network address or identifier of the end-point.'),
    }),
    { required: ['protocol', 'address'] }
  );

/** Messages supported by this system. */
export interface CapabilityStatementMessagingSupportedMessage extends BackboneElement {
  /** The mode of this event declaration - whether application is sender or receiver. */
  mode: 'sender' | 'receiver';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Message supported by this system. Refers to: MessageDefinition. */
  definition: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
}
/** Messages supported by this system. */
export const CapabilityStatementMessagingSupportedMessage: FhirSchema<CapabilityStatementMessagingSupportedMessage> =
  backbone(
    'CapabilityStatementMessagingSupportedMessage',
    'Messages supported by this system.',
    () => ({
      mode: one(
        oneOf('sender', 'receiver'),
        'The mode of this event declaration - whether application is sender or receiver.'
      ),
      definition: one(canonical, 'Message supported by this system. Refers to: MessageDefinition.'),
    }),
    { required: ['mode', 'definition'] }
  );

/** If messaging is supported. */
export interface CapabilityStatementMessaging extends BackboneElement {
  /** Where messages should be sent. */
  endpoint?: CapabilityStatementMessagingEndpoint[];
  /** Reliable Message Cache Length (min). */
  reliableCache?: number;
  /** The id and the extensions of reliableCache. */
  _reliableCache?: Element;
  /** Messaging interface behavior details. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** Messages supported by this system. */
  supportedMessage?: CapabilityStatementMessagingSupportedMessage[];
}
/** If messaging is supported. */
export const CapabilityStatementMessaging: FhirSchema<CapabilityStatementMessaging> = backbone(
  'CapabilityStatementMessaging',
  'If messaging is supported.',
  () => ({
    endpoint: many(CapabilityStatementMessagingEndpoint, 'Where messages should be sent.'),
    reliableCache: one(unsignedInt, 'Reliable Message Cache Length (min).'),
    documentation: one(markdown, 'Messaging interface behavior details.'),
    supportedMessage: many(
      CapabilityStatementMessagingSupportedMessage,
      'Messages supported by this system.'
    ),
  })
);

/** Document definition. */
export interface CapabilityStatementDocument extends BackboneElement {
  /** Mode of this document declaration - whether an application is a producer or consumer. */
  mode: 'producer' | 'consumer';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Description of document support. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** Constraint on the resources used in the document. Refers to: StructureDefinition. */
  profile: string;
  /** The id and the extensions of profile. */
  _profile?: Element;
}
/** Document definition. */
export const CapabilityStatementDocument: FhirSchema<CapabilityStatementDocument> = backbone(
  'CapabilityStatementDocument',
  'Document definition.',
  () => ({
    mode: one(
      oneOf('producer', 'consumer'),
      'Mode of this document declaration - whether an application is a producer or consumer.'
    ),
    documentation: one(markdown, 'Description of document support.'),
    profile: one(
      canonical,
      'Constraint on the resources used in the document. Refers to: StructureDefinition.'
    ),
  }),
  { required: ['mode', 'profile'] }
);

/** A Capability Statement documents a set of capabilities (behaviors) of a FHIR Server for a particular version of FHIR that may be used as a statement of actual server functionality or a statement of required or desired server implementation. */
export interface CapabilityStatement extends DomainResource {
  /** Which resource it is. */
  resourceType: 'CapabilityStatement';
  /** Canonical identifier for this capability statement, represented as a URI (globally unique). */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Business version of the capability statement. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this capability statement (computer friendly). */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this capability statement (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this capability statement. */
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
  /** Natural language description of the capability statement. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for capability statement (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Why this capability statement is defined. */
  purpose?: string;
  /** The id and the extensions of purpose. */
  _purpose?: Element;
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** The way that this statement is intended to be used, to describe an actual running instance of software, a particular product (kind, not instance of software) or a class of implementation (e.g. a desired purchase). */
  kind: 'instance' | 'capability' | 'requirements';
  /** The id and the extensions of kind. */
  _kind?: Element;
  /** Canonical URL of another capability statement this implements. Refers to: CapabilityStatement. */
  instantiates?: string[];
  /** The id and the extensions of instantiates. */
  _instantiates?: (Element | null)[];
  /** Canonical URL of another capability statement this adds to. Refers to: CapabilityStatement. */
  imports?: string[];
  /** The id and the extensions of imports. */
  _imports?: (Element | null)[];
  /** Software that is covered by this capability statement. */
  software?: CapabilityStatementSoftware;
  /** If this describes a specific instance. */
  implementation?: CapabilityStatementImplementation;
  /** FHIR Version the system supports. */
  fhirVersion:
    | '0.01'
    | '0.05'
    | '0.06'
    | '0.11'
    | '0.0.80'
    | '0.0.81'
    | '0.0.82'
    | '0.4.0'
    | '0.5.0'
    | '1.0.0'
    | '1.0.1'
    | '1.0.2'
    | '1.1.0'
    | '1.4.0'
    | '1.6.0'
    | '1.8.0'
    | '3.0.0'
    | '3.0.1'
    | '3.3.0'
    | '3.5.0'
    | '4.0.0'
    | '4.0.1';
  /** The id and the extensions of fhirVersion. */
  _fhirVersion?: Element;
  /** A list of the formats supported by this implementation using their content types. */
  format: string[];
  /** The id and the extensions of format. */
  _format?: (Element | null)[];
  /** Patch formats supported. */
  patchFormat?: string[];
  /** The id and the extensions of patchFormat. */
  _patchFormat?: (Element | null)[];
  /** Implementation guides supported. Refers to: ImplementationGuide. */
  implementationGuide?: string[];
  /** The id and the extensions of implementationGuide. */
  _implementationGuide?: (Element | null)[];
  /** If the endpoint is a RESTful one. */
  rest?: CapabilityStatementRest[];
  /** If messaging is supported. */
  messaging?: CapabilityStatementMessaging[];
  /** Document definition. */
  document?: CapabilityStatementDocument[];
}
/** A Capability Statement documents a set of capabilities (behaviors) of a FHIR Server for a particular version of FHIR that may be used as a statement of actual server functionality or a statement of required or desired server implementation. */
export const CapabilityStatement: FhirSchema<CapabilityStatement> = domainResource(
  'CapabilityStatement',
  'A Capability Statement documents a set of capabilities (behaviors) of a FHIR Server for a particular version of FHIR that may be used as a statement of actual server functionality or a statement of required or desired server implementation.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this capability statement, represented as a URI (globally unique).'
    ),
    version: one(string, 'Business version of the capability statement.'),
    name: one(string, 'Name for this capability statement (computer friendly).'),
    title: one(string, 'Name for this capability statement (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this capability statement.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the capability statement.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for capability statement (if applicable).'),
    purpose: one(markdown, 'Why this capability statement is defined.'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    kind: one(
      oneOf('instance', 'capability', 'requirements'),
      'The way that this statement is intended to be used, to describe an actual running instance of software, a particular product (kind, not instance of software) or a class of implementation (e.g. a desired purchase).'
    ),
    instantiates: many(
      canonical,
      'Canonical URL of another capability statement this implements. Refers to: CapabilityStatement.'
    ),
    imports: many(
      canonical,
      'Canonical URL of another capability statement this adds to. Refers to: CapabilityStatement.'
    ),
    software: one(CapabilityStatementSoftware, 'Software that is covered by this capability statement.'),
    implementation: one(CapabilityStatementImplementation, 'If this describes a specific instance.'),
    fhirVersion: one(
      oneOf(
        '0.01',
        '0.05',
        '0.06',
        '0.11',
        '0.0.80',
        '0.0.81',
        '0.0.82',
        '0.4.0',
        '0.5.0',
        '1.0.0',
        '1.0.1',
        '1.0.2',
        '1.1.0',
        '1.4.0',
        '1.6.0',
        '1.8.0',
        '3.0.0',
        '3.0.1',
        '3.3.0',
        '3.5.0',
        '4.0.0',
        '4.0.1'
      ),
      'FHIR Version the system supports.'
    ),
    format: many(code, 'A list of the formats supported by this implementation using their content types.'),
    patchFormat: many(code, 'Patch formats supported.'),
    implementationGuide: many(canonical, 'Implementation guides supported. Refers to: ImplementationGuide.'),
    rest: many(CapabilityStatementRest, 'If the endpoint is a RESTful one.'),
    messaging: many(CapabilityStatementMessaging, 'If messaging is supported.'),
    document: many(CapabilityStatementDocument, 'Document definition.'),
  }),
  { required: ['status', 'date', 'kind', 'fhirVersion', 'format'] }
);
