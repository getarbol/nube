// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, many, markdown, one, oneOf, string, unsignedInt, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, UsageContext } from './datatypes';

/** Resource(s) that are the subject of the event. */
export type MessageDefinitionFocus = R4.MessageDefinitionFocus;
export const MessageDefinitionFocus: FhirSchema<MessageDefinitionFocus> = backbone("MessageDefinitionFocus", "Resource(s) that are the subject of the event.", () => ({
  code: one(oneOf("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Type of resource."),
  profile: one(canonical, "Profile that must be adhered to by focus. Refers to: StructureDefinition."),
  min: one(unsignedInt, "Minimum number of focuses of this type."),
  max: one(string, "Maximum number of focuses of this type."),
}), { required: ["code", "min"] });

/** Responses to this message. */
export type MessageDefinitionAllowedResponse = R4.MessageDefinitionAllowedResponse;
export const MessageDefinitionAllowedResponse: FhirSchema<MessageDefinitionAllowedResponse> = backbone("MessageDefinitionAllowedResponse", "Responses to this message.", () => ({
  message: one(canonical, "Reference to allowed message definition response. Refers to: MessageDefinition."),
  situation: one(markdown, "When should this response be used."),
}), { required: ["message"] });

/** Defines the characteristics of a message that can be shared between systems, including the type of event that initiates the message, the content to be transmitted and what response(s), if any, are permitted. */
export type MessageDefinition = R4.MessageDefinition;
export const MessageDefinition: FhirSchema<MessageDefinition> = domainResource("MessageDefinition", "Defines the characteristics of a message that can be shared between systems, including the type of event that initiates the message, the content to be transmitted and what response(s), if any, are permitted.", () => ({
  url: one(uri, "Business Identifier for a given MessageDefinition."),
  identifier: many(Identifier, "Primary key for the message definition on a given server."),
  version: one(string, "Business version of the message definition."),
  name: one(string, "Name for this message definition (computer friendly)."),
  title: one(string, "Name for this message definition (human friendly)."),
  replaces: many(canonical, "Takes the place of. Refers to: MessageDefinition."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this message definition."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the message definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for message definition (if applicable)."),
  purpose: one(markdown, "Why this message definition is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  base: one(canonical, "Definition this one is based on. Refers to: MessageDefinition."),
  parent: many(canonical, "Protocol/workflow this is part of. Refers to: ActivityDefinition, PlanDefinition."),
  eventCoding: one(Coding, "Event code or link to the EventDefinition."),
  eventUri: one(uri, "Event code or link to the EventDefinition."),
  category: one(oneOf("consequence", "currency", "notification"), "The impact of the content of the message."),
  focus: many(MessageDefinitionFocus, "Resource(s) that are the subject of the event."),
  responseRequired: one(oneOf("always", "on-error", "never", "on-success"), "Declare at a message definition level whether a response is required or only upon error or success, or never."),
  allowedResponse: many(MessageDefinitionAllowedResponse, "Responses to this message."),
  graph: many(canonical, "Canonical reference to a GraphDefinition. Refers to: GraphDefinition."),
}), { required: ["status", "date"], requiredChoices: { "event[x]": ["eventCoding", "eventUri"] } });

