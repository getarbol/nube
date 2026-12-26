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
  itself,
  many,
  markdown,
  one,
  oneOf,
  string,
  uri,
  url,
} from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, ContactDetail, Reference, UsageContext } from './datatypes';
import type { BackboneElement } from './extension';

/** Another Implementation guide this depends on. */
export interface ImplementationGuideDependsOn extends BackboneElement {
  /** Identity of the IG that this depends on. Refers to: ImplementationGuide. */
  uri: string;
  /** The id and the extensions of uri. */
  _uri?: Element;
  /** NPM Package name for IG this depends on. */
  packageId?: string;
  /** The id and the extensions of packageId. */
  _packageId?: Element;
  /** Version of the IG. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
}
/** Another Implementation guide this depends on. */
export const ImplementationGuideDependsOn: FhirSchema<ImplementationGuideDependsOn> = backbone(
  'ImplementationGuideDependsOn',
  'Another Implementation guide this depends on.',
  () => ({
    uri: one(canonical, 'Identity of the IG that this depends on. Refers to: ImplementationGuide.'),
    packageId: one(id, 'NPM Package name for IG this depends on.'),
    version: one(string, 'Version of the IG.'),
  }),
  { required: ['uri'] }
);

/** Profiles that apply globally. */
export interface ImplementationGuideGlobal extends BackboneElement {
  /** Type this profile applies to. */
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
  /** Profile that all resources must conform to. Refers to: StructureDefinition. */
  profile: string;
  /** The id and the extensions of profile. */
  _profile?: Element;
}
/** Profiles that apply globally. */
export const ImplementationGuideGlobal: FhirSchema<ImplementationGuideGlobal> = backbone(
  'ImplementationGuideGlobal',
  'Profiles that apply globally.',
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
      'Type this profile applies to.'
    ),
    profile: one(canonical, 'Profile that all resources must conform to. Refers to: StructureDefinition.'),
  }),
  { required: ['type', 'profile'] }
);

/** Grouping used to present related resources in the IG. */
export interface ImplementationGuideDefinitionGrouping extends BackboneElement {
  /** Descriptive name for the package. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Human readable text describing the package. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
}
/** Grouping used to present related resources in the IG. */
export const ImplementationGuideDefinitionGrouping: FhirSchema<ImplementationGuideDefinitionGrouping> =
  backbone(
    'ImplementationGuideDefinitionGrouping',
    'Grouping used to present related resources in the IG.',
    () => ({
      name: one(string, 'Descriptive name for the package.'),
      description: one(string, 'Human readable text describing the package.'),
    }),
    { required: ['name'] }
  );

/** Resource in the implementation guide. */
export interface ImplementationGuideDefinitionResource extends BackboneElement {
  /** Location of the resource. */
  reference: Reference;
  /** Versions this applies to (if different to IG). */
  fhirVersion?: (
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
    | '4.0.1'
  )[];
  /** The id and the extensions of fhirVersion. */
  _fhirVersion?: (Element | null)[];
  /** Human Name for the resource. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Reason why included in guide. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Is an example/What is this an example of? Refers to: StructureDefinition. */
  exampleBoolean?: boolean;
  /** The id and the extensions of exampleBoolean. */
  _exampleBoolean?: Element;
  /** Is an example/What is this an example of? Refers to: StructureDefinition. */
  exampleCanonical?: string;
  /** The id and the extensions of exampleCanonical. */
  _exampleCanonical?: Element;
  /** Grouping this is part of. */
  groupingId?: string;
  /** The id and the extensions of groupingId. */
  _groupingId?: Element;
}
/** Resource in the implementation guide. */
export const ImplementationGuideDefinitionResource: FhirSchema<ImplementationGuideDefinitionResource> =
  backbone(
    'ImplementationGuideDefinitionResource',
    'Resource in the implementation guide.',
    () => ({
      reference: one(Reference, 'Location of the resource.'),
      fhirVersion: many(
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
        'Versions this applies to (if different to IG).'
      ),
      name: one(string, 'Human Name for the resource.'),
      description: one(string, 'Reason why included in guide.'),
      exampleBoolean: one(
        boolean,
        'Is an example/What is this an example of? Refers to: StructureDefinition.'
      ),
      exampleCanonical: one(
        canonical,
        'Is an example/What is this an example of? Refers to: StructureDefinition.'
      ),
      groupingId: one(id, 'Grouping this is part of.'),
    }),
    { required: ['reference'], choices: { 'example[x]': ['exampleBoolean', 'exampleCanonical'] } }
  );

/** Page/Section in the Guide. */
export interface ImplementationGuideDefinitionPage extends BackboneElement {
  /** Where to find that page. Refers to: Binary. */
  nameUrl?: string;
  /** The id and the extensions of nameUrl. */
  _nameUrl?: Element;
  /** Where to find that page. Refers to: Binary. */
  nameReference?: Reference;
  /** Short title shown for navigational assistance. */
  title: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** A code that indicates how the page is generated. */
  generation: 'html' | 'markdown' | 'xml' | 'generated';
  /** The id and the extensions of generation. */
  _generation?: Element;
  /** Nested Pages / Sections. */
  page?: ImplementationGuideDefinitionPage[];
}
/** Page/Section in the Guide. */
export const ImplementationGuideDefinitionPage: FhirSchema<ImplementationGuideDefinitionPage> = backbone(
  'ImplementationGuideDefinitionPage',
  'Page/Section in the Guide.',
  () => ({
    nameUrl: one(url, 'Where to find that page. Refers to: Binary.'),
    nameReference: one(Reference, 'Where to find that page. Refers to: Binary.'),
    title: one(string, 'Short title shown for navigational assistance.'),
    generation: one(
      oneOf('html', 'markdown', 'xml', 'generated'),
      'A code that indicates how the page is generated.'
    ),
    page: many(itself('ImplementationGuideDefinitionPage'), 'Nested Pages / Sections.'),
  }),
  {
    required: ['title', 'generation'],
    requiredChoices: { 'name[x]': ['nameUrl', 'nameReference'] },
  }
);

/** Defines how IG is built by tools. */
export interface ImplementationGuideDefinitionParameter extends BackboneElement {
  /** apply | path-resource | path-pages | path-tx-cache | expansion-parameter | rule-broken-links | generate-xml | generate-json | generate-turtle | html-template. */
  code:
    | 'apply'
    | 'path-resource'
    | 'path-pages'
    | 'path-tx-cache'
    | 'expansion-parameter'
    | 'rule-broken-links'
    | 'generate-xml'
    | 'generate-json'
    | 'generate-turtle'
    | 'html-template';
  /** The id and the extensions of code. */
  _code?: Element;
  /** Value for named type. */
  value: string;
  /** The id and the extensions of value. */
  _value?: Element;
}
/** Defines how IG is built by tools. */
export const ImplementationGuideDefinitionParameter: FhirSchema<ImplementationGuideDefinitionParameter> =
  backbone(
    'ImplementationGuideDefinitionParameter',
    'Defines how IG is built by tools.',
    () => ({
      code: one(
        oneOf(
          'apply',
          'path-resource',
          'path-pages',
          'path-tx-cache',
          'expansion-parameter',
          'rule-broken-links',
          'generate-xml',
          'generate-json',
          'generate-turtle',
          'html-template'
        ),
        'apply | path-resource | path-pages | path-tx-cache | expansion-parameter | rule-broken-links | generate-xml | generate-json | generate-turtle | html-template.'
      ),
      value: one(string, 'Value for named type.'),
    }),
    { required: ['code', 'value'] }
  );

/** A template for building resources. */
export interface ImplementationGuideDefinitionTemplate extends BackboneElement {
  /** Type of template specified. */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** The source location for the template. */
  source: string;
  /** The id and the extensions of source. */
  _source?: Element;
  /** The scope in which the template applies. */
  scope?: string;
  /** The id and the extensions of scope. */
  _scope?: Element;
}
/** A template for building resources. */
export const ImplementationGuideDefinitionTemplate: FhirSchema<ImplementationGuideDefinitionTemplate> =
  backbone(
    'ImplementationGuideDefinitionTemplate',
    'A template for building resources.',
    () => ({
      code: one(code, 'Type of template specified.'),
      source: one(string, 'The source location for the template.'),
      scope: one(string, 'The scope in which the template applies.'),
    }),
    { required: ['code', 'source'] }
  );

/** Information needed to build the IG. */
export interface ImplementationGuideDefinition extends BackboneElement {
  /** Grouping used to present related resources in the IG. */
  grouping?: ImplementationGuideDefinitionGrouping[];
  /** Resource in the implementation guide. */
  resource: ImplementationGuideDefinitionResource[];
  /** Page/Section in the Guide. */
  page?: ImplementationGuideDefinitionPage;
  /** Defines how IG is built by tools. */
  parameter?: ImplementationGuideDefinitionParameter[];
  /** A template for building resources. */
  template?: ImplementationGuideDefinitionTemplate[];
}
/** Information needed to build the IG. */
export const ImplementationGuideDefinition: FhirSchema<ImplementationGuideDefinition> = backbone(
  'ImplementationGuideDefinition',
  'Information needed to build the IG.',
  () => ({
    grouping: many(
      ImplementationGuideDefinitionGrouping,
      'Grouping used to present related resources in the IG.'
    ),
    resource: many(ImplementationGuideDefinitionResource, 'Resource in the implementation guide.'),
    page: one(ImplementationGuideDefinitionPage, 'Page/Section in the Guide.'),
    parameter: many(ImplementationGuideDefinitionParameter, 'Defines how IG is built by tools.'),
    template: many(ImplementationGuideDefinitionTemplate, 'A template for building resources.'),
  }),
  { required: ['resource'] }
);

/** Resource in the implementation guide. */
export interface ImplementationGuideManifestResource extends BackboneElement {
  /** Location of the resource. */
  reference: Reference;
  /** Is an example/What is this an example of? Refers to: StructureDefinition. */
  exampleBoolean?: boolean;
  /** The id and the extensions of exampleBoolean. */
  _exampleBoolean?: Element;
  /** Is an example/What is this an example of? Refers to: StructureDefinition. */
  exampleCanonical?: string;
  /** The id and the extensions of exampleCanonical. */
  _exampleCanonical?: Element;
  /** Relative path for page in IG. */
  relativePath?: string;
  /** The id and the extensions of relativePath. */
  _relativePath?: Element;
}
/** Resource in the implementation guide. */
export const ImplementationGuideManifestResource: FhirSchema<ImplementationGuideManifestResource> = backbone(
  'ImplementationGuideManifestResource',
  'Resource in the implementation guide.',
  () => ({
    reference: one(Reference, 'Location of the resource.'),
    exampleBoolean: one(boolean, 'Is an example/What is this an example of? Refers to: StructureDefinition.'),
    exampleCanonical: one(
      canonical,
      'Is an example/What is this an example of? Refers to: StructureDefinition.'
    ),
    relativePath: one(url, 'Relative path for page in IG.'),
  }),
  { required: ['reference'], choices: { 'example[x]': ['exampleBoolean', 'exampleCanonical'] } }
);

/** HTML page within the parent IG. */
export interface ImplementationGuideManifestPage extends BackboneElement {
  /** HTML page name. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Title of the page, for references. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Anchor available on the page. */
  anchor?: string[];
  /** The id and the extensions of anchor. */
  _anchor?: (Element | null)[];
}
/** HTML page within the parent IG. */
export const ImplementationGuideManifestPage: FhirSchema<ImplementationGuideManifestPage> = backbone(
  'ImplementationGuideManifestPage',
  'HTML page within the parent IG.',
  () => ({
    name: one(string, 'HTML page name.'),
    title: one(string, 'Title of the page, for references.'),
    anchor: many(string, 'Anchor available on the page.'),
  }),
  { required: ['name'] }
);

/** Information about an assembled IG. */
export interface ImplementationGuideManifest extends BackboneElement {
  /** Location of rendered implementation guide. */
  rendering?: string;
  /** The id and the extensions of rendering. */
  _rendering?: Element;
  /** Resource in the implementation guide. */
  resource: ImplementationGuideManifestResource[];
  /** HTML page within the parent IG. */
  page?: ImplementationGuideManifestPage[];
  /** Image within the IG. */
  image?: string[];
  /** The id and the extensions of image. */
  _image?: (Element | null)[];
  /** Additional linkable file in IG. */
  other?: string[];
  /** The id and the extensions of other. */
  _other?: (Element | null)[];
}
/** Information about an assembled IG. */
export const ImplementationGuideManifest: FhirSchema<ImplementationGuideManifest> = backbone(
  'ImplementationGuideManifest',
  'Information about an assembled IG.',
  () => ({
    rendering: one(url, 'Location of rendered implementation guide.'),
    resource: many(ImplementationGuideManifestResource, 'Resource in the implementation guide.'),
    page: many(ImplementationGuideManifestPage, 'HTML page within the parent IG.'),
    image: many(string, 'Image within the IG.'),
    other: many(string, 'Additional linkable file in IG.'),
  }),
  { required: ['resource'] }
);

/** A set of rules of how a particular interoperability or standards problem is solved - typically through the use of FHIR resources. */
export interface ImplementationGuide extends DomainResource {
  /** Which resource it is. */
  resourceType: 'ImplementationGuide';
  /** Canonical identifier for this implementation guide, represented as a URI (globally unique). */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Business version of the implementation guide. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Name for this implementation guide (computer friendly). */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name for this implementation guide (human friendly). */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** The status of this implementation guide. */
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
  /** Natural language description of the implementation guide. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The context that the content is intended to support. */
  useContext?: UsageContext[];
  /** Intended jurisdiction for implementation guide (if applicable). */
  jurisdiction?: CodeableConcept[];
  /** Use and/or publishing restrictions. */
  copyright?: string;
  /** The id and the extensions of copyright. */
  _copyright?: Element;
  /** NPM Package name for IG. */
  packageId: string;
  /** The id and the extensions of packageId. */
  _packageId?: Element;
  /** SPDX license code for this IG (or not-open-source). */
  license?: string;
  /** The id and the extensions of license. */
  _license?: Element;
  /** FHIR Version(s) this Implementation Guide targets. */
  fhirVersion: (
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
    | '4.0.1'
  )[];
  /** The id and the extensions of fhirVersion. */
  _fhirVersion?: (Element | null)[];
  /** Another Implementation guide this depends on. */
  dependsOn?: ImplementationGuideDependsOn[];
  /** Profiles that apply globally. */
  global?: ImplementationGuideGlobal[];
  /** Information needed to build the IG. */
  definition?: ImplementationGuideDefinition;
  /** Information about an assembled IG. */
  manifest?: ImplementationGuideManifest;
}
/** A set of rules of how a particular interoperability or standards problem is solved - typically through the use of FHIR resources. */
export const ImplementationGuide: FhirSchema<ImplementationGuide> = domainResource(
  'ImplementationGuide',
  'A set of rules of how a particular interoperability or standards problem is solved - typically through the use of FHIR resources.',
  () => ({
    url: one(
      uri,
      'Canonical identifier for this implementation guide, represented as a URI (globally unique).'
    ),
    version: one(string, 'Business version of the implementation guide.'),
    name: one(string, 'Name for this implementation guide (computer friendly).'),
    title: one(string, 'Name for this implementation guide (human friendly).'),
    status: one(oneOf('draft', 'active', 'retired', 'unknown'), 'The status of this implementation guide.'),
    experimental: one(boolean, 'For testing purposes, not real usage.'),
    date: one(dateTime, 'Date last changed.'),
    publisher: one(string, 'Name of the publisher (organization or individual).'),
    contact: many(ContactDetail, 'Contact details for the publisher.'),
    description: one(markdown, 'Natural language description of the implementation guide.'),
    useContext: many(UsageContext, 'The context that the content is intended to support.'),
    jurisdiction: many(CodeableConcept, 'Intended jurisdiction for implementation guide (if applicable).'),
    copyright: one(markdown, 'Use and/or publishing restrictions.'),
    packageId: one(id, 'NPM Package name for IG.'),
    license: one(code, 'SPDX license code for this IG (or not-open-source).'),
    fhirVersion: many(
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
      'FHIR Version(s) this Implementation Guide targets.'
    ),
    dependsOn: many(ImplementationGuideDependsOn, 'Another Implementation guide this depends on.'),
    global: many(ImplementationGuideGlobal, 'Profiles that apply globally.'),
    definition: one(ImplementationGuideDefinition, 'Information needed to build the IG.'),
    manifest: one(ImplementationGuideManifest, 'Information about an assembled IG.'),
  }),
  { required: ['url', 'name', 'status', 'packageId', 'fhirVersion'] }
);
