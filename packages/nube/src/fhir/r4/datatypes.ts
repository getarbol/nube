// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { assigner } from '../assigner';
import { backbone, element } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import {
  base64Binary,
  boolean,
  canonical,
  code,
  date,
  dateTime,
  decimal,
  id,
  instant,
  integer,
  many,
  markdown,
  oid,
  one,
  oneOf,
  positiveInt,
  string,
  time,
  unsignedInt,
  uri,
  url,
  uuid,
  xhtml,
} from '../fields';
import type { BackboneElement, BaseElement } from './extension';

/** A time period defined by a start and end date and optionally time. */
export interface Period extends BaseElement {
  /** Starting time with inclusive boundary. */
  start?: string;
  /** The id and the extensions of start. */
  _start?: Element;
  /** End time with inclusive boundary, if not ongoing. */
  end?: string;
  /** The id and the extensions of end. */
  _end?: Element;
}
/** A time period defined by a start and end date and optionally time. */
export const Period: FhirSchema<Period> = element(
  'Period',
  'A time period defined by a start and end date and optionally time.',
  () => ({
    start: one(dateTime, 'Starting time with inclusive boundary.'),
    end: one(dateTime, 'End time with inclusive boundary, if not ongoing.'),
  })
);

/** An address expressed using postal conventions (as opposed to GPS or other location definition formats). */
export interface Address extends BaseElement {
  /** The purpose of this address. */
  use?: 'home' | 'work' | 'temp' | 'old' | 'billing';
  /** The id and the extensions of use. */
  _use?: Element;
  /** Distinguishes between physical addresses (those you can visit) and mailing addresses (e.g. PO Boxes and care-of addresses). */
  type?: 'postal' | 'physical' | 'both';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Text representation of the address. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Street name, number, direction & P.O. Box etc. */
  line?: string[];
  /** The id and the extensions of line. */
  _line?: (Element | null)[];
  /** Name of city, town etc. */
  city?: string;
  /** The id and the extensions of city. */
  _city?: Element;
  /** District name (aka county). */
  district?: string;
  /** The id and the extensions of district. */
  _district?: Element;
  /** Sub-unit of country (abbreviations ok). */
  state?: string;
  /** The id and the extensions of state. */
  _state?: Element;
  /** Postal code for area. */
  postalCode?: string;
  /** The id and the extensions of postalCode. */
  _postalCode?: Element;
  /** Country (e.g. can be ISO 3166 2 or 3 letter code). */
  country?: string;
  /** The id and the extensions of country. */
  _country?: Element;
  /** Time period when address was/is in use. */
  period?: Period;
}
/** An address expressed using postal conventions (as opposed to GPS or other location definition formats). */
export const Address: FhirSchema<Address> = element(
  'Address',
  'An address expressed using postal conventions (as opposed to GPS or other location definition formats).',
  () => ({
    use: one(oneOf('home', 'work', 'temp', 'old', 'billing'), 'The purpose of this address.'),
    type: one(
      oneOf('postal', 'physical', 'both'),
      'Distinguishes between physical addresses (those you can visit) and mailing addresses (e.g. PO Boxes and care-of addresses).'
    ),
    text: one(string, 'Text representation of the address.'),
    line: many(string, 'Street name, number, direction & P.O. Box etc.'),
    city: one(string, 'Name of city, town etc.'),
    district: one(string, 'District name (aka county).'),
    state: one(string, 'Sub-unit of country (abbreviations ok).'),
    postalCode: one(string, 'Postal code for area.'),
    country: one(string, 'Country (e.g. can be ISO 3166 2 or 3 letter code).'),
    period: one(Period, 'Time period when address was/is in use.'),
  })
);

/** A reference to a code defined by a terminology system. */
export interface Coding extends BaseElement {
  /** Identity of the terminology system. */
  system?: string;
  /** The id and the extensions of system. */
  _system?: Element;
  /** Version of the system - if relevant. */
  version?: string;
  /** The id and the extensions of version. */
  _version?: Element;
  /** Symbol in syntax defined by the system. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Representation defined by the system. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** If this coding was chosen directly by the user. */
  userSelected?: boolean;
  /** The id and the extensions of userSelected. */
  _userSelected?: Element;
}
/** A reference to a code defined by a terminology system. */
export const Coding: FhirSchema<Coding> = element(
  'Coding',
  'A reference to a code defined by a terminology system.',
  () => ({
    system: one(uri, 'Identity of the terminology system.'),
    version: one(string, 'Version of the system - if relevant.'),
    code: one(code, 'Symbol in syntax defined by the system.'),
    display: one(string, 'Representation defined by the system.'),
    userSelected: one(boolean, 'If this coding was chosen directly by the user.'),
  })
);

/** A concept that may be defined by a formal reference to a terminology or ontology or may be provided by text. */
export interface CodeableConcept extends BaseElement {
  /** Code defined by a terminology system. */
  coding?: Coding[];
  /** Plain text representation of the concept. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
}
/** A concept that may be defined by a formal reference to a terminology or ontology or may be provided by text. */
export const CodeableConcept: FhirSchema<CodeableConcept> = element(
  'CodeableConcept',
  'A concept that may be defined by a formal reference to a terminology or ontology or may be provided by text.',
  () => ({
    coding: many(Coding, 'Code defined by a terminology system.'),
    text: one(string, 'Plain text representation of the concept.'),
  })
);

/** An identifier - identifies some entity uniquely and unambiguously. */
export interface Identifier extends BaseElement {
  /** The purpose of this identifier. */
  use?: 'usual' | 'official' | 'temp' | 'secondary' | 'old';
  /** The id and the extensions of use. */
  _use?: Element;
  /** Description of identifier. */
  type?: CodeableConcept;
  /** The namespace for the identifier value. */
  system?: string;
  /** The id and the extensions of system. */
  _system?: Element;
  /** The value that is unique. */
  value?: string;
  /** The id and the extensions of value. */
  _value?: Element;
  /** Time period when id is/was valid for use. */
  period?: Period;
  /** Organization that issued id (may be just text). Refers to: Organization. */
  assigner?: Reference;
}
/** An identifier - identifies some entity uniquely and unambiguously. */
export const Identifier: FhirSchema<Identifier> = element(
  'Identifier',
  'An identifier - identifies some entity uniquely and unambiguously.',
  () => ({
    use: one(oneOf('usual', 'official', 'temp', 'secondary', 'old'), 'The purpose of this identifier.'),
    type: one(CodeableConcept, 'Description of identifier.'),
    system: one(uri, 'The namespace for the identifier value.'),
    value: one(string, 'The value that is unique.'),
    period: one(Period, 'Time period when id is/was valid for use.'),
    assigner: one(assigner, 'Organization that issued id (may be just text). Refers to: Organization.'),
  })
);

/** A reference from one resource to another. */
export interface Reference extends BaseElement {
  /** Literal reference, Relative, internal or absolute URL. */
  reference?: string;
  /** The id and the extensions of reference. */
  _reference?: Element;
  /** Type the reference refers to (e.g. "Patient"). */
  type?: string;
  /** The id and the extensions of type. */
  _type?: Element;
  /** Logical reference, when literal reference is not known. */
  identifier?: Identifier;
  /** Text alternative for the resource. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
}
/** A reference from one resource to another. */
export const Reference: FhirSchema<Reference> = element(
  'Reference',
  'A reference from one resource to another.',
  () => ({
    reference: one(string, 'Literal reference, Relative, internal or absolute URL.'),
    type: one(uri, 'Type the reference refers to (e.g. "Patient").'),
    identifier: one(Identifier, 'Logical reference, when literal reference is not known.'),
    display: one(string, 'Text alternative for the resource.'),
  })
);

/** A text note which also contains information about who made the statement and when. */
export interface Annotation extends BaseElement {
  /** Individual responsible for the annotation. Refers to: Practitioner, Patient, RelatedPerson, Organization. */
  authorReference?: Reference;
  /** Individual responsible for the annotation. Refers to: Practitioner, Patient, RelatedPerson, Organization. */
  authorString?: string;
  /** The id and the extensions of authorString. */
  _authorString?: Element;
  /** When the annotation was made. */
  time?: string;
  /** The id and the extensions of time. */
  _time?: Element;
  /** The annotation - text content (as markdown). */
  text: string;
  /** The id and the extensions of text. */
  _text?: Element;
}
/** A text note which also contains information about who made the statement and when. */
export const Annotation: FhirSchema<Annotation> = element(
  'Annotation',
  'A text note which also contains information about who made the statement and when.',
  () => ({
    authorReference: one(
      Reference,
      'Individual responsible for the annotation. Refers to: Practitioner, Patient, RelatedPerson, Organization.'
    ),
    authorString: one(
      string,
      'Individual responsible for the annotation. Refers to: Practitioner, Patient, RelatedPerson, Organization.'
    ),
    time: one(dateTime, 'When the annotation was made.'),
    text: one(markdown, 'The annotation - text content (as markdown).'),
  }),
  { required: ['text'], choices: { 'author[x]': ['authorReference', 'authorString'] } }
);

/** For referring to data content defined in other formats. */
export interface Attachment extends BaseElement {
  /** Mime type of the content, with charset etc. */
  contentType?: string;
  /** The id and the extensions of contentType. */
  _contentType?: Element;
  /** Human language of the content (BCP-47). */
  language?: string;
  /** The id and the extensions of language. */
  _language?: Element;
  /** Data inline, base64ed. */
  data?: string;
  /** The id and the extensions of data. */
  _data?: Element;
  /** Uri where the data can be found. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Number of bytes of content (if url provided). */
  size?: number;
  /** The id and the extensions of size. */
  _size?: Element;
  /** Hash of the data (sha-1, base64ed). */
  hash?: string;
  /** The id and the extensions of hash. */
  _hash?: Element;
  /** Label to display in place of the data. */
  title?: string;
  /** The id and the extensions of title. */
  _title?: Element;
  /** Date attachment was first created. */
  creation?: string;
  /** The id and the extensions of creation. */
  _creation?: Element;
}
/** For referring to data content defined in other formats. */
export const Attachment: FhirSchema<Attachment> = element(
  'Attachment',
  'For referring to data content defined in other formats.',
  () => ({
    contentType: one(code, 'Mime type of the content, with charset etc.'),
    language: one(code, 'Human language of the content (BCP-47).'),
    data: one(base64Binary, 'Data inline, base64ed.'),
    url: one(url, 'Uri where the data can be found.'),
    size: one(unsignedInt, 'Number of bytes of content (if url provided).'),
    hash: one(base64Binary, 'Hash of the data (sha-1, base64ed).'),
    title: one(string, 'Label to display in place of the data.'),
    creation: one(dateTime, 'Date attachment was first created.'),
  })
);

/** Details for all kinds of technology mediated contact points for a person or organization, including telephone, email, etc. */
export interface ContactPoint extends BaseElement {
  /** Telecommunications form for contact point - what communications system is required to make use of the contact. */
  system?: 'phone' | 'fax' | 'email' | 'pager' | 'url' | 'sms' | 'other';
  /** The id and the extensions of system. */
  _system?: Element;
  /** The actual contact point details. */
  value?: string;
  /** The id and the extensions of value. */
  _value?: Element;
  /** Identifies the purpose for the contact point. */
  use?: 'home' | 'work' | 'temp' | 'old' | 'mobile';
  /** The id and the extensions of use. */
  _use?: Element;
  /** Specify preferred order of use (1 = highest). */
  rank?: number;
  /** The id and the extensions of rank. */
  _rank?: Element;
  /** Time period when the contact point was/is in use. */
  period?: Period;
}
/** Details for all kinds of technology mediated contact points for a person or organization, including telephone, email, etc. */
export const ContactPoint: FhirSchema<ContactPoint> = element(
  'ContactPoint',
  'Details for all kinds of technology mediated contact points for a person or organization, including telephone, email, etc.',
  () => ({
    system: one(
      oneOf('phone', 'fax', 'email', 'pager', 'url', 'sms', 'other'),
      'Telecommunications form for contact point - what communications system is required to make use of the contact.'
    ),
    value: one(string, 'The actual contact point details.'),
    use: one(oneOf('home', 'work', 'temp', 'old', 'mobile'), 'Identifies the purpose for the contact point.'),
    rank: one(positiveInt, 'Specify preferred order of use (1 = highest).'),
    period: one(Period, 'Time period when the contact point was/is in use.'),
  })
);

/** Specifies contact information for a person or organization. */
export interface ContactDetail extends BaseElement {
  /** Name of an individual to contact. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Contact details for individual or organization. */
  telecom?: ContactPoint[];
}
/** Specifies contact information for a person or organization. */
export const ContactDetail: FhirSchema<ContactDetail> = element(
  'ContactDetail',
  'Specifies contact information for a person or organization.',
  () => ({
    name: one(string, 'Name of an individual to contact.'),
    telecom: many(ContactPoint, 'Contact details for individual or organization.'),
  })
);

/** A contributor to the content of a knowledge asset, including authors, editors, reviewers, and endorsers. */
export interface Contributor extends BaseElement {
  /** The type of contributor. */
  type: 'author' | 'editor' | 'reviewer' | 'endorser';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Who contributed the content. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Contact details of the contributor. */
  contact?: ContactDetail[];
}
/** A contributor to the content of a knowledge asset, including authors, editors, reviewers, and endorsers. */
export const Contributor: FhirSchema<Contributor> = element(
  'Contributor',
  'A contributor to the content of a knowledge asset, including authors, editors, reviewers, and endorsers.',
  () => ({
    type: one(oneOf('author', 'editor', 'reviewer', 'endorser'), 'The type of contributor.'),
    name: one(string, 'Who contributed the content.'),
    contact: many(ContactDetail, 'Contact details of the contributor.'),
  }),
  { required: ['type', 'name'] }
);

/** A measured amount (or an amount that can potentially be measured). */
export interface Quantity extends BaseElement {
  /** Numerical value (with implicit precision). */
  value?: number;
  /** The id and the extensions of value. */
  _value?: Element;
  /** How the value should be understood and represented - whether the actual value is greater or less than the stated value due to measurement issues; e.g. if the comparator is "<" , then the real value is < stated value. */
  comparator?: '<' | '<=' | '>=' | '>';
  /** The id and the extensions of comparator. */
  _comparator?: Element;
  /** Unit representation. */
  unit?: string;
  /** The id and the extensions of unit. */
  _unit?: Element;
  /** System that defines coded unit form. */
  system?: string;
  /** The id and the extensions of system. */
  _system?: Element;
  /** Coded form of the unit. */
  code?: string;
  /** The id and the extensions of code. */
  _code?: Element;
}
/** A measured amount (or an amount that can potentially be measured). */
export const Quantity: FhirSchema<Quantity> = element(
  'Quantity',
  'A measured amount (or an amount that can potentially be measured).',
  () => ({
    value: one(decimal, 'Numerical value (with implicit precision).'),
    comparator: one(
      oneOf('<', '<=', '>=', '>'),
      'How the value should be understood and represented - whether the actual value is greater or less than the stated value due to measurement issues; e.g. if the comparator is "<" , then the real value is < stated value.'
    ),
    unit: one(string, 'Unit representation.'),
    system: one(uri, 'System that defines coded unit form.'),
    code: one(code, 'Coded form of the unit.'),
  })
);

/** What codes are expected. */
export interface DataRequirementCodeFilter extends BaseElement {
  /** A code-valued attribute to filter on. */
  path?: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** A coded (token) parameter to search on. */
  searchParam?: string;
  /** The id and the extensions of searchParam. */
  _searchParam?: Element;
  /** Valueset for the filter. Refers to: ValueSet. */
  valueSet?: string;
  /** The id and the extensions of valueSet. */
  _valueSet?: Element;
  /** What code is expected. */
  code?: Coding[];
}
/** What codes are expected. */
export const DataRequirementCodeFilter: FhirSchema<DataRequirementCodeFilter> = element(
  'DataRequirementCodeFilter',
  'What codes are expected.',
  () => ({
    path: one(string, 'A code-valued attribute to filter on.'),
    searchParam: one(string, 'A coded (token) parameter to search on.'),
    valueSet: one(canonical, 'Valueset for the filter. Refers to: ValueSet.'),
    code: many(Coding, 'What code is expected.'),
  })
);

/** What dates/date ranges are expected. */
export interface DataRequirementDateFilter extends BaseElement {
  /** A date-valued attribute to filter on. */
  path?: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** A date valued parameter to search on. */
  searchParam?: string;
  /** The id and the extensions of searchParam. */
  _searchParam?: Element;
  /** The value of the filter, as a Period, DateTime, or Duration value. */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** The value of the filter, as a Period, DateTime, or Duration value. */
  valuePeriod?: Period;
  /** The value of the filter, as a Period, DateTime, or Duration value. */
  valueDuration?: Quantity;
}
/** What dates/date ranges are expected. */
export const DataRequirementDateFilter: FhirSchema<DataRequirementDateFilter> = element(
  'DataRequirementDateFilter',
  'What dates/date ranges are expected.',
  () => ({
    path: one(string, 'A date-valued attribute to filter on.'),
    searchParam: one(string, 'A date valued parameter to search on.'),
    valueDateTime: one(dateTime, 'The value of the filter, as a Period, DateTime, or Duration value.'),
    valuePeriod: one(Period, 'The value of the filter, as a Period, DateTime, or Duration value.'),
    valueDuration: one(Quantity, 'The value of the filter, as a Period, DateTime, or Duration value.'),
  }),
  { choices: { 'value[x]': ['valueDateTime', 'valuePeriod', 'valueDuration'] } }
);

/** Order of the results. */
export interface DataRequirementSort extends BaseElement {
  /** The name of the attribute to perform the sort. */
  path: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** The direction of the sort, ascending or descending. */
  direction: 'ascending' | 'descending';
  /** The id and the extensions of direction. */
  _direction?: Element;
}
/** Order of the results. */
export const DataRequirementSort: FhirSchema<DataRequirementSort> = element(
  'DataRequirementSort',
  'Order of the results.',
  () => ({
    path: one(string, 'The name of the attribute to perform the sort.'),
    direction: one(oneOf('ascending', 'descending'), 'The direction of the sort, ascending or descending.'),
  }),
  { required: ['path', 'direction'] }
);

/** Describes a required data item for evaluation in terms of the type of data, and optional code or date-based filters of the data. */
export interface DataRequirement extends BaseElement {
  /** The type of the required data. */
  type:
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
  /** The profile of the required data. Refers to: StructureDefinition. */
  profile?: string[];
  /** The id and the extensions of profile. */
  _profile?: (Element | null)[];
  /** E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group. */
  subjectCodeableConcept?: CodeableConcept;
  /** E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group. */
  subjectReference?: Reference;
  /** Indicates specific structure elements that are referenced by the knowledge module. */
  mustSupport?: string[];
  /** The id and the extensions of mustSupport. */
  _mustSupport?: (Element | null)[];
  /** What codes are expected. */
  codeFilter?: DataRequirementCodeFilter[];
  /** What dates/date ranges are expected. */
  dateFilter?: DataRequirementDateFilter[];
  /** Number of results. */
  limit?: number;
  /** The id and the extensions of limit. */
  _limit?: Element;
  /** Order of the results. */
  sort?: DataRequirementSort[];
}
/** Describes a required data item for evaluation in terms of the type of data, and optional code or date-based filters of the data. */
export const DataRequirement: FhirSchema<DataRequirement> = element(
  'DataRequirement',
  'Describes a required data item for evaluation in terms of the type of data, and optional code or date-based filters of the data.',
  () => ({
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
      'The type of the required data.'
    ),
    profile: many(canonical, 'The profile of the required data. Refers to: StructureDefinition.'),
    subjectCodeableConcept: one(
      CodeableConcept,
      'E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group.'
    ),
    subjectReference: one(
      Reference,
      'E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group.'
    ),
    mustSupport: many(
      string,
      'Indicates specific structure elements that are referenced by the knowledge module.'
    ),
    codeFilter: many(DataRequirementCodeFilter, 'What codes are expected.'),
    dateFilter: many(DataRequirementDateFilter, 'What dates/date ranges are expected.'),
    limit: one(positiveInt, 'Number of results.'),
    sort: many(DataRequirementSort, 'Order of the results.'),
  }),
  { required: ['type'], choices: { 'subject[x]': ['subjectCodeableConcept', 'subjectReference'] } }
);

/** A set of ordered Quantities defined by a low and high limit. */
export interface Range extends BaseElement {
  /** Low limit. */
  low?: Quantity;
  /** High limit. */
  high?: Quantity;
}
/** A set of ordered Quantities defined by a low and high limit. */
export const Range: FhirSchema<Range> = element(
  'Range',
  'A set of ordered Quantities defined by a low and high limit.',
  () => ({
    low: one(Quantity, 'Low limit.'),
    high: one(Quantity, 'High limit.'),
  })
);

/** When the event is to occur. */
export interface TimingRepeat extends BaseElement {
  /** Length/Range of lengths, or (Start and/or end) limits. */
  boundsDuration?: Quantity;
  /** Length/Range of lengths, or (Start and/or end) limits. */
  boundsRange?: Range;
  /** Length/Range of lengths, or (Start and/or end) limits. */
  boundsPeriod?: Period;
  /** Number of times to repeat. */
  count?: number;
  /** The id and the extensions of count. */
  _count?: Element;
  /** Maximum number of times to repeat. */
  countMax?: number;
  /** The id and the extensions of countMax. */
  _countMax?: Element;
  /** How long when it happens. */
  duration?: number;
  /** The id and the extensions of duration. */
  _duration?: Element;
  /** How long when it happens (Max). */
  durationMax?: number;
  /** The id and the extensions of durationMax. */
  _durationMax?: Element;
  /** The units of time for the duration, in UCUM units. */
  durationUnit?: 's' | 'min' | 'h' | 'd' | 'wk' | 'mo' | 'a';
  /** The id and the extensions of durationUnit. */
  _durationUnit?: Element;
  /** Event occurs frequency times per period. */
  frequency?: number;
  /** The id and the extensions of frequency. */
  _frequency?: Element;
  /** Event occurs up to frequencyMax times per period. */
  frequencyMax?: number;
  /** The id and the extensions of frequencyMax. */
  _frequencyMax?: Element;
  /** Event occurs frequency times per period. */
  period?: number;
  /** The id and the extensions of period. */
  _period?: Element;
  /** Upper limit of period (3-4 hours). */
  periodMax?: number;
  /** The id and the extensions of periodMax. */
  _periodMax?: Element;
  /** The units of time for the period in UCUM units. */
  periodUnit?: 's' | 'min' | 'h' | 'd' | 'wk' | 'mo' | 'a';
  /** The id and the extensions of periodUnit. */
  _periodUnit?: Element;
  /** If one or more days of week is provided, then the action happens only on the specified day(s). */
  dayOfWeek?: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[];
  /** The id and the extensions of dayOfWeek. */
  _dayOfWeek?: (Element | null)[];
  /** Time of day for action. */
  timeOfDay?: string[];
  /** The id and the extensions of timeOfDay. */
  _timeOfDay?: (Element | null)[];
  /** Code for time period of occurrence. */
  when?: (
    | 'MORN'
    | 'MORN.early'
    | 'MORN.late'
    | 'NOON'
    | 'AFT'
    | 'AFT.early'
    | 'AFT.late'
    | 'EVE'
    | 'EVE.early'
    | 'EVE.late'
    | 'NIGHT'
    | 'PHS'
    | 'HS'
    | 'WAKE'
    | 'C'
    | 'CM'
    | 'CD'
    | 'CV'
    | 'AC'
    | 'ACM'
    | 'ACD'
    | 'ACV'
    | 'PC'
    | 'PCM'
    | 'PCD'
    | 'PCV'
  )[];
  /** The id and the extensions of when. */
  _when?: (Element | null)[];
  /** Minutes from event (before or after). */
  offset?: number;
  /** The id and the extensions of offset. */
  _offset?: Element;
}
/** When the event is to occur. */
export const TimingRepeat: FhirSchema<TimingRepeat> = element(
  'TimingRepeat',
  'When the event is to occur.',
  () => ({
    boundsDuration: one(Quantity, 'Length/Range of lengths, or (Start and/or end) limits.'),
    boundsRange: one(Range, 'Length/Range of lengths, or (Start and/or end) limits.'),
    boundsPeriod: one(Period, 'Length/Range of lengths, or (Start and/or end) limits.'),
    count: one(positiveInt, 'Number of times to repeat.'),
    countMax: one(positiveInt, 'Maximum number of times to repeat.'),
    duration: one(decimal, 'How long when it happens.'),
    durationMax: one(decimal, 'How long when it happens (Max).'),
    durationUnit: one(
      oneOf('s', 'min', 'h', 'd', 'wk', 'mo', 'a'),
      'The units of time for the duration, in UCUM units.'
    ),
    frequency: one(positiveInt, 'Event occurs frequency times per period.'),
    frequencyMax: one(positiveInt, 'Event occurs up to frequencyMax times per period.'),
    period: one(decimal, 'Event occurs frequency times per period.'),
    periodMax: one(decimal, 'Upper limit of period (3-4 hours).'),
    periodUnit: one(
      oneOf('s', 'min', 'h', 'd', 'wk', 'mo', 'a'),
      'The units of time for the period in UCUM units.'
    ),
    dayOfWeek: many(
      oneOf('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'),
      'If one or more days of week is provided, then the action happens only on the specified day(s).'
    ),
    timeOfDay: many(time, 'Time of day for action.'),
    when: many(
      oneOf(
        'MORN',
        'MORN.early',
        'MORN.late',
        'NOON',
        'AFT',
        'AFT.early',
        'AFT.late',
        'EVE',
        'EVE.early',
        'EVE.late',
        'NIGHT',
        'PHS',
        'HS',
        'WAKE',
        'C',
        'CM',
        'CD',
        'CV',
        'AC',
        'ACM',
        'ACD',
        'ACV',
        'PC',
        'PCM',
        'PCD',
        'PCV'
      ),
      'Code for time period of occurrence.'
    ),
    offset: one(unsignedInt, 'Minutes from event (before or after).'),
  }),
  { choices: { 'bounds[x]': ['boundsDuration', 'boundsRange', 'boundsPeriod'] } }
);

/** Specifies an event that may occur multiple times. */
export interface Timing extends BackboneElement {
  /** When the event occurs. */
  event?: string[];
  /** The id and the extensions of event. */
  _event?: (Element | null)[];
  /** When the event is to occur. */
  repeat?: TimingRepeat;
  /** A code for the timing schedule (or just text in code.text). */
  code?: CodeableConcept;
}
/** Specifies an event that may occur multiple times. */
export const Timing: FhirSchema<Timing> = backbone(
  'Timing',
  'Specifies an event that may occur multiple times.',
  () => ({
    event: many(dateTime, 'When the event occurs.'),
    repeat: one(TimingRepeat, 'When the event is to occur.'),
    code: one(CodeableConcept, 'A code for the timing schedule (or just text in code.text).'),
  })
);

/** A relationship of two Quantity values - expressed as a numerator and a denominator. */
export interface Ratio extends BaseElement {
  /** Numerator value. */
  numerator?: Quantity;
  /** Denominator value. */
  denominator?: Quantity;
}
/** A relationship of two Quantity values - expressed as a numerator and a denominator. */
export const Ratio: FhirSchema<Ratio> = element(
  'Ratio',
  'A relationship of two Quantity values - expressed as a numerator and a denominator.',
  () => ({
    numerator: one(Quantity, 'Numerator value.'),
    denominator: one(Quantity, 'Denominator value.'),
  })
);

/** Amount of medication administered. */
export interface DosageDoseAndRate extends BaseElement {
  /** The kind of dose or rate specified. */
  type?: CodeableConcept;
  /** Amount of medication per dose. */
  doseRange?: Range;
  /** Amount of medication per dose. */
  doseQuantity?: Quantity;
  /** Amount of medication per unit of time. */
  rateRatio?: Ratio;
  /** Amount of medication per unit of time. */
  rateRange?: Range;
  /** Amount of medication per unit of time. */
  rateQuantity?: Quantity;
}
/** Amount of medication administered. */
export const DosageDoseAndRate: FhirSchema<DosageDoseAndRate> = element(
  'DosageDoseAndRate',
  'Amount of medication administered.',
  () => ({
    type: one(CodeableConcept, 'The kind of dose or rate specified.'),
    doseRange: one(Range, 'Amount of medication per dose.'),
    doseQuantity: one(Quantity, 'Amount of medication per dose.'),
    rateRatio: one(Ratio, 'Amount of medication per unit of time.'),
    rateRange: one(Range, 'Amount of medication per unit of time.'),
    rateQuantity: one(Quantity, 'Amount of medication per unit of time.'),
  }),
  {
    choices: {
      'dose[x]': ['doseRange', 'doseQuantity'],
      'rate[x]': ['rateRatio', 'rateRange', 'rateQuantity'],
    },
  }
);

/** Indicates how the medication is/was taken or should be taken by the patient. */
export interface Dosage extends BackboneElement {
  /** The order of the dosage instructions. */
  sequence?: number;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** Free text dosage instructions e.g. SIG. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Supplemental instruction or warnings to the patient - e.g. "with meals", "may cause drowsiness". */
  additionalInstruction?: CodeableConcept[];
  /** Patient or consumer oriented instructions. */
  patientInstruction?: string;
  /** The id and the extensions of patientInstruction. */
  _patientInstruction?: Element;
  /** When medication should be administered. */
  timing?: Timing;
  /** Take "as needed" (for x). */
  asNeededBoolean?: boolean;
  /** The id and the extensions of asNeededBoolean. */
  _asNeededBoolean?: Element;
  /** Take "as needed" (for x). */
  asNeededCodeableConcept?: CodeableConcept;
  /** Body site to administer to. */
  site?: CodeableConcept;
  /** How drug should enter body. */
  route?: CodeableConcept;
  /** Technique for administering medication. */
  method?: CodeableConcept;
  /** Amount of medication administered. */
  doseAndRate?: DosageDoseAndRate[];
  /** Upper limit on medication per unit of time. */
  maxDosePerPeriod?: Ratio;
  /** Upper limit on medication per administration. */
  maxDosePerAdministration?: Quantity;
  /** Upper limit on medication per lifetime of the patient. */
  maxDosePerLifetime?: Quantity;
}
/** Indicates how the medication is/was taken or should be taken by the patient. */
export const Dosage: FhirSchema<Dosage> = backbone(
  'Dosage',
  'Indicates how the medication is/was taken or should be taken by the patient.',
  () => ({
    sequence: one(integer, 'The order of the dosage instructions.'),
    text: one(string, 'Free text dosage instructions e.g. SIG.'),
    additionalInstruction: many(
      CodeableConcept,
      'Supplemental instruction or warnings to the patient - e.g. "with meals", "may cause drowsiness".'
    ),
    patientInstruction: one(string, 'Patient or consumer oriented instructions.'),
    timing: one(Timing, 'When medication should be administered.'),
    asNeededBoolean: one(boolean, 'Take "as needed" (for x).'),
    asNeededCodeableConcept: one(CodeableConcept, 'Take "as needed" (for x).'),
    site: one(CodeableConcept, 'Body site to administer to.'),
    route: one(CodeableConcept, 'How drug should enter body.'),
    method: one(CodeableConcept, 'Technique for administering medication.'),
    doseAndRate: many(DosageDoseAndRate, 'Amount of medication administered.'),
    maxDosePerPeriod: one(Ratio, 'Upper limit on medication per unit of time.'),
    maxDosePerAdministration: one(Quantity, 'Upper limit on medication per administration.'),
    maxDosePerLifetime: one(Quantity, 'Upper limit on medication per lifetime of the patient.'),
  }),
  { choices: { 'asNeeded[x]': ['asNeededBoolean', 'asNeededCodeableConcept'] } }
);

/** A human's name with the ability to identify parts and usage. */
export interface HumanName extends BaseElement {
  /** Identifies the purpose for this name. */
  use?: 'usual' | 'official' | 'temp' | 'nickname' | 'anonymous' | 'old' | 'maiden';
  /** The id and the extensions of use. */
  _use?: Element;
  /** Text representation of the full name. */
  text?: string;
  /** The id and the extensions of text. */
  _text?: Element;
  /** Family name (often called 'Surname'). */
  family?: string;
  /** The id and the extensions of family. */
  _family?: Element;
  /** Given names (not always 'first'). */
  given?: string[];
  /** The id and the extensions of given. */
  _given?: (Element | null)[];
  /** Parts that come before the name. */
  prefix?: string[];
  /** The id and the extensions of prefix. */
  _prefix?: (Element | null)[];
  /** Parts that come after the name. */
  suffix?: string[];
  /** The id and the extensions of suffix. */
  _suffix?: (Element | null)[];
  /** Time period when name was/is in use. */
  period?: Period;
}
/** A human's name with the ability to identify parts and usage. */
export const HumanName: FhirSchema<HumanName> = element(
  'HumanName',
  "A human's name with the ability to identify parts and usage.",
  () => ({
    use: one(
      oneOf('usual', 'official', 'temp', 'nickname', 'anonymous', 'old', 'maiden'),
      'Identifies the purpose for this name.'
    ),
    text: one(string, 'Text representation of the full name.'),
    family: one(string, "Family name (often called 'Surname')."),
    given: many(string, "Given names (not always 'first')."),
    prefix: many(string, 'Parts that come before the name.'),
    suffix: many(string, 'Parts that come after the name.'),
    period: one(Period, 'Time period when name was/is in use.'),
  })
);

/** An amount of economic utility in some recognized currency. */
export interface Money extends BaseElement {
  /** Numerical value (with implicit precision). */
  value?: number;
  /** The id and the extensions of value. */
  _value?: Element;
  /** ISO 4217 Currency Code. */
  currency?: string;
  /** The id and the extensions of currency. */
  _currency?: Element;
}
/** An amount of economic utility in some recognized currency. */
export const Money: FhirSchema<Money> = element(
  'Money',
  'An amount of economic utility in some recognized currency.',
  () => ({
    value: one(decimal, 'Numerical value (with implicit precision).'),
    currency: one(code, 'ISO 4217 Currency Code.'),
  })
);

/** A series of measurements taken by a device, with upper and lower limits. */
export interface SampledData extends BaseElement {
  /** Zero value and units. */
  origin: Quantity;
  /** Number of milliseconds between samples. */
  period: number;
  /** The id and the extensions of period. */
  _period?: Element;
  /** Multiply data by this before adding to origin. */
  factor?: number;
  /** The id and the extensions of factor. */
  _factor?: Element;
  /** Lower limit of detection. */
  lowerLimit?: number;
  /** The id and the extensions of lowerLimit. */
  _lowerLimit?: Element;
  /** Upper limit of detection. */
  upperLimit?: number;
  /** The id and the extensions of upperLimit. */
  _upperLimit?: Element;
  /** Number of sample points at each time point. */
  dimensions: number;
  /** The id and the extensions of dimensions. */
  _dimensions?: Element;
  /** A series of data points which are decimal values separated by a single space (character u20). */
  data?: string;
  /** The id and the extensions of data. */
  _data?: Element;
}
/** A series of measurements taken by a device, with upper and lower limits. */
export const SampledData: FhirSchema<SampledData> = element(
  'SampledData',
  'A series of measurements taken by a device, with upper and lower limits.',
  () => ({
    origin: one(Quantity, 'Zero value and units.'),
    period: one(decimal, 'Number of milliseconds between samples.'),
    factor: one(decimal, 'Multiply data by this before adding to origin.'),
    lowerLimit: one(decimal, 'Lower limit of detection.'),
    upperLimit: one(decimal, 'Upper limit of detection.'),
    dimensions: one(positiveInt, 'Number of sample points at each time point.'),
    data: one(
      string,
      'A series of data points which are decimal values separated by a single space (character u20).'
    ),
  }),
  { required: ['origin', 'period', 'dimensions'] }
);

/** A signature along with supporting context. */
export interface Signature extends BaseElement {
  /** Indication of the reason the entity signed the object(s). */
  type: Coding[];
  /** When the signature was created. */
  when: string;
  /** The id and the extensions of when. */
  _when?: Element;
  /** Who signed. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization. */
  who: Reference;
  /** The party represented. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization. */
  onBehalfOf?: Reference;
  /** The technical format of the signed resources. */
  targetFormat?: string;
  /** The id and the extensions of targetFormat. */
  _targetFormat?: Element;
  /** The technical format of the signature. */
  sigFormat?: string;
  /** The id and the extensions of sigFormat. */
  _sigFormat?: Element;
  /** The actual signature content (XML DigSig. */
  data?: string;
  /** The id and the extensions of data. */
  _data?: Element;
}
/** A signature along with supporting context. */
export const Signature: FhirSchema<Signature> = element(
  'Signature',
  'A signature along with supporting context.',
  () => ({
    type: many(Coding, 'Indication of the reason the entity signed the object(s).'),
    when: one(instant, 'When the signature was created.'),
    who: one(
      Reference,
      'Who signed. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization.'
    ),
    onBehalfOf: one(
      Reference,
      'The party represented. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization.'
    ),
    targetFormat: one(code, 'The technical format of the signed resources.'),
    sigFormat: one(code, 'The technical format of the signature.'),
    data: one(base64Binary, 'The actual signature content (XML DigSig.'),
  }),
  { required: ['type', 'when', 'who'] }
);

/** A expression that is evaluated in a specified context and returns a value. */
export interface Expression extends BaseElement {
  /** Natural language description of the condition. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Short name assigned to expression for reuse. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The media type of the language for the expression. */
  language: string;
  /** The id and the extensions of language. */
  _language?: Element;
  /** Expression in specified language. */
  expression?: string;
  /** The id and the extensions of expression. */
  _expression?: Element;
  /** Where the expression is found. */
  reference?: string;
  /** The id and the extensions of reference. */
  _reference?: Element;
}
/** A expression that is evaluated in a specified context and returns a value. */
export const Expression: FhirSchema<Expression> = element(
  'Expression',
  'A expression that is evaluated in a specified context and returns a value.',
  () => ({
    description: one(string, 'Natural language description of the condition.'),
    name: one(id, 'Short name assigned to expression for reuse.'),
    language: one(code, 'The media type of the language for the expression.'),
    expression: one(string, 'Expression in specified language.'),
    reference: one(uri, 'Where the expression is found.'),
  }),
  { required: ['language'] }
);

/** The parameters to the module. */
export interface ParameterDefinition extends BaseElement {
  /** Name used to access the parameter value. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Whether the parameter is input or output for the module. */
  use: 'in' | 'out';
  /** The id and the extensions of use. */
  _use?: Element;
  /** Minimum cardinality. */
  min?: number;
  /** The id and the extensions of min. */
  _min?: Element;
  /** Maximum cardinality (a number of *). */
  max?: string;
  /** The id and the extensions of max. */
  _max?: Element;
  /** A brief description of the parameter. */
  documentation?: string;
  /** The id and the extensions of documentation. */
  _documentation?: Element;
  /** What type of value. */
  type:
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
  /** What profile the value is expected to be. Refers to: StructureDefinition. */
  profile?: string;
  /** The id and the extensions of profile. */
  _profile?: Element;
}
/** The parameters to the module. */
export const ParameterDefinition: FhirSchema<ParameterDefinition> = element(
  'ParameterDefinition',
  'The parameters to the module.',
  () => ({
    name: one(code, 'Name used to access the parameter value.'),
    use: one(oneOf('in', 'out'), 'Whether the parameter is input or output for the module.'),
    min: one(integer, 'Minimum cardinality.'),
    max: one(string, 'Maximum cardinality (a number of *).'),
    documentation: one(string, 'A brief description of the parameter.'),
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
      'What type of value.'
    ),
    profile: one(canonical, 'What profile the value is expected to be. Refers to: StructureDefinition.'),
  }),
  { required: ['use', 'type'] }
);

/** Related artifacts such as additional documentation, justification, or bibliographic references. */
export interface RelatedArtifact extends BaseElement {
  /** The type of relationship to the related artifact. */
  type:
    | 'documentation'
    | 'justification'
    | 'citation'
    | 'predecessor'
    | 'successor'
    | 'derived-from'
    | 'depends-on'
    | 'composed-of';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Short label. */
  label?: string;
  /** The id and the extensions of label. */
  _label?: Element;
  /** Brief description of the related artifact. */
  display?: string;
  /** The id and the extensions of display. */
  _display?: Element;
  /** Bibliographic citation for the artifact. */
  citation?: string;
  /** The id and the extensions of citation. */
  _citation?: Element;
  /** Where the artifact can be accessed. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** What document is being referenced. */
  document?: Attachment;
  /** What resource is being referenced. */
  resource?: string;
  /** The id and the extensions of resource. */
  _resource?: Element;
}
/** Related artifacts such as additional documentation, justification, or bibliographic references. */
export const RelatedArtifact: FhirSchema<RelatedArtifact> = element(
  'RelatedArtifact',
  'Related artifacts such as additional documentation, justification, or bibliographic references.',
  () => ({
    type: one(
      oneOf(
        'documentation',
        'justification',
        'citation',
        'predecessor',
        'successor',
        'derived-from',
        'depends-on',
        'composed-of'
      ),
      'The type of relationship to the related artifact.'
    ),
    label: one(string, 'Short label.'),
    display: one(string, 'Brief description of the related artifact.'),
    citation: one(markdown, 'Bibliographic citation for the artifact.'),
    url: one(url, 'Where the artifact can be accessed.'),
    document: one(Attachment, 'What document is being referenced.'),
    resource: one(canonical, 'What resource is being referenced.'),
  }),
  { required: ['type'] }
);

/** A description of a triggering event. */
export interface TriggerDefinition extends BaseElement {
  /** The type of triggering event. */
  type:
    | 'named-event'
    | 'periodic'
    | 'data-changed'
    | 'data-added'
    | 'data-modified'
    | 'data-removed'
    | 'data-accessed'
    | 'data-access-ended';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Name or URI that identifies the event. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Timing of the event. Refers to: Schedule. */
  timingTiming?: Timing;
  /** Timing of the event. Refers to: Schedule. */
  timingReference?: Reference;
  /** Timing of the event. Refers to: Schedule. */
  timingDate?: string;
  /** The id and the extensions of timingDate. */
  _timingDate?: Element;
  /** Timing of the event. Refers to: Schedule. */
  timingDateTime?: string;
  /** The id and the extensions of timingDateTime. */
  _timingDateTime?: Element;
  /** Triggering data of the event (multiple = 'and'). */
  data?: DataRequirement[];
  /** Whether the event triggers (boolean expression). */
  condition?: Expression;
}
/** A description of a triggering event. */
export const TriggerDefinition: FhirSchema<TriggerDefinition> = element(
  'TriggerDefinition',
  'A description of a triggering event.',
  () => ({
    type: one(
      oneOf(
        'named-event',
        'periodic',
        'data-changed',
        'data-added',
        'data-modified',
        'data-removed',
        'data-accessed',
        'data-access-ended'
      ),
      'The type of triggering event.'
    ),
    name: one(string, 'Name or URI that identifies the event.'),
    timingTiming: one(Timing, 'Timing of the event. Refers to: Schedule.'),
    timingReference: one(Reference, 'Timing of the event. Refers to: Schedule.'),
    timingDate: one(date, 'Timing of the event. Refers to: Schedule.'),
    timingDateTime: one(dateTime, 'Timing of the event. Refers to: Schedule.'),
    data: many(DataRequirement, "Triggering data of the event (multiple = 'and')."),
    condition: one(Expression, 'Whether the event triggers (boolean expression).'),
  }),
  {
    required: ['type'],
    choices: { 'timing[x]': ['timingTiming', 'timingReference', 'timingDate', 'timingDateTime'] },
  }
);

/** Specifies clinical/business/etc. metadata that can be used to retrieve, index and/or categorize an artifact. */
export interface UsageContext extends BaseElement {
  /** Type of context being specified. */
  code: Coding;
  /** Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization. */
  valueCodeableConcept?: CodeableConcept;
  /** Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization. */
  valueQuantity?: Quantity;
  /** Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization. */
  valueRange?: Range;
  /** Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization. */
  valueReference?: Reference;
}
/** Specifies clinical/business/etc. metadata that can be used to retrieve, index and/or categorize an artifact. */
export const UsageContext: FhirSchema<UsageContext> = element(
  'UsageContext',
  'Specifies clinical/business/etc. metadata that can be used to retrieve, index and/or categorize an artifact.',
  () => ({
    code: one(Coding, 'Type of context being specified.'),
    valueCodeableConcept: one(
      CodeableConcept,
      'Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization.'
    ),
    valueQuantity: one(
      Quantity,
      'Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization.'
    ),
    valueRange: one(
      Range,
      'Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization.'
    ),
    valueReference: one(
      Reference,
      'Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization.'
    ),
  }),
  {
    required: ['code'],
    requiredChoices: {
      'value[x]': ['valueCodeableConcept', 'valueQuantity', 'valueRange', 'valueReference'],
    },
  }
);

/** The metadata about a resource. */
export interface Meta extends BaseElement {
  /** Version specific identifier. */
  versionId?: string;
  /** The id and the extensions of versionId. */
  _versionId?: Element;
  /** When the resource version last changed. */
  lastUpdated?: string;
  /** The id and the extensions of lastUpdated. */
  _lastUpdated?: Element;
  /** Identifies where the resource comes from. */
  source?: string;
  /** The id and the extensions of source. */
  _source?: Element;
  /** Profiles this resource claims to conform to. Refers to: StructureDefinition. */
  profile?: string[];
  /** The id and the extensions of profile. */
  _profile?: (Element | null)[];
  /** Security Labels applied to this resource. */
  security?: Coding[];
  /** Tags applied to this resource. */
  tag?: Coding[];
}
/** The metadata about a resource. */
export const Meta: FhirSchema<Meta> = element('Meta', 'The metadata about a resource.', () => ({
  versionId: one(id, 'Version specific identifier.'),
  lastUpdated: one(instant, 'When the resource version last changed.'),
  source: one(uri, 'Identifies where the resource comes from.'),
  profile: many(canonical, 'Profiles this resource claims to conform to. Refers to: StructureDefinition.'),
  security: many(Coding, 'Security Labels applied to this resource.'),
  tag: many(Coding, 'Tags applied to this resource.'),
}));

/** Element values that are used to distinguish the slices. */
export interface ElementDefinitionSlicingDiscriminator extends BaseElement {
  /** How the element value is interpreted when discrimination is evaluated. */
  type: 'value' | 'exists' | 'pattern' | 'type' | 'profile';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Path to element value. */
  path: string;
  /** The id and the extensions of path. */
  _path?: Element;
}
/** Element values that are used to distinguish the slices. */
export const ElementDefinitionSlicingDiscriminator: FhirSchema<ElementDefinitionSlicingDiscriminator> =
  element(
    'ElementDefinitionSlicingDiscriminator',
    'Element values that are used to distinguish the slices.',
    () => ({
      type: one(
        oneOf('value', 'exists', 'pattern', 'type', 'profile'),
        'How the element value is interpreted when discrimination is evaluated.'
      ),
      path: one(string, 'Path to element value.'),
    }),
    { required: ['type', 'path'] }
  );

/** This element is sliced - slices follow. */
export interface ElementDefinitionSlicing extends BaseElement {
  /** Element values that are used to distinguish the slices. */
  discriminator?: ElementDefinitionSlicingDiscriminator[];
  /** Text description of how slicing works (or not). */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** If elements must be in same order as slices. */
  ordered?: boolean;
  /** The id and the extensions of ordered. */
  _ordered?: Element;
  /** Whether additional slices are allowed or not. */
  rules: 'closed' | 'open' | 'openAtEnd';
  /** The id and the extensions of rules. */
  _rules?: Element;
}
/** This element is sliced - slices follow. */
export const ElementDefinitionSlicing: FhirSchema<ElementDefinitionSlicing> = element(
  'ElementDefinitionSlicing',
  'This element is sliced - slices follow.',
  () => ({
    discriminator: many(
      ElementDefinitionSlicingDiscriminator,
      'Element values that are used to distinguish the slices.'
    ),
    description: one(string, 'Text description of how slicing works (or not).'),
    ordered: one(boolean, 'If elements must be in same order as slices.'),
    rules: one(oneOf('closed', 'open', 'openAtEnd'), 'Whether additional slices are allowed or not.'),
  }),
  { required: ['rules'] }
);

/** Base definition information for tools. */
export interface ElementDefinitionBase extends BaseElement {
  /** Path that identifies the base element. */
  path: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** Min cardinality of the base element. */
  min: number;
  /** The id and the extensions of min. */
  _min?: Element;
  /** Max cardinality of the base element. */
  max: string;
  /** The id and the extensions of max. */
  _max?: Element;
}
/** Base definition information for tools. */
export const ElementDefinitionBase: FhirSchema<ElementDefinitionBase> = element(
  'ElementDefinitionBase',
  'Base definition information for tools.',
  () => ({
    path: one(string, 'Path that identifies the base element.'),
    min: one(unsignedInt, 'Min cardinality of the base element.'),
    max: one(string, 'Max cardinality of the base element.'),
  }),
  { required: ['path', 'min', 'max'] }
);

/** Data type and Profile for this element. */
export interface ElementDefinitionType extends BaseElement {
  /** Data type or Resource (reference to definition). */
  code: string;
  /** The id and the extensions of code. */
  _code?: Element;
  /** Profiles (StructureDefinition or IG) - one must apply. Refers to: StructureDefinition, ImplementationGuide. */
  profile?: string[];
  /** The id and the extensions of profile. */
  _profile?: (Element | null)[];
  /** Profile (StructureDefinition or IG) on the Reference/canonical target - one must apply. Refers to: StructureDefinition, ImplementationGuide. */
  targetProfile?: string[];
  /** The id and the extensions of targetProfile. */
  _targetProfile?: (Element | null)[];
  /** If the type is a reference to another resource, how the resource is or can be aggregated - is it a contained resource, or a reference, and if the context is a bundle, is it included in the bundle. */
  aggregation?: ('contained' | 'referenced' | 'bundled')[];
  /** The id and the extensions of aggregation. */
  _aggregation?: (Element | null)[];
  /** Whether this reference needs to be version specific or version independent, or whether either can be used. */
  versioning?: 'either' | 'independent' | 'specific';
  /** The id and the extensions of versioning. */
  _versioning?: Element;
}
/** Data type and Profile for this element. */
export const ElementDefinitionType: FhirSchema<ElementDefinitionType> = element(
  'ElementDefinitionType',
  'Data type and Profile for this element.',
  () => ({
    code: one(uri, 'Data type or Resource (reference to definition).'),
    profile: many(
      canonical,
      'Profiles (StructureDefinition or IG) - one must apply. Refers to: StructureDefinition, ImplementationGuide.'
    ),
    targetProfile: many(
      canonical,
      'Profile (StructureDefinition or IG) on the Reference/canonical target - one must apply. Refers to: StructureDefinition, ImplementationGuide.'
    ),
    aggregation: many(
      oneOf('contained', 'referenced', 'bundled'),
      'If the type is a reference to another resource, how the resource is or can be aggregated - is it a contained resource, or a reference, and if the context is a bundle, is it included in the bundle.'
    ),
    versioning: one(
      oneOf('either', 'independent', 'specific'),
      'Whether this reference needs to be version specific or version independent, or whether either can be used.'
    ),
  }),
  { required: ['code'] }
);

/** Example value (as defined for type). */
export interface ElementDefinitionExample extends BaseElement {
  /** Describes the purpose of this example. */
  label: string;
  /** The id and the extensions of label. */
  _label?: Element;
  /** Value of Example (one of allowed types). */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
  /** Value of Example (one of allowed types). */
  valueBoolean?: boolean;
  /** The id and the extensions of valueBoolean. */
  _valueBoolean?: Element;
  /** Value of Example (one of allowed types). */
  valueCanonical?: string;
  /** The id and the extensions of valueCanonical. */
  _valueCanonical?: Element;
  /** Value of Example (one of allowed types). */
  valueCode?: string;
  /** The id and the extensions of valueCode. */
  _valueCode?: Element;
  /** Value of Example (one of allowed types). */
  valueDate?: string;
  /** The id and the extensions of valueDate. */
  _valueDate?: Element;
  /** Value of Example (one of allowed types). */
  valueDateTime?: string;
  /** The id and the extensions of valueDateTime. */
  _valueDateTime?: Element;
  /** Value of Example (one of allowed types). */
  valueDecimal?: number;
  /** The id and the extensions of valueDecimal. */
  _valueDecimal?: Element;
  /** Value of Example (one of allowed types). */
  valueId?: string;
  /** The id and the extensions of valueId. */
  _valueId?: Element;
  /** Value of Example (one of allowed types). */
  valueInstant?: string;
  /** The id and the extensions of valueInstant. */
  _valueInstant?: Element;
  /** Value of Example (one of allowed types). */
  valueInteger?: number;
  /** The id and the extensions of valueInteger. */
  _valueInteger?: Element;
  /** Value of Example (one of allowed types). */
  valueMarkdown?: string;
  /** The id and the extensions of valueMarkdown. */
  _valueMarkdown?: Element;
  /** Value of Example (one of allowed types). */
  valueOid?: string;
  /** The id and the extensions of valueOid. */
  _valueOid?: Element;
  /** Value of Example (one of allowed types). */
  valuePositiveInt?: number;
  /** The id and the extensions of valuePositiveInt. */
  _valuePositiveInt?: Element;
  /** Value of Example (one of allowed types). */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Value of Example (one of allowed types). */
  valueTime?: string;
  /** The id and the extensions of valueTime. */
  _valueTime?: Element;
  /** Value of Example (one of allowed types). */
  valueUnsignedInt?: number;
  /** The id and the extensions of valueUnsignedInt. */
  _valueUnsignedInt?: Element;
  /** Value of Example (one of allowed types). */
  valueUri?: string;
  /** The id and the extensions of valueUri. */
  _valueUri?: Element;
  /** Value of Example (one of allowed types). */
  valueUrl?: string;
  /** The id and the extensions of valueUrl. */
  _valueUrl?: Element;
  /** Value of Example (one of allowed types). */
  valueUuid?: string;
  /** The id and the extensions of valueUuid. */
  _valueUuid?: Element;
  /** Value of Example (one of allowed types). */
  valueAddress?: Address;
  /** Value of Example (one of allowed types). */
  valueAge?: Quantity;
  /** Value of Example (one of allowed types). */
  valueAnnotation?: Annotation;
  /** Value of Example (one of allowed types). */
  valueAttachment?: Attachment;
  /** Value of Example (one of allowed types). */
  valueCodeableConcept?: CodeableConcept;
  /** Value of Example (one of allowed types). */
  valueCoding?: Coding;
  /** Value of Example (one of allowed types). */
  valueContactPoint?: ContactPoint;
  /** Value of Example (one of allowed types). */
  valueCount?: Quantity;
  /** Value of Example (one of allowed types). */
  valueDistance?: Quantity;
  /** Value of Example (one of allowed types). */
  valueDuration?: Quantity;
  /** Value of Example (one of allowed types). */
  valueHumanName?: HumanName;
  /** Value of Example (one of allowed types). */
  valueIdentifier?: Identifier;
  /** Value of Example (one of allowed types). */
  valueMoney?: Money;
  /** Value of Example (one of allowed types). */
  valuePeriod?: Period;
  /** Value of Example (one of allowed types). */
  valueQuantity?: Quantity;
  /** Value of Example (one of allowed types). */
  valueRange?: Range;
  /** Value of Example (one of allowed types). */
  valueRatio?: Ratio;
  /** Value of Example (one of allowed types). */
  valueReference?: Reference;
  /** Value of Example (one of allowed types). */
  valueSampledData?: SampledData;
  /** Value of Example (one of allowed types). */
  valueSignature?: Signature;
  /** Value of Example (one of allowed types). */
  valueTiming?: Timing;
  /** Value of Example (one of allowed types). */
  valueContactDetail?: ContactDetail;
  /** Value of Example (one of allowed types). */
  valueContributor?: Contributor;
  /** Value of Example (one of allowed types). */
  valueDataRequirement?: DataRequirement;
  /** Value of Example (one of allowed types). */
  valueExpression?: Expression;
  /** Value of Example (one of allowed types). */
  valueParameterDefinition?: ParameterDefinition;
  /** Value of Example (one of allowed types). */
  valueRelatedArtifact?: RelatedArtifact;
  /** Value of Example (one of allowed types). */
  valueTriggerDefinition?: TriggerDefinition;
  /** Value of Example (one of allowed types). */
  valueUsageContext?: UsageContext;
  /** Value of Example (one of allowed types). */
  valueDosage?: Dosage;
  /** Value of Example (one of allowed types). */
  valueMeta?: Meta;
}
/** Example value (as defined for type). */
export const ElementDefinitionExample: FhirSchema<ElementDefinitionExample> = element(
  'ElementDefinitionExample',
  'Example value (as defined for type).',
  () => ({
    label: one(string, 'Describes the purpose of this example.'),
    valueBase64Binary: one(base64Binary, 'Value of Example (one of allowed types).'),
    valueBoolean: one(boolean, 'Value of Example (one of allowed types).'),
    valueCanonical: one(canonical, 'Value of Example (one of allowed types).'),
    valueCode: one(code, 'Value of Example (one of allowed types).'),
    valueDate: one(date, 'Value of Example (one of allowed types).'),
    valueDateTime: one(dateTime, 'Value of Example (one of allowed types).'),
    valueDecimal: one(decimal, 'Value of Example (one of allowed types).'),
    valueId: one(id, 'Value of Example (one of allowed types).'),
    valueInstant: one(instant, 'Value of Example (one of allowed types).'),
    valueInteger: one(integer, 'Value of Example (one of allowed types).'),
    valueMarkdown: one(markdown, 'Value of Example (one of allowed types).'),
    valueOid: one(oid, 'Value of Example (one of allowed types).'),
    valuePositiveInt: one(positiveInt, 'Value of Example (one of allowed types).'),
    valueString: one(string, 'Value of Example (one of allowed types).'),
    valueTime: one(time, 'Value of Example (one of allowed types).'),
    valueUnsignedInt: one(unsignedInt, 'Value of Example (one of allowed types).'),
    valueUri: one(uri, 'Value of Example (one of allowed types).'),
    valueUrl: one(url, 'Value of Example (one of allowed types).'),
    valueUuid: one(uuid, 'Value of Example (one of allowed types).'),
    valueAddress: one(Address, 'Value of Example (one of allowed types).'),
    valueAge: one(Quantity, 'Value of Example (one of allowed types).'),
    valueAnnotation: one(Annotation, 'Value of Example (one of allowed types).'),
    valueAttachment: one(Attachment, 'Value of Example (one of allowed types).'),
    valueCodeableConcept: one(CodeableConcept, 'Value of Example (one of allowed types).'),
    valueCoding: one(Coding, 'Value of Example (one of allowed types).'),
    valueContactPoint: one(ContactPoint, 'Value of Example (one of allowed types).'),
    valueCount: one(Quantity, 'Value of Example (one of allowed types).'),
    valueDistance: one(Quantity, 'Value of Example (one of allowed types).'),
    valueDuration: one(Quantity, 'Value of Example (one of allowed types).'),
    valueHumanName: one(HumanName, 'Value of Example (one of allowed types).'),
    valueIdentifier: one(Identifier, 'Value of Example (one of allowed types).'),
    valueMoney: one(Money, 'Value of Example (one of allowed types).'),
    valuePeriod: one(Period, 'Value of Example (one of allowed types).'),
    valueQuantity: one(Quantity, 'Value of Example (one of allowed types).'),
    valueRange: one(Range, 'Value of Example (one of allowed types).'),
    valueRatio: one(Ratio, 'Value of Example (one of allowed types).'),
    valueReference: one(Reference, 'Value of Example (one of allowed types).'),
    valueSampledData: one(SampledData, 'Value of Example (one of allowed types).'),
    valueSignature: one(Signature, 'Value of Example (one of allowed types).'),
    valueTiming: one(Timing, 'Value of Example (one of allowed types).'),
    valueContactDetail: one(ContactDetail, 'Value of Example (one of allowed types).'),
    valueContributor: one(Contributor, 'Value of Example (one of allowed types).'),
    valueDataRequirement: one(DataRequirement, 'Value of Example (one of allowed types).'),
    valueExpression: one(Expression, 'Value of Example (one of allowed types).'),
    valueParameterDefinition: one(ParameterDefinition, 'Value of Example (one of allowed types).'),
    valueRelatedArtifact: one(RelatedArtifact, 'Value of Example (one of allowed types).'),
    valueTriggerDefinition: one(TriggerDefinition, 'Value of Example (one of allowed types).'),
    valueUsageContext: one(UsageContext, 'Value of Example (one of allowed types).'),
    valueDosage: one(Dosage, 'Value of Example (one of allowed types).'),
    valueMeta: one(Meta, 'Value of Example (one of allowed types).'),
  }),
  {
    required: ['label'],
    requiredChoices: {
      'value[x]': [
        'valueBase64Binary',
        'valueBoolean',
        'valueCanonical',
        'valueCode',
        'valueDate',
        'valueDateTime',
        'valueDecimal',
        'valueId',
        'valueInstant',
        'valueInteger',
        'valueMarkdown',
        'valueOid',
        'valuePositiveInt',
        'valueString',
        'valueTime',
        'valueUnsignedInt',
        'valueUri',
        'valueUrl',
        'valueUuid',
        'valueAddress',
        'valueAge',
        'valueAnnotation',
        'valueAttachment',
        'valueCodeableConcept',
        'valueCoding',
        'valueContactPoint',
        'valueCount',
        'valueDistance',
        'valueDuration',
        'valueHumanName',
        'valueIdentifier',
        'valueMoney',
        'valuePeriod',
        'valueQuantity',
        'valueRange',
        'valueRatio',
        'valueReference',
        'valueSampledData',
        'valueSignature',
        'valueTiming',
        'valueContactDetail',
        'valueContributor',
        'valueDataRequirement',
        'valueExpression',
        'valueParameterDefinition',
        'valueRelatedArtifact',
        'valueTriggerDefinition',
        'valueUsageContext',
        'valueDosage',
        'valueMeta',
      ],
    },
  }
);

/** Condition that must evaluate to true. */
export interface ElementDefinitionConstraint extends BaseElement {
  /** Target of 'condition' reference above. */
  key: string;
  /** The id and the extensions of key. */
  _key?: Element;
  /** Why this constraint is necessary or appropriate. */
  requirements?: string;
  /** The id and the extensions of requirements. */
  _requirements?: Element;
  /** Identifies the impact constraint violation has on the conformance of the instance. */
  severity: 'error' | 'warning';
  /** The id and the extensions of severity. */
  _severity?: Element;
  /** Human description of constraint. */
  human: string;
  /** The id and the extensions of human. */
  _human?: Element;
  /** FHIRPath expression of constraint. */
  expression?: string;
  /** The id and the extensions of expression. */
  _expression?: Element;
  /** XPath expression of constraint. */
  xpath?: string;
  /** The id and the extensions of xpath. */
  _xpath?: Element;
  /** Reference to original source of constraint. Refers to: StructureDefinition. */
  source?: string;
  /** The id and the extensions of source. */
  _source?: Element;
}
/** Condition that must evaluate to true. */
export const ElementDefinitionConstraint: FhirSchema<ElementDefinitionConstraint> = element(
  'ElementDefinitionConstraint',
  'Condition that must evaluate to true.',
  () => ({
    key: one(id, "Target of 'condition' reference above."),
    requirements: one(string, 'Why this constraint is necessary or appropriate.'),
    severity: one(
      oneOf('error', 'warning'),
      'Identifies the impact constraint violation has on the conformance of the instance.'
    ),
    human: one(string, 'Human description of constraint.'),
    expression: one(string, 'FHIRPath expression of constraint.'),
    xpath: one(string, 'XPath expression of constraint.'),
    source: one(canonical, 'Reference to original source of constraint. Refers to: StructureDefinition.'),
  }),
  { required: ['key', 'severity', 'human'] }
);

/** ValueSet details if this is coded. */
export interface ElementDefinitionBinding extends BaseElement {
  /** Indicates the degree of conformance expectations associated with this binding - that is, the degree to which the provided value set must be adhered to in the instances. */
  strength: 'required' | 'extensible' | 'preferred' | 'example';
  /** The id and the extensions of strength. */
  _strength?: Element;
  /** Human explanation of the value set. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Source of value set. Refers to: ValueSet. */
  valueSet?: string;
  /** The id and the extensions of valueSet. */
  _valueSet?: Element;
}
/** ValueSet details if this is coded. */
export const ElementDefinitionBinding: FhirSchema<ElementDefinitionBinding> = element(
  'ElementDefinitionBinding',
  'ValueSet details if this is coded.',
  () => ({
    strength: one(
      oneOf('required', 'extensible', 'preferred', 'example'),
      'Indicates the degree of conformance expectations associated with this binding - that is, the degree to which the provided value set must be adhered to in the instances.'
    ),
    description: one(string, 'Human explanation of the value set.'),
    valueSet: one(canonical, 'Source of value set. Refers to: ValueSet.'),
  }),
  { required: ['strength'] }
);

/** Map element to another set of definitions. */
export interface ElementDefinitionMapping extends BaseElement {
  /** Reference to mapping declaration. */
  identity: string;
  /** The id and the extensions of identity. */
  _identity?: Element;
  /** Computable language of mapping. */
  language?: string;
  /** The id and the extensions of language. */
  _language?: Element;
  /** Details of the mapping. */
  map: string;
  /** The id and the extensions of map. */
  _map?: Element;
  /** Comments about the mapping or its use. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
}
/** Map element to another set of definitions. */
export const ElementDefinitionMapping: FhirSchema<ElementDefinitionMapping> = element(
  'ElementDefinitionMapping',
  'Map element to another set of definitions.',
  () => ({
    identity: one(id, 'Reference to mapping declaration.'),
    language: one(code, 'Computable language of mapping.'),
    map: one(string, 'Details of the mapping.'),
    comment: one(string, 'Comments about the mapping or its use.'),
  }),
  { required: ['identity', 'map'] }
);

/** Captures constraints on each element within the resource, profile, or extension. */
export interface ElementDefinition extends BackboneElement {
  /** Path of the element in the hierarchy of elements. */
  path: string;
  /** The id and the extensions of path. */
  _path?: Element;
  /** Codes that define how this element is represented in instances, when the deviation varies from the normal case. */
  representation?: ('xmlAttr' | 'xmlText' | 'typeAttr' | 'cdaText' | 'xhtml')[];
  /** The id and the extensions of representation. */
  _representation?: (Element | null)[];
  /** Name for this particular element (in a set of slices). */
  sliceName?: string;
  /** The id and the extensions of sliceName. */
  _sliceName?: Element;
  /** If this slice definition constrains an inherited slice definition (or not). */
  sliceIsConstraining?: boolean;
  /** The id and the extensions of sliceIsConstraining. */
  _sliceIsConstraining?: Element;
  /** Name for element to display with or prompt for element. */
  label?: string;
  /** The id and the extensions of label. */
  _label?: Element;
  /** Corresponding codes in terminologies. */
  code?: Coding[];
  /** This element is sliced - slices follow. */
  slicing?: ElementDefinitionSlicing;
  /** Concise definition for space-constrained presentation. */
  short?: string;
  /** The id and the extensions of short. */
  _short?: Element;
  /** Full formal definition as narrative text. */
  definition?: string;
  /** The id and the extensions of definition. */
  _definition?: Element;
  /** Comments about the use of this element. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Why this resource has been created. */
  requirements?: string;
  /** The id and the extensions of requirements. */
  _requirements?: Element;
  /** Other names. */
  alias?: string[];
  /** The id and the extensions of alias. */
  _alias?: (Element | null)[];
  /** Minimum Cardinality. */
  min?: number;
  /** The id and the extensions of min. */
  _min?: Element;
  /** Maximum Cardinality (a number or *). */
  max?: string;
  /** The id and the extensions of max. */
  _max?: Element;
  /** Base definition information for tools. */
  base?: ElementDefinitionBase;
  /** Reference to definition of content for the element. */
  contentReference?: string;
  /** The id and the extensions of contentReference. */
  _contentReference?: Element;
  /** Data type and Profile for this element. */
  type?: ElementDefinitionType[];
  /** Specified value if missing from instance. */
  defaultValueBase64Binary?: string;
  /** The id and the extensions of defaultValueBase64Binary. */
  _defaultValueBase64Binary?: Element;
  /** Specified value if missing from instance. */
  defaultValueBoolean?: boolean;
  /** The id and the extensions of defaultValueBoolean. */
  _defaultValueBoolean?: Element;
  /** Specified value if missing from instance. */
  defaultValueCanonical?: string;
  /** The id and the extensions of defaultValueCanonical. */
  _defaultValueCanonical?: Element;
  /** Specified value if missing from instance. */
  defaultValueCode?: string;
  /** The id and the extensions of defaultValueCode. */
  _defaultValueCode?: Element;
  /** Specified value if missing from instance. */
  defaultValueDate?: string;
  /** The id and the extensions of defaultValueDate. */
  _defaultValueDate?: Element;
  /** Specified value if missing from instance. */
  defaultValueDateTime?: string;
  /** The id and the extensions of defaultValueDateTime. */
  _defaultValueDateTime?: Element;
  /** Specified value if missing from instance. */
  defaultValueDecimal?: number;
  /** The id and the extensions of defaultValueDecimal. */
  _defaultValueDecimal?: Element;
  /** Specified value if missing from instance. */
  defaultValueId?: string;
  /** The id and the extensions of defaultValueId. */
  _defaultValueId?: Element;
  /** Specified value if missing from instance. */
  defaultValueInstant?: string;
  /** The id and the extensions of defaultValueInstant. */
  _defaultValueInstant?: Element;
  /** Specified value if missing from instance. */
  defaultValueInteger?: number;
  /** The id and the extensions of defaultValueInteger. */
  _defaultValueInteger?: Element;
  /** Specified value if missing from instance. */
  defaultValueMarkdown?: string;
  /** The id and the extensions of defaultValueMarkdown. */
  _defaultValueMarkdown?: Element;
  /** Specified value if missing from instance. */
  defaultValueOid?: string;
  /** The id and the extensions of defaultValueOid. */
  _defaultValueOid?: Element;
  /** Specified value if missing from instance. */
  defaultValuePositiveInt?: number;
  /** The id and the extensions of defaultValuePositiveInt. */
  _defaultValuePositiveInt?: Element;
  /** Specified value if missing from instance. */
  defaultValueString?: string;
  /** The id and the extensions of defaultValueString. */
  _defaultValueString?: Element;
  /** Specified value if missing from instance. */
  defaultValueTime?: string;
  /** The id and the extensions of defaultValueTime. */
  _defaultValueTime?: Element;
  /** Specified value if missing from instance. */
  defaultValueUnsignedInt?: number;
  /** The id and the extensions of defaultValueUnsignedInt. */
  _defaultValueUnsignedInt?: Element;
  /** Specified value if missing from instance. */
  defaultValueUri?: string;
  /** The id and the extensions of defaultValueUri. */
  _defaultValueUri?: Element;
  /** Specified value if missing from instance. */
  defaultValueUrl?: string;
  /** The id and the extensions of defaultValueUrl. */
  _defaultValueUrl?: Element;
  /** Specified value if missing from instance. */
  defaultValueUuid?: string;
  /** The id and the extensions of defaultValueUuid. */
  _defaultValueUuid?: Element;
  /** Specified value if missing from instance. */
  defaultValueAddress?: Address;
  /** Specified value if missing from instance. */
  defaultValueAge?: Quantity;
  /** Specified value if missing from instance. */
  defaultValueAnnotation?: Annotation;
  /** Specified value if missing from instance. */
  defaultValueAttachment?: Attachment;
  /** Specified value if missing from instance. */
  defaultValueCodeableConcept?: CodeableConcept;
  /** Specified value if missing from instance. */
  defaultValueCoding?: Coding;
  /** Specified value if missing from instance. */
  defaultValueContactPoint?: ContactPoint;
  /** Specified value if missing from instance. */
  defaultValueCount?: Quantity;
  /** Specified value if missing from instance. */
  defaultValueDistance?: Quantity;
  /** Specified value if missing from instance. */
  defaultValueDuration?: Quantity;
  /** Specified value if missing from instance. */
  defaultValueHumanName?: HumanName;
  /** Specified value if missing from instance. */
  defaultValueIdentifier?: Identifier;
  /** Specified value if missing from instance. */
  defaultValueMoney?: Money;
  /** Specified value if missing from instance. */
  defaultValuePeriod?: Period;
  /** Specified value if missing from instance. */
  defaultValueQuantity?: Quantity;
  /** Specified value if missing from instance. */
  defaultValueRange?: Range;
  /** Specified value if missing from instance. */
  defaultValueRatio?: Ratio;
  /** Specified value if missing from instance. */
  defaultValueReference?: Reference;
  /** Specified value if missing from instance. */
  defaultValueSampledData?: SampledData;
  /** Specified value if missing from instance. */
  defaultValueSignature?: Signature;
  /** Specified value if missing from instance. */
  defaultValueTiming?: Timing;
  /** Specified value if missing from instance. */
  defaultValueContactDetail?: ContactDetail;
  /** Specified value if missing from instance. */
  defaultValueContributor?: Contributor;
  /** Specified value if missing from instance. */
  defaultValueDataRequirement?: DataRequirement;
  /** Specified value if missing from instance. */
  defaultValueExpression?: Expression;
  /** Specified value if missing from instance. */
  defaultValueParameterDefinition?: ParameterDefinition;
  /** Specified value if missing from instance. */
  defaultValueRelatedArtifact?: RelatedArtifact;
  /** Specified value if missing from instance. */
  defaultValueTriggerDefinition?: TriggerDefinition;
  /** Specified value if missing from instance. */
  defaultValueUsageContext?: UsageContext;
  /** Specified value if missing from instance. */
  defaultValueDosage?: Dosage;
  /** Specified value if missing from instance. */
  defaultValueMeta?: Meta;
  /** Implicit meaning when this element is missing. */
  meaningWhenMissing?: string;
  /** The id and the extensions of meaningWhenMissing. */
  _meaningWhenMissing?: Element;
  /** What the order of the elements means. */
  orderMeaning?: string;
  /** The id and the extensions of orderMeaning. */
  _orderMeaning?: Element;
  /** Value must be exactly this. */
  fixedBase64Binary?: string;
  /** The id and the extensions of fixedBase64Binary. */
  _fixedBase64Binary?: Element;
  /** Value must be exactly this. */
  fixedBoolean?: boolean;
  /** The id and the extensions of fixedBoolean. */
  _fixedBoolean?: Element;
  /** Value must be exactly this. */
  fixedCanonical?: string;
  /** The id and the extensions of fixedCanonical. */
  _fixedCanonical?: Element;
  /** Value must be exactly this. */
  fixedCode?: string;
  /** The id and the extensions of fixedCode. */
  _fixedCode?: Element;
  /** Value must be exactly this. */
  fixedDate?: string;
  /** The id and the extensions of fixedDate. */
  _fixedDate?: Element;
  /** Value must be exactly this. */
  fixedDateTime?: string;
  /** The id and the extensions of fixedDateTime. */
  _fixedDateTime?: Element;
  /** Value must be exactly this. */
  fixedDecimal?: number;
  /** The id and the extensions of fixedDecimal. */
  _fixedDecimal?: Element;
  /** Value must be exactly this. */
  fixedId?: string;
  /** The id and the extensions of fixedId. */
  _fixedId?: Element;
  /** Value must be exactly this. */
  fixedInstant?: string;
  /** The id and the extensions of fixedInstant. */
  _fixedInstant?: Element;
  /** Value must be exactly this. */
  fixedInteger?: number;
  /** The id and the extensions of fixedInteger. */
  _fixedInteger?: Element;
  /** Value must be exactly this. */
  fixedMarkdown?: string;
  /** The id and the extensions of fixedMarkdown. */
  _fixedMarkdown?: Element;
  /** Value must be exactly this. */
  fixedOid?: string;
  /** The id and the extensions of fixedOid. */
  _fixedOid?: Element;
  /** Value must be exactly this. */
  fixedPositiveInt?: number;
  /** The id and the extensions of fixedPositiveInt. */
  _fixedPositiveInt?: Element;
  /** Value must be exactly this. */
  fixedString?: string;
  /** The id and the extensions of fixedString. */
  _fixedString?: Element;
  /** Value must be exactly this. */
  fixedTime?: string;
  /** The id and the extensions of fixedTime. */
  _fixedTime?: Element;
  /** Value must be exactly this. */
  fixedUnsignedInt?: number;
  /** The id and the extensions of fixedUnsignedInt. */
  _fixedUnsignedInt?: Element;
  /** Value must be exactly this. */
  fixedUri?: string;
  /** The id and the extensions of fixedUri. */
  _fixedUri?: Element;
  /** Value must be exactly this. */
  fixedUrl?: string;
  /** The id and the extensions of fixedUrl. */
  _fixedUrl?: Element;
  /** Value must be exactly this. */
  fixedUuid?: string;
  /** The id and the extensions of fixedUuid. */
  _fixedUuid?: Element;
  /** Value must be exactly this. */
  fixedAddress?: Address;
  /** Value must be exactly this. */
  fixedAge?: Quantity;
  /** Value must be exactly this. */
  fixedAnnotation?: Annotation;
  /** Value must be exactly this. */
  fixedAttachment?: Attachment;
  /** Value must be exactly this. */
  fixedCodeableConcept?: CodeableConcept;
  /** Value must be exactly this. */
  fixedCoding?: Coding;
  /** Value must be exactly this. */
  fixedContactPoint?: ContactPoint;
  /** Value must be exactly this. */
  fixedCount?: Quantity;
  /** Value must be exactly this. */
  fixedDistance?: Quantity;
  /** Value must be exactly this. */
  fixedDuration?: Quantity;
  /** Value must be exactly this. */
  fixedHumanName?: HumanName;
  /** Value must be exactly this. */
  fixedIdentifier?: Identifier;
  /** Value must be exactly this. */
  fixedMoney?: Money;
  /** Value must be exactly this. */
  fixedPeriod?: Period;
  /** Value must be exactly this. */
  fixedQuantity?: Quantity;
  /** Value must be exactly this. */
  fixedRange?: Range;
  /** Value must be exactly this. */
  fixedRatio?: Ratio;
  /** Value must be exactly this. */
  fixedReference?: Reference;
  /** Value must be exactly this. */
  fixedSampledData?: SampledData;
  /** Value must be exactly this. */
  fixedSignature?: Signature;
  /** Value must be exactly this. */
  fixedTiming?: Timing;
  /** Value must be exactly this. */
  fixedContactDetail?: ContactDetail;
  /** Value must be exactly this. */
  fixedContributor?: Contributor;
  /** Value must be exactly this. */
  fixedDataRequirement?: DataRequirement;
  /** Value must be exactly this. */
  fixedExpression?: Expression;
  /** Value must be exactly this. */
  fixedParameterDefinition?: ParameterDefinition;
  /** Value must be exactly this. */
  fixedRelatedArtifact?: RelatedArtifact;
  /** Value must be exactly this. */
  fixedTriggerDefinition?: TriggerDefinition;
  /** Value must be exactly this. */
  fixedUsageContext?: UsageContext;
  /** Value must be exactly this. */
  fixedDosage?: Dosage;
  /** Value must be exactly this. */
  fixedMeta?: Meta;
  /** Value must have at least these property values. */
  patternBase64Binary?: string;
  /** The id and the extensions of patternBase64Binary. */
  _patternBase64Binary?: Element;
  /** Value must have at least these property values. */
  patternBoolean?: boolean;
  /** The id and the extensions of patternBoolean. */
  _patternBoolean?: Element;
  /** Value must have at least these property values. */
  patternCanonical?: string;
  /** The id and the extensions of patternCanonical. */
  _patternCanonical?: Element;
  /** Value must have at least these property values. */
  patternCode?: string;
  /** The id and the extensions of patternCode. */
  _patternCode?: Element;
  /** Value must have at least these property values. */
  patternDate?: string;
  /** The id and the extensions of patternDate. */
  _patternDate?: Element;
  /** Value must have at least these property values. */
  patternDateTime?: string;
  /** The id and the extensions of patternDateTime. */
  _patternDateTime?: Element;
  /** Value must have at least these property values. */
  patternDecimal?: number;
  /** The id and the extensions of patternDecimal. */
  _patternDecimal?: Element;
  /** Value must have at least these property values. */
  patternId?: string;
  /** The id and the extensions of patternId. */
  _patternId?: Element;
  /** Value must have at least these property values. */
  patternInstant?: string;
  /** The id and the extensions of patternInstant. */
  _patternInstant?: Element;
  /** Value must have at least these property values. */
  patternInteger?: number;
  /** The id and the extensions of patternInteger. */
  _patternInteger?: Element;
  /** Value must have at least these property values. */
  patternMarkdown?: string;
  /** The id and the extensions of patternMarkdown. */
  _patternMarkdown?: Element;
  /** Value must have at least these property values. */
  patternOid?: string;
  /** The id and the extensions of patternOid. */
  _patternOid?: Element;
  /** Value must have at least these property values. */
  patternPositiveInt?: number;
  /** The id and the extensions of patternPositiveInt. */
  _patternPositiveInt?: Element;
  /** Value must have at least these property values. */
  patternString?: string;
  /** The id and the extensions of patternString. */
  _patternString?: Element;
  /** Value must have at least these property values. */
  patternTime?: string;
  /** The id and the extensions of patternTime. */
  _patternTime?: Element;
  /** Value must have at least these property values. */
  patternUnsignedInt?: number;
  /** The id and the extensions of patternUnsignedInt. */
  _patternUnsignedInt?: Element;
  /** Value must have at least these property values. */
  patternUri?: string;
  /** The id and the extensions of patternUri. */
  _patternUri?: Element;
  /** Value must have at least these property values. */
  patternUrl?: string;
  /** The id and the extensions of patternUrl. */
  _patternUrl?: Element;
  /** Value must have at least these property values. */
  patternUuid?: string;
  /** The id and the extensions of patternUuid. */
  _patternUuid?: Element;
  /** Value must have at least these property values. */
  patternAddress?: Address;
  /** Value must have at least these property values. */
  patternAge?: Quantity;
  /** Value must have at least these property values. */
  patternAnnotation?: Annotation;
  /** Value must have at least these property values. */
  patternAttachment?: Attachment;
  /** Value must have at least these property values. */
  patternCodeableConcept?: CodeableConcept;
  /** Value must have at least these property values. */
  patternCoding?: Coding;
  /** Value must have at least these property values. */
  patternContactPoint?: ContactPoint;
  /** Value must have at least these property values. */
  patternCount?: Quantity;
  /** Value must have at least these property values. */
  patternDistance?: Quantity;
  /** Value must have at least these property values. */
  patternDuration?: Quantity;
  /** Value must have at least these property values. */
  patternHumanName?: HumanName;
  /** Value must have at least these property values. */
  patternIdentifier?: Identifier;
  /** Value must have at least these property values. */
  patternMoney?: Money;
  /** Value must have at least these property values. */
  patternPeriod?: Period;
  /** Value must have at least these property values. */
  patternQuantity?: Quantity;
  /** Value must have at least these property values. */
  patternRange?: Range;
  /** Value must have at least these property values. */
  patternRatio?: Ratio;
  /** Value must have at least these property values. */
  patternReference?: Reference;
  /** Value must have at least these property values. */
  patternSampledData?: SampledData;
  /** Value must have at least these property values. */
  patternSignature?: Signature;
  /** Value must have at least these property values. */
  patternTiming?: Timing;
  /** Value must have at least these property values. */
  patternContactDetail?: ContactDetail;
  /** Value must have at least these property values. */
  patternContributor?: Contributor;
  /** Value must have at least these property values. */
  patternDataRequirement?: DataRequirement;
  /** Value must have at least these property values. */
  patternExpression?: Expression;
  /** Value must have at least these property values. */
  patternParameterDefinition?: ParameterDefinition;
  /** Value must have at least these property values. */
  patternRelatedArtifact?: RelatedArtifact;
  /** Value must have at least these property values. */
  patternTriggerDefinition?: TriggerDefinition;
  /** Value must have at least these property values. */
  patternUsageContext?: UsageContext;
  /** Value must have at least these property values. */
  patternDosage?: Dosage;
  /** Value must have at least these property values. */
  patternMeta?: Meta;
  /** Example value (as defined for type). */
  example?: ElementDefinitionExample[];
  /** Minimum Allowed Value (for some types). */
  minValueDate?: string;
  /** The id and the extensions of minValueDate. */
  _minValueDate?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueDateTime?: string;
  /** The id and the extensions of minValueDateTime. */
  _minValueDateTime?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueInstant?: string;
  /** The id and the extensions of minValueInstant. */
  _minValueInstant?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueTime?: string;
  /** The id and the extensions of minValueTime. */
  _minValueTime?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueDecimal?: number;
  /** The id and the extensions of minValueDecimal. */
  _minValueDecimal?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueInteger?: number;
  /** The id and the extensions of minValueInteger. */
  _minValueInteger?: Element;
  /** Minimum Allowed Value (for some types). */
  minValuePositiveInt?: number;
  /** The id and the extensions of minValuePositiveInt. */
  _minValuePositiveInt?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueUnsignedInt?: number;
  /** The id and the extensions of minValueUnsignedInt. */
  _minValueUnsignedInt?: Element;
  /** Minimum Allowed Value (for some types). */
  minValueQuantity?: Quantity;
  /** Maximum Allowed Value (for some types). */
  maxValueDate?: string;
  /** The id and the extensions of maxValueDate. */
  _maxValueDate?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueDateTime?: string;
  /** The id and the extensions of maxValueDateTime. */
  _maxValueDateTime?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueInstant?: string;
  /** The id and the extensions of maxValueInstant. */
  _maxValueInstant?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueTime?: string;
  /** The id and the extensions of maxValueTime. */
  _maxValueTime?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueDecimal?: number;
  /** The id and the extensions of maxValueDecimal. */
  _maxValueDecimal?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueInteger?: number;
  /** The id and the extensions of maxValueInteger. */
  _maxValueInteger?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValuePositiveInt?: number;
  /** The id and the extensions of maxValuePositiveInt. */
  _maxValuePositiveInt?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueUnsignedInt?: number;
  /** The id and the extensions of maxValueUnsignedInt. */
  _maxValueUnsignedInt?: Element;
  /** Maximum Allowed Value (for some types). */
  maxValueQuantity?: Quantity;
  /** Max length for strings. */
  maxLength?: number;
  /** The id and the extensions of maxLength. */
  _maxLength?: Element;
  /** Reference to invariant about presence. */
  condition?: string[];
  /** The id and the extensions of condition. */
  _condition?: (Element | null)[];
  /** Condition that must evaluate to true. */
  constraint?: ElementDefinitionConstraint[];
  /** If the element must be supported. */
  mustSupport?: boolean;
  /** The id and the extensions of mustSupport. */
  _mustSupport?: Element;
  /** If this modifies the meaning of other elements. */
  isModifier?: boolean;
  /** The id and the extensions of isModifier. */
  _isModifier?: Element;
  /** Reason that this element is marked as a modifier. */
  isModifierReason?: string;
  /** The id and the extensions of isModifierReason. */
  _isModifierReason?: Element;
  /** Include when _summary = true? */
  isSummary?: boolean;
  /** The id and the extensions of isSummary. */
  _isSummary?: Element;
  /** ValueSet details if this is coded. */
  binding?: ElementDefinitionBinding;
  /** Map element to another set of definitions. */
  mapping?: ElementDefinitionMapping[];
}
/** Captures constraints on each element within the resource, profile, or extension. */
export const ElementDefinition: FhirSchema<ElementDefinition> = backbone(
  'ElementDefinition',
  'Captures constraints on each element within the resource, profile, or extension.',
  () => ({
    path: one(string, 'Path of the element in the hierarchy of elements.'),
    representation: many(
      oneOf('xmlAttr', 'xmlText', 'typeAttr', 'cdaText', 'xhtml'),
      'Codes that define how this element is represented in instances, when the deviation varies from the normal case.'
    ),
    sliceName: one(string, 'Name for this particular element (in a set of slices).'),
    sliceIsConstraining: one(
      boolean,
      'If this slice definition constrains an inherited slice definition (or not).'
    ),
    label: one(string, 'Name for element to display with or prompt for element.'),
    code: many(Coding, 'Corresponding codes in terminologies.'),
    slicing: one(ElementDefinitionSlicing, 'This element is sliced - slices follow.'),
    short: one(string, 'Concise definition for space-constrained presentation.'),
    definition: one(markdown, 'Full formal definition as narrative text.'),
    comment: one(markdown, 'Comments about the use of this element.'),
    requirements: one(markdown, 'Why this resource has been created.'),
    alias: many(string, 'Other names.'),
    min: one(unsignedInt, 'Minimum Cardinality.'),
    max: one(string, 'Maximum Cardinality (a number or *).'),
    base: one(ElementDefinitionBase, 'Base definition information for tools.'),
    contentReference: one(uri, 'Reference to definition of content for the element.'),
    type: many(ElementDefinitionType, 'Data type and Profile for this element.'),
    defaultValueBase64Binary: one(base64Binary, 'Specified value if missing from instance.'),
    defaultValueBoolean: one(boolean, 'Specified value if missing from instance.'),
    defaultValueCanonical: one(canonical, 'Specified value if missing from instance.'),
    defaultValueCode: one(code, 'Specified value if missing from instance.'),
    defaultValueDate: one(date, 'Specified value if missing from instance.'),
    defaultValueDateTime: one(dateTime, 'Specified value if missing from instance.'),
    defaultValueDecimal: one(decimal, 'Specified value if missing from instance.'),
    defaultValueId: one(id, 'Specified value if missing from instance.'),
    defaultValueInstant: one(instant, 'Specified value if missing from instance.'),
    defaultValueInteger: one(integer, 'Specified value if missing from instance.'),
    defaultValueMarkdown: one(markdown, 'Specified value if missing from instance.'),
    defaultValueOid: one(oid, 'Specified value if missing from instance.'),
    defaultValuePositiveInt: one(positiveInt, 'Specified value if missing from instance.'),
    defaultValueString: one(string, 'Specified value if missing from instance.'),
    defaultValueTime: one(time, 'Specified value if missing from instance.'),
    defaultValueUnsignedInt: one(unsignedInt, 'Specified value if missing from instance.'),
    defaultValueUri: one(uri, 'Specified value if missing from instance.'),
    defaultValueUrl: one(url, 'Specified value if missing from instance.'),
    defaultValueUuid: one(uuid, 'Specified value if missing from instance.'),
    defaultValueAddress: one(Address, 'Specified value if missing from instance.'),
    defaultValueAge: one(Quantity, 'Specified value if missing from instance.'),
    defaultValueAnnotation: one(Annotation, 'Specified value if missing from instance.'),
    defaultValueAttachment: one(Attachment, 'Specified value if missing from instance.'),
    defaultValueCodeableConcept: one(CodeableConcept, 'Specified value if missing from instance.'),
    defaultValueCoding: one(Coding, 'Specified value if missing from instance.'),
    defaultValueContactPoint: one(ContactPoint, 'Specified value if missing from instance.'),
    defaultValueCount: one(Quantity, 'Specified value if missing from instance.'),
    defaultValueDistance: one(Quantity, 'Specified value if missing from instance.'),
    defaultValueDuration: one(Quantity, 'Specified value if missing from instance.'),
    defaultValueHumanName: one(HumanName, 'Specified value if missing from instance.'),
    defaultValueIdentifier: one(Identifier, 'Specified value if missing from instance.'),
    defaultValueMoney: one(Money, 'Specified value if missing from instance.'),
    defaultValuePeriod: one(Period, 'Specified value if missing from instance.'),
    defaultValueQuantity: one(Quantity, 'Specified value if missing from instance.'),
    defaultValueRange: one(Range, 'Specified value if missing from instance.'),
    defaultValueRatio: one(Ratio, 'Specified value if missing from instance.'),
    defaultValueReference: one(Reference, 'Specified value if missing from instance.'),
    defaultValueSampledData: one(SampledData, 'Specified value if missing from instance.'),
    defaultValueSignature: one(Signature, 'Specified value if missing from instance.'),
    defaultValueTiming: one(Timing, 'Specified value if missing from instance.'),
    defaultValueContactDetail: one(ContactDetail, 'Specified value if missing from instance.'),
    defaultValueContributor: one(Contributor, 'Specified value if missing from instance.'),
    defaultValueDataRequirement: one(DataRequirement, 'Specified value if missing from instance.'),
    defaultValueExpression: one(Expression, 'Specified value if missing from instance.'),
    defaultValueParameterDefinition: one(ParameterDefinition, 'Specified value if missing from instance.'),
    defaultValueRelatedArtifact: one(RelatedArtifact, 'Specified value if missing from instance.'),
    defaultValueTriggerDefinition: one(TriggerDefinition, 'Specified value if missing from instance.'),
    defaultValueUsageContext: one(UsageContext, 'Specified value if missing from instance.'),
    defaultValueDosage: one(Dosage, 'Specified value if missing from instance.'),
    defaultValueMeta: one(Meta, 'Specified value if missing from instance.'),
    meaningWhenMissing: one(markdown, 'Implicit meaning when this element is missing.'),
    orderMeaning: one(string, 'What the order of the elements means.'),
    fixedBase64Binary: one(base64Binary, 'Value must be exactly this.'),
    fixedBoolean: one(boolean, 'Value must be exactly this.'),
    fixedCanonical: one(canonical, 'Value must be exactly this.'),
    fixedCode: one(code, 'Value must be exactly this.'),
    fixedDate: one(date, 'Value must be exactly this.'),
    fixedDateTime: one(dateTime, 'Value must be exactly this.'),
    fixedDecimal: one(decimal, 'Value must be exactly this.'),
    fixedId: one(id, 'Value must be exactly this.'),
    fixedInstant: one(instant, 'Value must be exactly this.'),
    fixedInteger: one(integer, 'Value must be exactly this.'),
    fixedMarkdown: one(markdown, 'Value must be exactly this.'),
    fixedOid: one(oid, 'Value must be exactly this.'),
    fixedPositiveInt: one(positiveInt, 'Value must be exactly this.'),
    fixedString: one(string, 'Value must be exactly this.'),
    fixedTime: one(time, 'Value must be exactly this.'),
    fixedUnsignedInt: one(unsignedInt, 'Value must be exactly this.'),
    fixedUri: one(uri, 'Value must be exactly this.'),
    fixedUrl: one(url, 'Value must be exactly this.'),
    fixedUuid: one(uuid, 'Value must be exactly this.'),
    fixedAddress: one(Address, 'Value must be exactly this.'),
    fixedAge: one(Quantity, 'Value must be exactly this.'),
    fixedAnnotation: one(Annotation, 'Value must be exactly this.'),
    fixedAttachment: one(Attachment, 'Value must be exactly this.'),
    fixedCodeableConcept: one(CodeableConcept, 'Value must be exactly this.'),
    fixedCoding: one(Coding, 'Value must be exactly this.'),
    fixedContactPoint: one(ContactPoint, 'Value must be exactly this.'),
    fixedCount: one(Quantity, 'Value must be exactly this.'),
    fixedDistance: one(Quantity, 'Value must be exactly this.'),
    fixedDuration: one(Quantity, 'Value must be exactly this.'),
    fixedHumanName: one(HumanName, 'Value must be exactly this.'),
    fixedIdentifier: one(Identifier, 'Value must be exactly this.'),
    fixedMoney: one(Money, 'Value must be exactly this.'),
    fixedPeriod: one(Period, 'Value must be exactly this.'),
    fixedQuantity: one(Quantity, 'Value must be exactly this.'),
    fixedRange: one(Range, 'Value must be exactly this.'),
    fixedRatio: one(Ratio, 'Value must be exactly this.'),
    fixedReference: one(Reference, 'Value must be exactly this.'),
    fixedSampledData: one(SampledData, 'Value must be exactly this.'),
    fixedSignature: one(Signature, 'Value must be exactly this.'),
    fixedTiming: one(Timing, 'Value must be exactly this.'),
    fixedContactDetail: one(ContactDetail, 'Value must be exactly this.'),
    fixedContributor: one(Contributor, 'Value must be exactly this.'),
    fixedDataRequirement: one(DataRequirement, 'Value must be exactly this.'),
    fixedExpression: one(Expression, 'Value must be exactly this.'),
    fixedParameterDefinition: one(ParameterDefinition, 'Value must be exactly this.'),
    fixedRelatedArtifact: one(RelatedArtifact, 'Value must be exactly this.'),
    fixedTriggerDefinition: one(TriggerDefinition, 'Value must be exactly this.'),
    fixedUsageContext: one(UsageContext, 'Value must be exactly this.'),
    fixedDosage: one(Dosage, 'Value must be exactly this.'),
    fixedMeta: one(Meta, 'Value must be exactly this.'),
    patternBase64Binary: one(base64Binary, 'Value must have at least these property values.'),
    patternBoolean: one(boolean, 'Value must have at least these property values.'),
    patternCanonical: one(canonical, 'Value must have at least these property values.'),
    patternCode: one(code, 'Value must have at least these property values.'),
    patternDate: one(date, 'Value must have at least these property values.'),
    patternDateTime: one(dateTime, 'Value must have at least these property values.'),
    patternDecimal: one(decimal, 'Value must have at least these property values.'),
    patternId: one(id, 'Value must have at least these property values.'),
    patternInstant: one(instant, 'Value must have at least these property values.'),
    patternInteger: one(integer, 'Value must have at least these property values.'),
    patternMarkdown: one(markdown, 'Value must have at least these property values.'),
    patternOid: one(oid, 'Value must have at least these property values.'),
    patternPositiveInt: one(positiveInt, 'Value must have at least these property values.'),
    patternString: one(string, 'Value must have at least these property values.'),
    patternTime: one(time, 'Value must have at least these property values.'),
    patternUnsignedInt: one(unsignedInt, 'Value must have at least these property values.'),
    patternUri: one(uri, 'Value must have at least these property values.'),
    patternUrl: one(url, 'Value must have at least these property values.'),
    patternUuid: one(uuid, 'Value must have at least these property values.'),
    patternAddress: one(Address, 'Value must have at least these property values.'),
    patternAge: one(Quantity, 'Value must have at least these property values.'),
    patternAnnotation: one(Annotation, 'Value must have at least these property values.'),
    patternAttachment: one(Attachment, 'Value must have at least these property values.'),
    patternCodeableConcept: one(CodeableConcept, 'Value must have at least these property values.'),
    patternCoding: one(Coding, 'Value must have at least these property values.'),
    patternContactPoint: one(ContactPoint, 'Value must have at least these property values.'),
    patternCount: one(Quantity, 'Value must have at least these property values.'),
    patternDistance: one(Quantity, 'Value must have at least these property values.'),
    patternDuration: one(Quantity, 'Value must have at least these property values.'),
    patternHumanName: one(HumanName, 'Value must have at least these property values.'),
    patternIdentifier: one(Identifier, 'Value must have at least these property values.'),
    patternMoney: one(Money, 'Value must have at least these property values.'),
    patternPeriod: one(Period, 'Value must have at least these property values.'),
    patternQuantity: one(Quantity, 'Value must have at least these property values.'),
    patternRange: one(Range, 'Value must have at least these property values.'),
    patternRatio: one(Ratio, 'Value must have at least these property values.'),
    patternReference: one(Reference, 'Value must have at least these property values.'),
    patternSampledData: one(SampledData, 'Value must have at least these property values.'),
    patternSignature: one(Signature, 'Value must have at least these property values.'),
    patternTiming: one(Timing, 'Value must have at least these property values.'),
    patternContactDetail: one(ContactDetail, 'Value must have at least these property values.'),
    patternContributor: one(Contributor, 'Value must have at least these property values.'),
    patternDataRequirement: one(DataRequirement, 'Value must have at least these property values.'),
    patternExpression: one(Expression, 'Value must have at least these property values.'),
    patternParameterDefinition: one(ParameterDefinition, 'Value must have at least these property values.'),
    patternRelatedArtifact: one(RelatedArtifact, 'Value must have at least these property values.'),
    patternTriggerDefinition: one(TriggerDefinition, 'Value must have at least these property values.'),
    patternUsageContext: one(UsageContext, 'Value must have at least these property values.'),
    patternDosage: one(Dosage, 'Value must have at least these property values.'),
    patternMeta: one(Meta, 'Value must have at least these property values.'),
    example: many(ElementDefinitionExample, 'Example value (as defined for type).'),
    minValueDate: one(date, 'Minimum Allowed Value (for some types).'),
    minValueDateTime: one(dateTime, 'Minimum Allowed Value (for some types).'),
    minValueInstant: one(instant, 'Minimum Allowed Value (for some types).'),
    minValueTime: one(time, 'Minimum Allowed Value (for some types).'),
    minValueDecimal: one(decimal, 'Minimum Allowed Value (for some types).'),
    minValueInteger: one(integer, 'Minimum Allowed Value (for some types).'),
    minValuePositiveInt: one(positiveInt, 'Minimum Allowed Value (for some types).'),
    minValueUnsignedInt: one(unsignedInt, 'Minimum Allowed Value (for some types).'),
    minValueQuantity: one(Quantity, 'Minimum Allowed Value (for some types).'),
    maxValueDate: one(date, 'Maximum Allowed Value (for some types).'),
    maxValueDateTime: one(dateTime, 'Maximum Allowed Value (for some types).'),
    maxValueInstant: one(instant, 'Maximum Allowed Value (for some types).'),
    maxValueTime: one(time, 'Maximum Allowed Value (for some types).'),
    maxValueDecimal: one(decimal, 'Maximum Allowed Value (for some types).'),
    maxValueInteger: one(integer, 'Maximum Allowed Value (for some types).'),
    maxValuePositiveInt: one(positiveInt, 'Maximum Allowed Value (for some types).'),
    maxValueUnsignedInt: one(unsignedInt, 'Maximum Allowed Value (for some types).'),
    maxValueQuantity: one(Quantity, 'Maximum Allowed Value (for some types).'),
    maxLength: one(integer, 'Max length for strings.'),
    condition: many(id, 'Reference to invariant about presence.'),
    constraint: many(ElementDefinitionConstraint, 'Condition that must evaluate to true.'),
    mustSupport: one(boolean, 'If the element must be supported.'),
    isModifier: one(boolean, 'If this modifies the meaning of other elements.'),
    isModifierReason: one(string, 'Reason that this element is marked as a modifier.'),
    isSummary: one(boolean, 'Include when _summary = true?'),
    binding: one(ElementDefinitionBinding, 'ValueSet details if this is coded.'),
    mapping: many(ElementDefinitionMapping, 'Map element to another set of definitions.'),
  }),
  {
    required: ['path'],
    choices: {
      'defaultValue[x]': [
        'defaultValueBase64Binary',
        'defaultValueBoolean',
        'defaultValueCanonical',
        'defaultValueCode',
        'defaultValueDate',
        'defaultValueDateTime',
        'defaultValueDecimal',
        'defaultValueId',
        'defaultValueInstant',
        'defaultValueInteger',
        'defaultValueMarkdown',
        'defaultValueOid',
        'defaultValuePositiveInt',
        'defaultValueString',
        'defaultValueTime',
        'defaultValueUnsignedInt',
        'defaultValueUri',
        'defaultValueUrl',
        'defaultValueUuid',
        'defaultValueAddress',
        'defaultValueAge',
        'defaultValueAnnotation',
        'defaultValueAttachment',
        'defaultValueCodeableConcept',
        'defaultValueCoding',
        'defaultValueContactPoint',
        'defaultValueCount',
        'defaultValueDistance',
        'defaultValueDuration',
        'defaultValueHumanName',
        'defaultValueIdentifier',
        'defaultValueMoney',
        'defaultValuePeriod',
        'defaultValueQuantity',
        'defaultValueRange',
        'defaultValueRatio',
        'defaultValueReference',
        'defaultValueSampledData',
        'defaultValueSignature',
        'defaultValueTiming',
        'defaultValueContactDetail',
        'defaultValueContributor',
        'defaultValueDataRequirement',
        'defaultValueExpression',
        'defaultValueParameterDefinition',
        'defaultValueRelatedArtifact',
        'defaultValueTriggerDefinition',
        'defaultValueUsageContext',
        'defaultValueDosage',
        'defaultValueMeta',
      ],
      'fixed[x]': [
        'fixedBase64Binary',
        'fixedBoolean',
        'fixedCanonical',
        'fixedCode',
        'fixedDate',
        'fixedDateTime',
        'fixedDecimal',
        'fixedId',
        'fixedInstant',
        'fixedInteger',
        'fixedMarkdown',
        'fixedOid',
        'fixedPositiveInt',
        'fixedString',
        'fixedTime',
        'fixedUnsignedInt',
        'fixedUri',
        'fixedUrl',
        'fixedUuid',
        'fixedAddress',
        'fixedAge',
        'fixedAnnotation',
        'fixedAttachment',
        'fixedCodeableConcept',
        'fixedCoding',
        'fixedContactPoint',
        'fixedCount',
        'fixedDistance',
        'fixedDuration',
        'fixedHumanName',
        'fixedIdentifier',
        'fixedMoney',
        'fixedPeriod',
        'fixedQuantity',
        'fixedRange',
        'fixedRatio',
        'fixedReference',
        'fixedSampledData',
        'fixedSignature',
        'fixedTiming',
        'fixedContactDetail',
        'fixedContributor',
        'fixedDataRequirement',
        'fixedExpression',
        'fixedParameterDefinition',
        'fixedRelatedArtifact',
        'fixedTriggerDefinition',
        'fixedUsageContext',
        'fixedDosage',
        'fixedMeta',
      ],
      'pattern[x]': [
        'patternBase64Binary',
        'patternBoolean',
        'patternCanonical',
        'patternCode',
        'patternDate',
        'patternDateTime',
        'patternDecimal',
        'patternId',
        'patternInstant',
        'patternInteger',
        'patternMarkdown',
        'patternOid',
        'patternPositiveInt',
        'patternString',
        'patternTime',
        'patternUnsignedInt',
        'patternUri',
        'patternUrl',
        'patternUuid',
        'patternAddress',
        'patternAge',
        'patternAnnotation',
        'patternAttachment',
        'patternCodeableConcept',
        'patternCoding',
        'patternContactPoint',
        'patternCount',
        'patternDistance',
        'patternDuration',
        'patternHumanName',
        'patternIdentifier',
        'patternMoney',
        'patternPeriod',
        'patternQuantity',
        'patternRange',
        'patternRatio',
        'patternReference',
        'patternSampledData',
        'patternSignature',
        'patternTiming',
        'patternContactDetail',
        'patternContributor',
        'patternDataRequirement',
        'patternExpression',
        'patternParameterDefinition',
        'patternRelatedArtifact',
        'patternTriggerDefinition',
        'patternUsageContext',
        'patternDosage',
        'patternMeta',
      ],
      'minValue[x]': [
        'minValueDate',
        'minValueDateTime',
        'minValueInstant',
        'minValueTime',
        'minValueDecimal',
        'minValueInteger',
        'minValuePositiveInt',
        'minValueUnsignedInt',
        'minValueQuantity',
      ],
      'maxValue[x]': [
        'maxValueDate',
        'maxValueDateTime',
        'maxValueInstant',
        'maxValueTime',
        'maxValueDecimal',
        'maxValueInteger',
        'maxValuePositiveInt',
        'maxValueUnsignedInt',
        'maxValueQuantity',
      ],
    },
  }
);

/** The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available. */
export interface MarketingStatus extends BackboneElement {
  /** The country in which the marketing authorisation has been granted shall be specified It should be specified using the ISO 3166 ‑ 1 alpha-2 code elements. */
  country: CodeableConcept;
  /** Where a Medicines Regulatory Agency has granted a marketing authorisation for which specific provisions within a jurisdiction apply, the jurisdiction can be specified using an appropriate controlled terminology The controlled term and the controlled term identifier shall be specified. */
  jurisdiction?: CodeableConcept;
  /** This attribute provides information on the status of the marketing of the medicinal product See ISO/TS 20443 for more information and examples. */
  status: CodeableConcept;
  /** The date when the Medicinal Product is placed on the market by the Marketing Authorisation Holder (or where applicable, the manufacturer/distributor) in a country and/or jurisdiction shall be provided A complete date consisting of day, month and year shall be specified using the ISO 8601 date format NOTE “Placed on the market” refers to the release of the Medicinal Product into the distribution chain. */
  dateRange: Period;
  /** The date when the Medicinal Product is placed on the market by the Marketing Authorisation Holder (or where applicable, the manufacturer/distributor) in a country and/or jurisdiction shall be provided A complete date consisting of day, month and year shall be specified using the ISO 8601 date format NOTE “Placed on the market” refers to the release of the Medicinal Product into the distribution chain. */
  restoreDate?: string;
  /** The id and the extensions of restoreDate. */
  _restoreDate?: Element;
}
/** The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available. */
export const MarketingStatus: FhirSchema<MarketingStatus> = backbone(
  'MarketingStatus',
  'The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available.',
  () => ({
    country: one(
      CodeableConcept,
      'The country in which the marketing authorisation has been granted shall be specified It should be specified using the ISO 3166 ‑ 1 alpha-2 code elements.'
    ),
    jurisdiction: one(
      CodeableConcept,
      'Where a Medicines Regulatory Agency has granted a marketing authorisation for which specific provisions within a jurisdiction apply, the jurisdiction can be specified using an appropriate controlled terminology The controlled term and the controlled term identifier shall be specified.'
    ),
    status: one(
      CodeableConcept,
      'This attribute provides information on the status of the marketing of the medicinal product See ISO/TS 20443 for more information and examples.'
    ),
    dateRange: one(
      Period,
      'The date when the Medicinal Product is placed on the market by the Marketing Authorisation Holder (or where applicable, the manufacturer/distributor) in a country and/or jurisdiction shall be provided A complete date consisting of day, month and year shall be specified using the ISO 8601 date format NOTE “Placed on the market” refers to the release of the Medicinal Product into the distribution chain.'
    ),
    restoreDate: one(
      dateTime,
      'The date when the Medicinal Product is placed on the market by the Marketing Authorisation Holder (or where applicable, the manufacturer/distributor) in a country and/or jurisdiction shall be provided A complete date consisting of day, month and year shall be specified using the ISO 8601 date format NOTE “Placed on the market” refers to the release of the Medicinal Product into the distribution chain.'
    ),
  }),
  { required: ['country', 'status', 'dateRange'] }
);

/** A human-readable summary of the resource conveying the essential clinical and business information for the resource. */
export interface Narrative extends BaseElement {
  /** The status of the narrative - whether it's entirely generated (from just the defined data or the extensions too), or whether a human authored it and it may contain additional data. */
  status: 'generated' | 'extensions' | 'additional' | 'empty';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Limited xhtml content. */
  div: string;
}
/** A human-readable summary of the resource conveying the essential clinical and business information for the resource. */
export const Narrative: FhirSchema<Narrative> = element(
  'Narrative',
  'A human-readable summary of the resource conveying the essential clinical and business information for the resource.',
  () => ({
    status: one(
      oneOf('generated', 'extensions', 'additional', 'empty'),
      "The status of the narrative - whether it's entirely generated (from just the defined data or the extensions too), or whether a human authored it and it may contain additional data."
    ),
    div: one(xhtml, 'Limited xhtml content.'),
  }),
  { required: ['status', 'div'] }
);

/** A populatioof people with some set of grouping criteria. */
export interface Population extends BackboneElement {
  /** The age of the specific population. */
  ageRange?: Range;
  /** The age of the specific population. */
  ageCodeableConcept?: CodeableConcept;
  /** The gender of the specific population. */
  gender?: CodeableConcept;
  /** Race of the specific population. */
  race?: CodeableConcept;
  /** The existing physiological conditions of the specific population to which this applies. */
  physiologicalCondition?: CodeableConcept;
}
/** A populatioof people with some set of grouping criteria. */
export const Population: FhirSchema<Population> = backbone(
  'Population',
  'A populatioof people with some set of grouping criteria.',
  () => ({
    ageRange: one(Range, 'The age of the specific population.'),
    ageCodeableConcept: one(CodeableConcept, 'The age of the specific population.'),
    gender: one(CodeableConcept, 'The gender of the specific population.'),
    race: one(CodeableConcept, 'Race of the specific population.'),
    physiologicalCondition: one(
      CodeableConcept,
      'The existing physiological conditions of the specific population to which this applies.'
    ),
  }),
  { choices: { 'age[x]': ['ageRange', 'ageCodeableConcept'] } }
);

/** The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available. */
export interface ProdCharacteristic extends BackboneElement {
  /** Where applicable, the height can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  height?: Quantity;
  /** Where applicable, the width can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  width?: Quantity;
  /** Where applicable, the depth can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  depth?: Quantity;
  /** Where applicable, the weight can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  weight?: Quantity;
  /** Where applicable, the nominal volume can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  nominalVolume?: Quantity;
  /** Where applicable, the external diameter can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  externalDiameter?: Quantity;
  /** Where applicable, the shape can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used. */
  shape?: string;
  /** The id and the extensions of shape. */
  _shape?: Element;
  /** Where applicable, the color can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used. */
  color?: string[];
  /** The id and the extensions of color. */
  _color?: (Element | null)[];
  /** Where applicable, the imprint can be specified as text. */
  imprint?: string[];
  /** The id and the extensions of imprint. */
  _imprint?: (Element | null)[];
  /** Where applicable, the image can be provided The format of the image attachment shall be specified by regional implementations. */
  image?: Attachment[];
  /** Where applicable, the scoring can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used. */
  scoring?: CodeableConcept;
}
/** The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available. */
export const ProdCharacteristic: FhirSchema<ProdCharacteristic> = backbone(
  'ProdCharacteristic',
  'The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available.',
  () => ({
    height: one(
      Quantity,
      'Where applicable, the height can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    width: one(
      Quantity,
      'Where applicable, the width can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    depth: one(
      Quantity,
      'Where applicable, the depth can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    weight: one(
      Quantity,
      'Where applicable, the weight can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    nominalVolume: one(
      Quantity,
      'Where applicable, the nominal volume can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    externalDiameter: one(
      Quantity,
      'Where applicable, the external diameter can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    shape: one(
      string,
      'Where applicable, the shape can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used.'
    ),
    color: many(
      string,
      'Where applicable, the color can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used.'
    ),
    imprint: many(string, 'Where applicable, the imprint can be specified as text.'),
    image: many(
      Attachment,
      'Where applicable, the image can be provided The format of the image attachment shall be specified by regional implementations.'
    ),
    scoring: one(
      CodeableConcept,
      'Where applicable, the scoring can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used.'
    ),
  })
);

/** The shelf-life and storage information for a medicinal product item or container can be described using this class. */
export interface ProductShelfLife extends BackboneElement {
  /** Unique identifier for the packaged Medicinal Product. */
  identifier?: Identifier;
  /** This describes the shelf life, taking into account various scenarios such as shelf life of the packaged Medicinal Product itself, shelf life after transformation where necessary and shelf life after the first opening of a bottle, etc. */
  type: CodeableConcept;
  /** The shelf life time period can be specified using a numerical value for the period of time and its unit of time measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used. */
  period: Quantity;
  /** Special precautions for storage, if any, can be specified using an appropriate controlled vocabulary The controlled term and the controlled term identifier shall be specified. */
  specialPrecautionsForStorage?: CodeableConcept[];
}
/** The shelf-life and storage information for a medicinal product item or container can be described using this class. */
export const ProductShelfLife: FhirSchema<ProductShelfLife> = backbone(
  'ProductShelfLife',
  'The shelf-life and storage information for a medicinal product item or container can be described using this class.',
  () => ({
    identifier: one(Identifier, 'Unique identifier for the packaged Medicinal Product.'),
    type: one(
      CodeableConcept,
      'This describes the shelf life, taking into account various scenarios such as shelf life of the packaged Medicinal Product itself, shelf life after transformation where necessary and shelf life after the first opening of a bottle, etc.'
    ),
    period: one(
      Quantity,
      'The shelf life time period can be specified using a numerical value for the period of time and its unit of time measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.'
    ),
    specialPrecautionsForStorage: many(
      CodeableConcept,
      'Special precautions for storage, if any, can be specified using an appropriate controlled vocabulary The controlled term and the controlled term identifier shall be specified.'
    ),
  }),
  { required: ['type', 'period'] }
);

/** Reference range of possible or expected values. */
export interface SubstanceAmountReferenceRange extends BaseElement {
  /** Lower limit possible or expected. */
  lowLimit?: Quantity;
  /** Upper limit possible or expected. */
  highLimit?: Quantity;
}
/** Reference range of possible or expected values. */
export const SubstanceAmountReferenceRange: FhirSchema<SubstanceAmountReferenceRange> = element(
  'SubstanceAmountReferenceRange',
  'Reference range of possible or expected values.',
  () => ({
    lowLimit: one(Quantity, 'Lower limit possible or expected.'),
    highLimit: one(Quantity, 'Upper limit possible or expected.'),
  })
);

/** Chemical substances are a single substance type whose primary defining element is the molecular structure. */
export interface SubstanceAmount extends BackboneElement {
  /** Used to capture quantitative values for a variety of elements. */
  amountQuantity?: Quantity;
  /** Used to capture quantitative values for a variety of elements. */
  amountRange?: Range;
  /** Used to capture quantitative values for a variety of elements. */
  amountString?: string;
  /** The id and the extensions of amountString. */
  _amountString?: Element;
  /** Most elements that require a quantitative value will also have a field called amount type. */
  amountType?: CodeableConcept;
  /** A textual comment on a numeric value. */
  amountText?: string;
  /** The id and the extensions of amountText. */
  _amountText?: Element;
  /** Reference range of possible or expected values. */
  referenceRange?: SubstanceAmountReferenceRange;
}
/** Chemical substances are a single substance type whose primary defining element is the molecular structure. */
export const SubstanceAmount: FhirSchema<SubstanceAmount> = backbone(
  'SubstanceAmount',
  'Chemical substances are a single substance type whose primary defining element is the molecular structure.',
  () => ({
    amountQuantity: one(Quantity, 'Used to capture quantitative values for a variety of elements.'),
    amountRange: one(Range, 'Used to capture quantitative values for a variety of elements.'),
    amountString: one(string, 'Used to capture quantitative values for a variety of elements.'),
    amountType: one(
      CodeableConcept,
      'Most elements that require a quantitative value will also have a field called amount type.'
    ),
    amountText: one(string, 'A textual comment on a numeric value.'),
    referenceRange: one(SubstanceAmountReferenceRange, 'Reference range of possible or expected values.'),
  }),
  { choices: { 'amount[x]': ['amountQuantity', 'amountRange', 'amountString'] } }
);
