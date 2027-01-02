// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, choice, date, dateTime, decimal, integer, itself, listedCode, many, markdown, one, required, string, time, uri } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Coding, ContactDetail, Identifier, Period, Quantity, Reference, UsageContext } from './datatypes';

/** Only allow data when. */
export type QuestionnaireItemEnableWhen = R4.QuestionnaireItemEnableWhen;
export const QuestionnaireItemEnableWhen: FhirSchema<QuestionnaireItemEnableWhen> = backbone("QuestionnaireItemEnableWhen", "Only allow data when.", () => ({
  question: required(one(string, "Question that determines whether item is enabled.")),
  operator: required(one(listedCode("exists", "=", "!=", ">", "<", ">=", "<="), "Specifies the criteria by which the question is enabled.")),
  answer: required(choice({ boolean, decimal, integer, date, dateTime, time, string, Coding, Quantity, Reference }, "Value for question comparison based on operator.")),
}));

/** Permitted answer. */
export type QuestionnaireItemAnswerOption = R4.QuestionnaireItemAnswerOption;
export const QuestionnaireItemAnswerOption: FhirSchema<QuestionnaireItemAnswerOption> = backbone("QuestionnaireItemAnswerOption", "Permitted answer.", () => ({
  value: required(choice({ integer, date, time, string, Coding, Reference }, "Answer value.")),
  initialSelected: one(boolean, "Whether option is selected by default."),
}));

/** Initial value(s) when item is first rendered. */
export type QuestionnaireItemInitial = R4.QuestionnaireItemInitial;
export const QuestionnaireItemInitial: FhirSchema<QuestionnaireItemInitial> = backbone("QuestionnaireItemInitial", "Initial value(s) when item is first rendered.", () => ({
  value: required(choice({ boolean, decimal, integer, date, dateTime, time, string, uri, Attachment, Coding, Quantity, Reference }, "Actual value for initializing the question.")),
}));

/** Questions and sections within the Questionnaire. */
export type QuestionnaireItem = R4.QuestionnaireItem;
export const QuestionnaireItem: FhirSchema<QuestionnaireItem> = backbone("QuestionnaireItem", "Questions and sections within the Questionnaire.", () => ({
  linkId: required(one(string, "Unique id for item in questionnaire.")),
  definition: one(uri, "ElementDefinition - details for the item."),
  code: many(Coding, "Corresponding concept for this item in a terminology."),
  prefix: one(string, "E.g. \"1(a)\", \"2.5.3\"."),
  text: one(string, "Primary text for the item."),
  type: required(one(listedCode("group", "display", "question", "boolean", "decimal", "integer", "date", "dateTime", "time", "string", "text", "url", "choice", "open-choice", "attachment", "reference", "quantity"), "The type of questionnaire item this is - whether text for display, a grouping of other items or a particular type of data to be captured (string, integer, coded choice, etc.).")),
  enableWhen: many(QuestionnaireItemEnableWhen),
  enableBehavior: one(listedCode("all", "any"), "Controls how multiple enableWhen values are interpreted - whether all or any must be true."),
  required: one(boolean, "Whether the item must be included in data results."),
  repeats: one(boolean, "Whether the item may repeat."),
  readOnly: one(boolean, "Don't allow human editing."),
  maxLength: one(integer, "No more than this many characters."),
  answerValueSet: one(canonical, "Valueset containing permitted answers. Refers to: ValueSet."),
  answerOption: many(QuestionnaireItemAnswerOption),
  initial: many(QuestionnaireItemInitial),
  item: many(itself("QuestionnaireItem"), "Nested questionnaire items."),
}));

/** A structured set of questions intended to guide the collection of answers from end-users. */
export type Questionnaire = R4.Questionnaire;
export const Questionnaire: FhirSchema<Questionnaire> = domainResource("Questionnaire", "A structured set of questions intended to guide the collection of answers from end-users.", () => ({
  url: one(uri, "Canonical identifier for this questionnaire, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the questionnaire."),
  version: one(string, "Business version of the questionnaire."),
  name: one(string, "Name for this questionnaire (computer friendly)."),
  title: one(string, "Name for this questionnaire (human friendly)."),
  derivedFrom: many(canonical, "Instantiates protocol or definition. Refers to: Questionnaire."),
  status: required(one(listedCode("draft", "active", "retired", "unknown"), "The status of this questionnaire.")),
  experimental: one(boolean, "For testing purposes, not real usage."),
  subjectType: many(listedCode("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Resource that can be subject of QuestionnaireResponse."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the questionnaire."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for questionnaire (if applicable)."),
  purpose: one(markdown, "Why this questionnaire is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  approvalDate: one(date, "When the questionnaire was approved by publisher."),
  lastReviewDate: one(date, "When the questionnaire was last reviewed."),
  effectivePeriod: one(Period, "When the questionnaire is expected to be used."),
  code: many(Coding, "Concept that represents the overall questionnaire."),
  item: many(QuestionnaireItem),
}));

