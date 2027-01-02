// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { assigner } from '../assigner';
import { backbone, element } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, canonical, choice, code, date, dateTime, decimal, id, instant, integer, listedCode, many, markdown, oid, one, positiveInt, required, string, time, unsignedInt, uri, url, uuid, xhtml } from '../fields';

/** A time period defined by a start and end date and optionally time. */
export type Period = R4.Period;
export const Period: FhirSchema<Period> = element("Period", "A time period defined by a start and end date and optionally time.", () => ({
  start: one(dateTime, "Starting time with inclusive boundary."),
  end: one(dateTime, "End time with inclusive boundary, if not ongoing."),
}));

/** An address expressed using postal conventions (as opposed to GPS or other location definition formats). */
export type Address = R4.Address;
export const Address: FhirSchema<Address> = element("Address", "An address expressed using postal conventions (as opposed to GPS or other location definition formats).", () => ({
  use: one(listedCode("home", "work", "temp", "old", "billing"), "The purpose of this address."),
  type: one(listedCode("postal", "physical", "both"), "Distinguishes between physical addresses (those you can visit) and mailing addresses (e.g. PO Boxes and care-of addresses)."),
  text: one(string, "Text representation of the address."),
  line: many(string, "Street name, number, direction & P.O. Box etc."),
  city: one(string, "Name of city, town etc."),
  district: one(string, "District name (aka county)."),
  state: one(string, "Sub-unit of country (abbreviations ok)."),
  postalCode: one(string, "Postal code for area."),
  country: one(string, "Country (e.g. can be ISO 3166 2 or 3 letter code)."),
  period: one(Period, "Time period when address was/is in use."),
}));

/** A reference to a code defined by a terminology system. */
export type Coding = R4.Coding;
export const Coding: FhirSchema<Coding> = element("Coding", "A reference to a code defined by a terminology system.", () => ({
  system: one(uri, "Identity of the terminology system."),
  version: one(string, "Version of the system - if relevant."),
  code: one(code, "Symbol in syntax defined by the system."),
  display: one(string, "Representation defined by the system."),
  userSelected: one(boolean, "If this coding was chosen directly by the user."),
}));

/** A concept that may be defined by a formal reference to a terminology or ontology or may be provided by text. */
export type CodeableConcept = R4.CodeableConcept;
export const CodeableConcept: FhirSchema<CodeableConcept> = element("CodeableConcept", "A concept that may be defined by a formal reference to a terminology or ontology or may be provided by text.", () => ({
  coding: many(Coding, "Code defined by a terminology system."),
  text: one(string, "Plain text representation of the concept."),
}));

/** An identifier - identifies some entity uniquely and unambiguously. */
export type Identifier = R4.Identifier;
export const Identifier: FhirSchema<Identifier> = element("Identifier", "An identifier - identifies some entity uniquely and unambiguously.", () => ({
  use: one(listedCode("usual", "official", "temp", "secondary", "old"), "The purpose of this identifier."),
  type: one(CodeableConcept, "Description of identifier."),
  system: one(uri, "The namespace for the identifier value."),
  value: one(string, "The value that is unique."),
  period: one(Period, "Time period when id is/was valid for use."),
  assigner: one(assigner, "Organization that issued id (may be just text). Refers to: Organization."),
}));

/** A reference from one resource to another. */
export type Reference = R4.Reference;
export const Reference: FhirSchema<Reference> = element("Reference", "A reference from one resource to another.", () => ({
  reference: one(string, "Literal reference, Relative, internal or absolute URL."),
  type: one(uri, "Type the reference refers to (e.g. \"Patient\")."),
  identifier: one(Identifier, "Logical reference, when literal reference is not known."),
  display: one(string, "Text alternative for the resource."),
}));

/** A text note which also contains information about who made the statement and when. */
export type Annotation = R4.Annotation;
export const Annotation: FhirSchema<Annotation> = element("Annotation", "A text note which also contains information about who made the statement and when.", () => ({
  author: choice({ Reference, string }, "Individual responsible for the annotation. Refers to: Practitioner, Patient, RelatedPerson, Organization."),
  time: one(dateTime, "When the annotation was made."),
  text: required(one(markdown, "The annotation - text content (as markdown).")),
}));

/** For referring to data content defined in other formats. */
export type Attachment = R4.Attachment;
export const Attachment: FhirSchema<Attachment> = element("Attachment", "For referring to data content defined in other formats.", () => ({
  contentType: one(code, "Mime type of the content, with charset etc."),
  language: one(code, "Human language of the content (BCP-47)."),
  data: one(base64Binary, "Data inline, base64ed."),
  url: one(url, "Uri where the data can be found."),
  size: one(unsignedInt, "Number of bytes of content (if url provided)."),
  hash: one(base64Binary, "Hash of the data (sha-1, base64ed)."),
  title: one(string, "Label to display in place of the data."),
  creation: one(dateTime, "Date attachment was first created."),
}));

/** Details for all kinds of technology mediated contact points for a person or organization, including telephone, email, etc. */
export type ContactPoint = R4.ContactPoint;
export const ContactPoint: FhirSchema<ContactPoint> = element("ContactPoint", "Details for all kinds of technology mediated contact points for a person or organization, including telephone, email, etc.", () => ({
  system: one(listedCode("phone", "fax", "email", "pager", "url", "sms", "other"), "Telecommunications form for contact point - what communications system is required to make use of the contact."),
  value: one(string, "The actual contact point details."),
  use: one(listedCode("home", "work", "temp", "old", "mobile"), "Identifies the purpose for the contact point."),
  rank: one(positiveInt, "Specify preferred order of use (1 = highest)."),
  period: one(Period, "Time period when the contact point was/is in use."),
}));

/** Specifies contact information for a person or organization. */
export type ContactDetail = R4.ContactDetail;
export const ContactDetail: FhirSchema<ContactDetail> = element("ContactDetail", "Specifies contact information for a person or organization.", () => ({
  name: one(string, "Name of an individual to contact."),
  telecom: many(ContactPoint, "Contact details for individual or organization."),
}));

/** A contributor to the content of a knowledge asset, including authors, editors, reviewers, and endorsers. */
export type Contributor = R4.Contributor;
export const Contributor: FhirSchema<Contributor> = element("Contributor", "A contributor to the content of a knowledge asset, including authors, editors, reviewers, and endorsers.", () => ({
  type: required(one(listedCode("author", "editor", "reviewer", "endorser"), "The type of contributor.")),
  name: required(one(string, "Who contributed the content.")),
  contact: many(ContactDetail, "Contact details of the contributor."),
}));

/** A measured amount (or an amount that can potentially be measured). */
export type Quantity = R4.Quantity;
export const Quantity: FhirSchema<Quantity> = element("Quantity", "A measured amount (or an amount that can potentially be measured).", () => ({
  value: one(decimal, "Numerical value (with implicit precision)."),
  comparator: one(listedCode("<", "<=", ">=", ">"), "How the value should be understood and represented - whether the actual value is greater or less than the stated value due to measurement issues; e.g. if the comparator is \"<\" , then the real value is < stated value."),
  unit: one(string, "Unit representation."),
  system: one(uri, "System that defines coded unit form."),
  code: one(code, "Coded form of the unit."),
}));

/** What codes are expected. */
export type DataRequirementCodeFilter = R4.DataRequirementCodeFilter;
export const DataRequirementCodeFilter: FhirSchema<DataRequirementCodeFilter> = element("DataRequirementCodeFilter", "What codes are expected.", () => ({
  path: one(string, "A code-valued attribute to filter on."),
  searchParam: one(string, "A coded (token) parameter to search on."),
  valueSet: one(canonical, "Valueset for the filter. Refers to: ValueSet."),
  code: many(Coding, "What code is expected."),
}));

/** What dates/date ranges are expected. */
export type DataRequirementDateFilter = R4.DataRequirementDateFilter;
export const DataRequirementDateFilter: FhirSchema<DataRequirementDateFilter> = element("DataRequirementDateFilter", "What dates/date ranges are expected.", () => ({
  path: one(string, "A date-valued attribute to filter on."),
  searchParam: one(string, "A date valued parameter to search on."),
  value: choice({ dateTime, Period, Duration: Quantity }, "The value of the filter, as a Period, DateTime, or Duration value."),
}));

/** Order of the results. */
export type DataRequirementSort = R4.DataRequirementSort;
export const DataRequirementSort: FhirSchema<DataRequirementSort> = element("DataRequirementSort", "Order of the results.", () => ({
  path: required(one(string, "The name of the attribute to perform the sort.")),
  direction: required(one(listedCode("ascending", "descending"), "The direction of the sort, ascending or descending.")),
}));

/** Describes a required data item for evaluation in terms of the type of data, and optional code or date-based filters of the data. */
export type DataRequirement = R4.DataRequirement;
export const DataRequirement: FhirSchema<DataRequirement> = element("DataRequirement", "Describes a required data item for evaluation in terms of the type of data, and optional code or date-based filters of the data.", () => ({
  type: required(one(listedCode("Address", "Age", "Annotation", "Attachment", "BackboneElement", "CodeableConcept", "Coding", "ContactDetail", "ContactPoint", "Contributor", "Count", "DataRequirement", "Distance", "Dosage", "Duration", "Element", "ElementDefinition", "Expression", "Extension", "HumanName", "Identifier", "MarketingStatus", "Meta", "Money", "MoneyQuantity", "Narrative", "ParameterDefinition", "Period", "Population", "ProdCharacteristic", "ProductShelfLife", "Quantity", "Range", "Ratio", "Reference", "RelatedArtifact", "SampledData", "Signature", "SimpleQuantity", "SubstanceAmount", "Timing", "TriggerDefinition", "UsageContext", "base64Binary", "boolean", "canonical", "code", "date", "dateTime", "decimal", "id", "instant", "integer", "markdown", "oid", "positiveInt", "string", "time", "unsignedInt", "uri", "url", "uuid", "xhtml", "Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription", "Type", "Any"), "The type of the required data.")),
  profile: many(canonical, "The profile of the required data. Refers to: StructureDefinition."),
  subject: choice({ CodeableConcept, Reference }, "E.g. Patient, Practitioner, RelatedPerson, Organization, Location, Device. Refers to: Group."),
  mustSupport: many(string, "Indicates specific structure elements that are referenced by the knowledge module."),
  codeFilter: many(DataRequirementCodeFilter),
  dateFilter: many(DataRequirementDateFilter),
  limit: one(positiveInt, "Number of results."),
  sort: many(DataRequirementSort),
}));

/** A set of ordered Quantities defined by a low and high limit. */
export type Range = R4.Range;
export const Range: FhirSchema<Range> = element("Range", "A set of ordered Quantities defined by a low and high limit.", () => ({
  low: one(Quantity, "Low limit."),
  high: one(Quantity, "High limit."),
}));

/** When the event is to occur. */
export type TimingRepeat = R4.TimingRepeat;
export const TimingRepeat: FhirSchema<TimingRepeat> = element("TimingRepeat", "When the event is to occur.", () => ({
  bounds: choice({ Duration: Quantity, Range, Period }, "Length/Range of lengths, or (Start and/or end) limits."),
  count: one(positiveInt, "Number of times to repeat."),
  countMax: one(positiveInt, "Maximum number of times to repeat."),
  duration: one(decimal, "How long when it happens."),
  durationMax: one(decimal, "How long when it happens (Max)."),
  durationUnit: one(listedCode("s", "min", "h", "d", "wk", "mo", "a"), "The units of time for the duration, in UCUM units."),
  frequency: one(positiveInt, "Event occurs frequency times per period."),
  frequencyMax: one(positiveInt, "Event occurs up to frequencyMax times per period."),
  period: one(decimal, "Event occurs frequency times per period."),
  periodMax: one(decimal, "Upper limit of period (3-4 hours)."),
  periodUnit: one(listedCode("s", "min", "h", "d", "wk", "mo", "a"), "The units of time for the period in UCUM units."),
  dayOfWeek: many(listedCode("mon", "tue", "wed", "thu", "fri", "sat", "sun"), "If one or more days of week is provided, then the action happens only on the specified day(s)."),
  timeOfDay: many(time, "Time of day for action."),
  when: many(listedCode("MORN", "MORN.early", "MORN.late", "NOON", "AFT", "AFT.early", "AFT.late", "EVE", "EVE.early", "EVE.late", "NIGHT", "PHS", "HS", "WAKE", "C", "CM", "CD", "CV", "AC", "ACM", "ACD", "ACV", "PC", "PCM", "PCD", "PCV"), "Code for time period of occurrence."),
  offset: one(unsignedInt, "Minutes from event (before or after)."),
}));

/** Specifies an event that may occur multiple times. */
export type Timing = R4.Timing;
export const Timing: FhirSchema<Timing> = backbone("Timing", "Specifies an event that may occur multiple times.", () => ({
  event: many(dateTime, "When the event occurs."),
  repeat: one(TimingRepeat),
  code: one(CodeableConcept, "A code for the timing schedule (or just text in code.text)."),
}));

/** A relationship of two Quantity values - expressed as a numerator and a denominator. */
export type Ratio = R4.Ratio;
export const Ratio: FhirSchema<Ratio> = element("Ratio", "A relationship of two Quantity values - expressed as a numerator and a denominator.", () => ({
  numerator: one(Quantity, "Numerator value."),
  denominator: one(Quantity, "Denominator value."),
}));

/** Amount of medication administered. */
export type DosageDoseAndRate = R4.DosageDoseAndRate;
export const DosageDoseAndRate: FhirSchema<DosageDoseAndRate> = element("DosageDoseAndRate", "Amount of medication administered.", () => ({
  type: one(CodeableConcept, "The kind of dose or rate specified."),
  dose: choice({ Range, Quantity }, "Amount of medication per dose."),
  rate: choice({ Ratio, Range, Quantity }, "Amount of medication per unit of time."),
}));

/** Indicates how the medication is/was taken or should be taken by the patient. */
export type Dosage = R4.Dosage;
export const Dosage: FhirSchema<Dosage> = backbone("Dosage", "Indicates how the medication is/was taken or should be taken by the patient.", () => ({
  sequence: one(integer, "The order of the dosage instructions."),
  text: one(string, "Free text dosage instructions e.g. SIG."),
  additionalInstruction: many(CodeableConcept, "Supplemental instruction or warnings to the patient - e.g. \"with meals\", \"may cause drowsiness\"."),
  patientInstruction: one(string, "Patient or consumer oriented instructions."),
  timing: one(Timing, "When medication should be administered."),
  asNeeded: choice({ boolean, CodeableConcept }, "Take \"as needed\" (for x)."),
  site: one(CodeableConcept, "Body site to administer to."),
  route: one(CodeableConcept, "How drug should enter body."),
  method: one(CodeableConcept, "Technique for administering medication."),
  doseAndRate: many(DosageDoseAndRate),
  maxDosePerPeriod: one(Ratio, "Upper limit on medication per unit of time."),
  maxDosePerAdministration: one(Quantity, "Upper limit on medication per administration."),
  maxDosePerLifetime: one(Quantity, "Upper limit on medication per lifetime of the patient."),
}));

/** A human's name with the ability to identify parts and usage. */
export type HumanName = R4.HumanName;
export const HumanName: FhirSchema<HumanName> = element("HumanName", "A human's name with the ability to identify parts and usage.", () => ({
  use: one(listedCode("usual", "official", "temp", "nickname", "anonymous", "old", "maiden"), "Identifies the purpose for this name."),
  text: one(string, "Text representation of the full name."),
  family: one(string, "Family name (often called 'Surname')."),
  given: many(string, "Given names (not always 'first')."),
  prefix: many(string, "Parts that come before the name."),
  suffix: many(string, "Parts that come after the name."),
  period: one(Period, "Time period when name was/is in use."),
}));

/** An amount of economic utility in some recognized currency. */
export type Money = R4.Money;
export const Money: FhirSchema<Money> = element("Money", "An amount of economic utility in some recognized currency.", () => ({
  value: one(decimal, "Numerical value (with implicit precision)."),
  currency: one(code, "ISO 4217 Currency Code."),
}));

/** A series of measurements taken by a device, with upper and lower limits. */
export type SampledData = R4.SampledData;
export const SampledData: FhirSchema<SampledData> = element("SampledData", "A series of measurements taken by a device, with upper and lower limits.", () => ({
  origin: required(one(Quantity, "Zero value and units.")),
  period: required(one(decimal, "Number of milliseconds between samples.")),
  factor: one(decimal, "Multiply data by this before adding to origin."),
  lowerLimit: one(decimal, "Lower limit of detection."),
  upperLimit: one(decimal, "Upper limit of detection."),
  dimensions: required(one(positiveInt, "Number of sample points at each time point.")),
  data: one(string, "A series of data points which are decimal values separated by a single space (character u20)."),
}));

/** A signature along with supporting context. */
export type Signature = R4.Signature;
export const Signature: FhirSchema<Signature> = element("Signature", "A signature along with supporting context.", () => ({
  type: required(many(Coding, "Indication of the reason the entity signed the object(s).")),
  when: required(one(instant, "When the signature was created.")),
  who: required(one(Reference, "Who signed. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization.")),
  onBehalfOf: one(Reference, "The party represented. Refers to: Practitioner, PractitionerRole, RelatedPerson, Patient, Device, Organization."),
  targetFormat: one(code, "The technical format of the signed resources."),
  sigFormat: one(code, "The technical format of the signature."),
  data: one(base64Binary, "The actual signature content (XML DigSig."),
}));

/** A expression that is evaluated in a specified context and returns a value. */
export type Expression = R4.Expression;
export const Expression: FhirSchema<Expression> = element("Expression", "A expression that is evaluated in a specified context and returns a value.", () => ({
  description: one(string, "Natural language description of the condition."),
  name: one(id, "Short name assigned to expression for reuse."),
  language: required(one(code, "The media type of the language for the expression.")),
  expression: one(string, "Expression in specified language."),
  reference: one(uri, "Where the expression is found."),
}));

/** The parameters to the module. */
export type ParameterDefinition = R4.ParameterDefinition;
export const ParameterDefinition: FhirSchema<ParameterDefinition> = element("ParameterDefinition", "The parameters to the module.", () => ({
  name: one(code, "Name used to access the parameter value."),
  use: required(one(listedCode("in", "out"), "Whether the parameter is input or output for the module.")),
  min: one(integer, "Minimum cardinality."),
  max: one(string, "Maximum cardinality (a number of *)."),
  documentation: one(string, "A brief description of the parameter."),
  type: required(one(listedCode("Address", "Age", "Annotation", "Attachment", "BackboneElement", "CodeableConcept", "Coding", "ContactDetail", "ContactPoint", "Contributor", "Count", "DataRequirement", "Distance", "Dosage", "Duration", "Element", "ElementDefinition", "Expression", "Extension", "HumanName", "Identifier", "MarketingStatus", "Meta", "Money", "MoneyQuantity", "Narrative", "ParameterDefinition", "Period", "Population", "ProdCharacteristic", "ProductShelfLife", "Quantity", "Range", "Ratio", "Reference", "RelatedArtifact", "SampledData", "Signature", "SimpleQuantity", "SubstanceAmount", "Timing", "TriggerDefinition", "UsageContext", "base64Binary", "boolean", "canonical", "code", "date", "dateTime", "decimal", "id", "instant", "integer", "markdown", "oid", "positiveInt", "string", "time", "unsignedInt", "uri", "url", "uuid", "xhtml", "Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription", "Type", "Any"), "What type of value.")),
  profile: one(canonical, "What profile the value is expected to be. Refers to: StructureDefinition."),
}));

/** Related artifacts such as additional documentation, justification, or bibliographic references. */
export type RelatedArtifact = R4.RelatedArtifact;
export const RelatedArtifact: FhirSchema<RelatedArtifact> = element("RelatedArtifact", "Related artifacts such as additional documentation, justification, or bibliographic references.", () => ({
  type: required(one(listedCode("documentation", "justification", "citation", "predecessor", "successor", "derived-from", "depends-on", "composed-of"), "The type of relationship to the related artifact.")),
  label: one(string, "Short label."),
  display: one(string, "Brief description of the related artifact."),
  citation: one(markdown, "Bibliographic citation for the artifact."),
  url: one(url, "Where the artifact can be accessed."),
  document: one(Attachment, "What document is being referenced."),
  resource: one(canonical, "What resource is being referenced."),
}));

/** A description of a triggering event. */
export type TriggerDefinition = R4.TriggerDefinition;
export const TriggerDefinition: FhirSchema<TriggerDefinition> = element("TriggerDefinition", "A description of a triggering event.", () => ({
  type: required(one(listedCode("named-event", "periodic", "data-changed", "data-added", "data-modified", "data-removed", "data-accessed", "data-access-ended"), "The type of triggering event.")),
  name: one(string, "Name or URI that identifies the event."),
  timing: choice({ Timing, Reference, date, dateTime }, "Timing of the event. Refers to: Schedule."),
  data: many(DataRequirement, "Triggering data of the event (multiple = 'and')."),
  condition: one(Expression, "Whether the event triggers (boolean expression)."),
}));

/** Specifies clinical/business/etc. metadata that can be used to retrieve, index and/or categorize an artifact. */
export type UsageContext = R4.UsageContext;
export const UsageContext: FhirSchema<UsageContext> = element("UsageContext", "Specifies clinical/business/etc. metadata that can be used to retrieve, index and/or categorize an artifact.", () => ({
  code: required(one(Coding, "Type of context being specified.")),
  value: required(choice({ CodeableConcept, Quantity, Range, Reference }, "Value that defines the context. Refers to: PlanDefinition, ResearchStudy, InsurancePlan, HealthcareService, Group, Location, Organization.")),
}));

/** The metadata about a resource. */
export type Meta = R4.Meta;
export const Meta: FhirSchema<Meta> = element("Meta", "The metadata about a resource.", () => ({
  versionId: one(id, "Version specific identifier."),
  lastUpdated: one(instant, "When the resource version last changed."),
  source: one(uri, "Identifies where the resource comes from."),
  profile: many(canonical, "Profiles this resource claims to conform to. Refers to: StructureDefinition."),
  security: many(Coding, "Security Labels applied to this resource."),
  tag: many(Coding, "Tags applied to this resource."),
}));

/** Element values that are used to distinguish the slices. */
export type ElementDefinitionSlicingDiscriminator = R4.ElementDefinitionSlicingDiscriminator;
export const ElementDefinitionSlicingDiscriminator: FhirSchema<ElementDefinitionSlicingDiscriminator> = element("ElementDefinitionSlicingDiscriminator", "Element values that are used to distinguish the slices.", () => ({
  type: required(one(listedCode("value", "exists", "pattern", "type", "profile"), "How the element value is interpreted when discrimination is evaluated.")),
  path: required(one(string, "Path to element value.")),
}));

/** This element is sliced - slices follow. */
export type ElementDefinitionSlicing = R4.ElementDefinitionSlicing;
export const ElementDefinitionSlicing: FhirSchema<ElementDefinitionSlicing> = element("ElementDefinitionSlicing", "This element is sliced - slices follow.", () => ({
  discriminator: many(ElementDefinitionSlicingDiscriminator),
  description: one(string, "Text description of how slicing works (or not)."),
  ordered: one(boolean, "If elements must be in same order as slices."),
  rules: required(one(listedCode("closed", "open", "openAtEnd"), "Whether additional slices are allowed or not.")),
}));

/** Base definition information for tools. */
export type ElementDefinitionBase = R4.ElementDefinitionBase;
export const ElementDefinitionBase: FhirSchema<ElementDefinitionBase> = element("ElementDefinitionBase", "Base definition information for tools.", () => ({
  path: required(one(string, "Path that identifies the base element.")),
  min: required(one(unsignedInt, "Min cardinality of the base element.")),
  max: required(one(string, "Max cardinality of the base element.")),
}));

/** Data type and Profile for this element. */
export type ElementDefinitionType = R4.ElementDefinitionType;
export const ElementDefinitionType: FhirSchema<ElementDefinitionType> = element("ElementDefinitionType", "Data type and Profile for this element.", () => ({
  code: required(one(uri, "Data type or Resource (reference to definition).")),
  profile: many(canonical, "Profiles (StructureDefinition or IG) - one must apply. Refers to: StructureDefinition, ImplementationGuide."),
  targetProfile: many(canonical, "Profile (StructureDefinition or IG) on the Reference/canonical target - one must apply. Refers to: StructureDefinition, ImplementationGuide."),
  aggregation: many(listedCode("contained", "referenced", "bundled"), "If the type is a reference to another resource, how the resource is or can be aggregated - is it a contained resource, or a reference, and if the context is a bundle, is it included in the bundle."),
  versioning: one(listedCode("either", "independent", "specific"), "Whether this reference needs to be version specific or version independent, or whether either can be used."),
}));

/** Example value (as defined for type). */
export type ElementDefinitionExample = R4.ElementDefinitionExample;
export const ElementDefinitionExample: FhirSchema<ElementDefinitionExample> = element("ElementDefinitionExample", "Example value (as defined for type).", () => ({
  label: required(one(string, "Describes the purpose of this example.")),
  value: required(choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Value of Example (one of allowed types).")),
}));

/** Condition that must evaluate to true. */
export type ElementDefinitionConstraint = R4.ElementDefinitionConstraint;
export const ElementDefinitionConstraint: FhirSchema<ElementDefinitionConstraint> = element("ElementDefinitionConstraint", "Condition that must evaluate to true.", () => ({
  key: required(one(id, "Target of 'condition' reference above.")),
  requirements: one(string, "Why this constraint is necessary or appropriate."),
  severity: required(one(listedCode("error", "warning"), "Identifies the impact constraint violation has on the conformance of the instance.")),
  human: required(one(string, "Human description of constraint.")),
  expression: one(string, "FHIRPath expression of constraint."),
  xpath: one(string, "XPath expression of constraint."),
  source: one(canonical, "Reference to original source of constraint. Refers to: StructureDefinition."),
}));

/** ValueSet details if this is coded. */
export type ElementDefinitionBinding = R4.ElementDefinitionBinding;
export const ElementDefinitionBinding: FhirSchema<ElementDefinitionBinding> = element("ElementDefinitionBinding", "ValueSet details if this is coded.", () => ({
  strength: required(one(listedCode("required", "extensible", "preferred", "example"), "Indicates the degree of conformance expectations associated with this binding - that is, the degree to which the provided value set must be adhered to in the instances.")),
  description: one(string, "Human explanation of the value set."),
  valueSet: one(canonical, "Source of value set. Refers to: ValueSet."),
}));

/** Map element to another set of definitions. */
export type ElementDefinitionMapping = R4.ElementDefinitionMapping;
export const ElementDefinitionMapping: FhirSchema<ElementDefinitionMapping> = element("ElementDefinitionMapping", "Map element to another set of definitions.", () => ({
  identity: required(one(id, "Reference to mapping declaration.")),
  language: one(code, "Computable language of mapping."),
  map: required(one(string, "Details of the mapping.")),
  comment: one(string, "Comments about the mapping or its use."),
}));

/** Captures constraints on each element within the resource, profile, or extension. */
export type ElementDefinition = R4.ElementDefinition;
export const ElementDefinition: FhirSchema<ElementDefinition> = backbone("ElementDefinition", "Captures constraints on each element within the resource, profile, or extension.", () => ({
  path: required(one(string, "Path of the element in the hierarchy of elements.")),
  representation: many(listedCode("xmlAttr", "xmlText", "typeAttr", "cdaText", "xhtml"), "Codes that define how this element is represented in instances, when the deviation varies from the normal case."),
  sliceName: one(string, "Name for this particular element (in a set of slices)."),
  sliceIsConstraining: one(boolean, "If this slice definition constrains an inherited slice definition (or not)."),
  label: one(string, "Name for element to display with or prompt for element."),
  code: many(Coding, "Corresponding codes in terminologies."),
  slicing: one(ElementDefinitionSlicing),
  short: one(string, "Concise definition for space-constrained presentation."),
  definition: one(markdown, "Full formal definition as narrative text."),
  comment: one(markdown, "Comments about the use of this element."),
  requirements: one(markdown, "Why this resource has been created."),
  alias: many(string, "Other names."),
  min: one(unsignedInt, "Minimum Cardinality."),
  max: one(string, "Maximum Cardinality (a number or *)."),
  base: one(ElementDefinitionBase),
  contentReference: one(uri, "Reference to definition of content for the element."),
  type: many(ElementDefinitionType),
  defaultValue: choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Specified value if missing from instance."),
  meaningWhenMissing: one(markdown, "Implicit meaning when this element is missing."),
  orderMeaning: one(string, "What the order of the elements means."),
  fixed: choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Value must be exactly this."),
  pattern: choice({ base64Binary, boolean, canonical, code, date, dateTime, decimal, id, instant, integer, markdown, oid, positiveInt, string, time, unsignedInt, uri, url, uuid, Address, Age: Quantity, Annotation, Attachment, CodeableConcept, Coding, ContactPoint, Count: Quantity, Distance: Quantity, Duration: Quantity, HumanName, Identifier, Money, Period, Quantity, Range, Ratio, Reference, SampledData, Signature, Timing, ContactDetail, Contributor, DataRequirement, Expression, ParameterDefinition, RelatedArtifact, TriggerDefinition, UsageContext, Dosage, Meta }, "Value must have at least these property values."),
  example: many(ElementDefinitionExample),
  minValue: choice({ date, dateTime, instant, time, decimal, integer, positiveInt, unsignedInt, Quantity }, "Minimum Allowed Value (for some types)."),
  maxValue: choice({ date, dateTime, instant, time, decimal, integer, positiveInt, unsignedInt, Quantity }, "Maximum Allowed Value (for some types)."),
  maxLength: one(integer, "Max length for strings."),
  condition: many(id, "Reference to invariant about presence."),
  constraint: many(ElementDefinitionConstraint),
  mustSupport: one(boolean, "If the element must be supported."),
  isModifier: one(boolean, "If this modifies the meaning of other elements."),
  isModifierReason: one(string, "Reason that this element is marked as a modifier."),
  isSummary: one(boolean, "Include when _summary = true?"),
  binding: one(ElementDefinitionBinding),
  mapping: many(ElementDefinitionMapping),
}));

/** The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available. */
export type MarketingStatus = R4.MarketingStatus;
export const MarketingStatus: FhirSchema<MarketingStatus> = backbone("MarketingStatus", "The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available.", () => ({
  country: required(one(CodeableConcept, "The country in which the marketing authorisation has been granted shall be specified It should be specified using the ISO 3166 ‑ 1 alpha-2 code elements.")),
  jurisdiction: one(CodeableConcept, "Where a Medicines Regulatory Agency has granted a marketing authorisation for which specific provisions within a jurisdiction apply, the jurisdiction can be specified using an appropriate controlled terminology The controlled term and the controlled term identifier shall be specified."),
  status: required(one(CodeableConcept, "This attribute provides information on the status of the marketing of the medicinal product See ISO/TS 20443 for more information and examples.")),
  dateRange: required(one(Period, "The date when the Medicinal Product is placed on the market by the Marketing Authorisation Holder (or where applicable, the manufacturer/distributor) in a country and/or jurisdiction shall be provided A complete date consisting of day, month and year shall be specified using the ISO 8601 date format NOTE “Placed on the market” refers to the release of the Medicinal Product into the distribution chain.")),
  restoreDate: one(dateTime, "The date when the Medicinal Product is placed on the market by the Marketing Authorisation Holder (or where applicable, the manufacturer/distributor) in a country and/or jurisdiction shall be provided A complete date consisting of day, month and year shall be specified using the ISO 8601 date format NOTE “Placed on the market” refers to the release of the Medicinal Product into the distribution chain."),
}));

/** A human-readable summary of the resource conveying the essential clinical and business information for the resource. */
export type Narrative = R4.Narrative;
export const Narrative: FhirSchema<Narrative> = element("Narrative", "A human-readable summary of the resource conveying the essential clinical and business information for the resource.", () => ({
  status: required(one(listedCode("generated", "extensions", "additional", "empty"), "The status of the narrative - whether it's entirely generated (from just the defined data or the extensions too), or whether a human authored it and it may contain additional data.")),
  div: required(one(xhtml, "Limited xhtml content.")),
}));

/** A populatioof people with some set of grouping criteria. */
export type Population = R4.Population;
export const Population: FhirSchema<Population> = backbone("Population", "A populatioof people with some set of grouping criteria.", () => ({
  age: choice({ Range, CodeableConcept }, "The age of the specific population."),
  gender: one(CodeableConcept, "The gender of the specific population."),
  race: one(CodeableConcept, "Race of the specific population."),
  physiologicalCondition: one(CodeableConcept, "The existing physiological conditions of the specific population to which this applies."),
}));

/** The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available. */
export type ProdCharacteristic = R4.ProdCharacteristic;
export const ProdCharacteristic: FhirSchema<ProdCharacteristic> = backbone("ProdCharacteristic", "The marketing status describes the date when a medicinal product is actually put on the market or the date as of which it is no longer available.", () => ({
  height: one(Quantity, "Where applicable, the height can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used."),
  width: one(Quantity, "Where applicable, the width can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used."),
  depth: one(Quantity, "Where applicable, the depth can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used."),
  weight: one(Quantity, "Where applicable, the weight can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used."),
  nominalVolume: one(Quantity, "Where applicable, the nominal volume can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used."),
  externalDiameter: one(Quantity, "Where applicable, the external diameter can be specified using a numerical value and its unit of measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used."),
  shape: one(string, "Where applicable, the shape can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used."),
  color: many(string, "Where applicable, the color can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used."),
  imprint: many(string, "Where applicable, the imprint can be specified as text."),
  image: many(Attachment, "Where applicable, the image can be provided The format of the image attachment shall be specified by regional implementations."),
  scoring: one(CodeableConcept, "Where applicable, the scoring can be specified An appropriate controlled vocabulary shall be used The term and the term identifier shall be used."),
}));

/** The shelf-life and storage information for a medicinal product item or container can be described using this class. */
export type ProductShelfLife = R4.ProductShelfLife;
export const ProductShelfLife: FhirSchema<ProductShelfLife> = backbone("ProductShelfLife", "The shelf-life and storage information for a medicinal product item or container can be described using this class.", () => ({
  identifier: one(Identifier, "Unique identifier for the packaged Medicinal Product."),
  type: required(one(CodeableConcept, "This describes the shelf life, taking into account various scenarios such as shelf life of the packaged Medicinal Product itself, shelf life after transformation where necessary and shelf life after the first opening of a bottle, etc.")),
  period: required(one(Quantity, "The shelf life time period can be specified using a numerical value for the period of time and its unit of time measurement The unit of measurement shall be specified in accordance with ISO 11240 and the resulting terminology The symbol and the symbol identifier shall be used.")),
  specialPrecautionsForStorage: many(CodeableConcept, "Special precautions for storage, if any, can be specified using an appropriate controlled vocabulary The controlled term and the controlled term identifier shall be specified."),
}));

/** Reference range of possible or expected values. */
export type SubstanceAmountReferenceRange = R4.SubstanceAmountReferenceRange;
export const SubstanceAmountReferenceRange: FhirSchema<SubstanceAmountReferenceRange> = element("SubstanceAmountReferenceRange", "Reference range of possible or expected values.", () => ({
  lowLimit: one(Quantity, "Lower limit possible or expected."),
  highLimit: one(Quantity, "Upper limit possible or expected."),
}));

/** Chemical substances are a single substance type whose primary defining element is the molecular structure. */
export type SubstanceAmount = R4.SubstanceAmount;
export const SubstanceAmount: FhirSchema<SubstanceAmount> = backbone("SubstanceAmount", "Chemical substances are a single substance type whose primary defining element is the molecular structure.", () => ({
  amount: choice({ Quantity, Range, string }, "Used to capture quantitative values for a variety of elements."),
  amountType: one(CodeableConcept, "Most elements that require a quantitative value will also have a field called amount type."),
  amountText: one(string, "A textual comment on a numeric value."),
  referenceRange: one(SubstanceAmountReferenceRange),
}));

