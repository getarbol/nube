// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, listedCode, many, markdown, one, required, string, uri } from '../fields';
import { domainResource } from '../resource';
import { ContactDetail, UsageContext } from './datatypes';

/** How a resource is related to the compartment. */
export type CompartmentDefinitionResource = R4.CompartmentDefinitionResource;
export const CompartmentDefinitionResource: FhirSchema<CompartmentDefinitionResource> = backbone("CompartmentDefinitionResource", "How a resource is related to the compartment.", () => ({
  code: required(one(listedCode("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Name of resource type.")),
  param: many(string, "Search Parameter Name, or chained parameters."),
  documentation: one(string, "Additional documentation about the resource and compartment."),
}));

/** A compartment definition that defines how resources are accessed on a server. */
export type CompartmentDefinition = R4.CompartmentDefinition;
export const CompartmentDefinition: FhirSchema<CompartmentDefinition> = domainResource("CompartmentDefinition", "A compartment definition that defines how resources are accessed on a server.", () => ({
  url: required(one(uri, "Canonical identifier for this compartment definition, represented as a URI (globally unique).")),
  version: one(string, "Business version of the compartment definition."),
  name: required(one(string, "Name for this compartment definition (computer friendly).")),
  status: required(one(listedCode("draft", "active", "retired", "unknown"), "The status of this compartment definition.")),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the compartment definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  purpose: one(markdown, "Why this compartment definition is defined."),
  code: required(one(listedCode("Patient", "Encounter", "RelatedPerson", "Practitioner", "Device"), "Which compartment this definition describes.")),
  search: required(one(boolean, "Whether the search syntax is supported.")),
  resource: many(CompartmentDefinitionResource),
}));

