// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, date, dateTime, decimal, integer, itself, many, markdown, one, oneOf, string, time, uri } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Coding, ContactDetail, Identifier, Period, Quantity, Reference, UsageContext } from './datatypes';

/** Only allow data when. */
export type QuestionnaireItemEnableWhen = R4.QuestionnaireItemEnableWhen;
export const QuestionnaireItemEnableWhen: FhirSchema<QuestionnaireItemEnableWhen> = backbone("QuestionnaireItemEnableWhen", "Only allow data when.", () => ({
  question: one(string, "Question that determines whether item is enabled."),
  operator: one(oneOf("exists", "=", "!=", ">", "<", ">=", "<="), "Specifies the criteria by which the question is enabled."),
  answerBoolean: one(boolean, "Value for question comparison based on operator."),
  answerDecimal: one(decimal, "Value for question comparison based on operator."),
  answerInteger: one(integer, "Value for question comparison based on operator."),
  answerDate: one(date, "Value for question comparison based on operator."),
  answerDateTime: one(dateTime, "Value for question comparison based on operator."),
  answerTime: one(time, "Value for question comparison based on operator."),
  answerString: one(string, "Value for question comparison based on operator."),
  answerCoding: one(Coding, "Value for question comparison based on operator."),
  answerQuantity: one(Quantity, "Value for question comparison based on operator."),
  answerReference: one(Reference, "Value for question comparison based on operator."),
}), { required: ["question", "operator"], requiredChoices: { "answer[x]": ["answerBoolean", "answerDecimal", "answerInteger", "answerDate", "answerDateTime", "answerTime", "answerString", "answerCoding", "answerQuantity", "answerReference"] } });

/** Permitted answer. */
export type QuestionnaireItemAnswerOption = R4.QuestionnaireItemAnswerOption;
export const QuestionnaireItemAnswerOption: FhirSchema<QuestionnaireItemAnswerOption> = backbone("QuestionnaireItemAnswerOption", "Permitted answer.", () => ({
  valueInteger: one(integer, "Answer value."),
  valueDate: one(date, "Answer value."),
  valueTime: one(time, "Answer value."),
  valueString: one(string, "Answer value."),
  valueCoding: one(Coding, "Answer value."),
  valueReference: one(Reference, "Answer value."),
  initialSelected: one(boolean, "Whether option is selected by default."),
}), { requiredChoices: { "value[x]": ["valueInteger", "valueDate", "valueTime", "valueString", "valueCoding", "valueReference"] } });

/** Initial value(s) when item is first rendered. */
export type QuestionnaireItemInitial = R4.QuestionnaireItemInitial;
export const QuestionnaireItemInitial: FhirSchema<QuestionnaireItemInitial> = backbone("QuestionnaireItemInitial", "Initial value(s) when item is first rendered.", () => ({
  valueBoolean: one(boolean, "Actual value for initializing the question."),
  valueDecimal: one(decimal, "Actual value for initializing the question."),
  valueInteger: one(integer, "Actual value for initializing the question."),
  valueDate: one(date, "Actual value for initializing the question."),
  valueDateTime: one(dateTime, "Actual value for initializing the question."),
  valueTime: one(time, "Actual value for initializing the question."),
  valueString: one(string, "Actual value for initializing the question."),
  valueUri: one(uri, "Actual value for initializing the question."),
  valueAttachment: one(Attachment, "Actual value for initializing the question."),
  valueCoding: one(Coding, "Actual value for initializing the question."),
  valueQuantity: one(Quantity, "Actual value for initializing the question."),
  valueReference: one(Reference, "Actual value for initializing the question."),
}), { requiredChoices: { "value[x]": ["valueBoolean", "valueDecimal", "valueInteger", "valueDate", "valueDateTime", "valueTime", "valueString", "valueUri", "valueAttachment", "valueCoding", "valueQuantity", "valueReference"] } });

/** Questions and sections within the Questionnaire. */
export type QuestionnaireItem = R4.QuestionnaireItem;
export const QuestionnaireItem: FhirSchema<QuestionnaireItem> = backbone("QuestionnaireItem", "Questions and sections within the Questionnaire.", () => ({
  linkId: one(string, "Unique id for item in questionnaire."),
  definition: one(uri, "ElementDefinition - details for the item."),
  code: many(Coding, "Corresponding concept for this item in a terminology."),
  prefix: one(string, "E.g. \"1(a)\", \"2.5.3\"."),
  text: one(string, "Primary text for the item."),
  type: one(oneOf("group", "display", "question", "boolean", "decimal", "integer", "date", "dateTime", "time", "string", "text", "url", "choice", "open-choice", "attachment", "reference", "quantity"), "The type of questionnaire item this is - whether text for display, a grouping of other items or a particular type of data to be captured (string, integer, coded choice, etc.)."),
  enableWhen: many(QuestionnaireItemEnableWhen, "Only allow data when."),
  enableBehavior: one(oneOf("all", "any"), "Controls how multiple enableWhen values are interpreted - whether all or any must be true."),
  required: one(boolean, "Whether the item must be included in data results."),
  repeats: one(boolean, "Whether the item may repeat."),
  readOnly: one(boolean, "Don't allow human editing."),
  maxLength: one(integer, "No more than this many characters."),
  answerValueSet: one(canonical, "Valueset containing permitted answers. Refers to: ValueSet."),
  answerOption: many(QuestionnaireItemAnswerOption, "Permitted answer."),
  initial: many(QuestionnaireItemInitial, "Initial value(s) when item is first rendered."),
  item: many(itself("QuestionnaireItem"), "Nested questionnaire items."),
}), { required: ["linkId", "type"] });

/** A structured set of questions intended to guide the collection of answers from end-users. */
export type Questionnaire = R4.Questionnaire;
export const Questionnaire: FhirSchema<Questionnaire> = domainResource("Questionnaire", "A structured set of questions intended to guide the collection of answers from end-users.", () => ({
  url: one(uri, "Canonical identifier for this questionnaire, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the questionnaire."),
  version: one(string, "Business version of the questionnaire."),
  name: one(string, "Name for this questionnaire (computer friendly)."),
  title: one(string, "Name for this questionnaire (human friendly)."),
  derivedFrom: many(canonical, "Instantiates protocol or definition. Refers to: Questionnaire."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this questionnaire."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  subjectType: many(oneOf("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Resource that can be subject of QuestionnaireResponse."),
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
  item: many(QuestionnaireItem, "Questions and sections within the Questionnaire."),
}), { required: ["status"] });

