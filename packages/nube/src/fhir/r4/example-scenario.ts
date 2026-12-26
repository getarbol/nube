// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, dateTime, itself, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Identifier, UsageContext } from './datatypes';

/** Actor participating in the resource. */
export type ExampleScenarioActor = R4.ExampleScenarioActor;
export const ExampleScenarioActor: FhirSchema<ExampleScenarioActor> = backbone("ExampleScenarioActor", "Actor participating in the resource.", () => ({
  actorId: one(string, "ID or acronym of the actor."),
  type: one(oneOf("person", "entity"), "The type of actor - person or system."),
  name: one(string, "The name of the actor as shown in the page."),
  description: one(markdown, "The description of the actor."),
}), { required: ["actorId", "type"] });

/** A specific version of the resource. */
export type ExampleScenarioInstanceVersion = R4.ExampleScenarioInstanceVersion;
export const ExampleScenarioInstanceVersion: FhirSchema<ExampleScenarioInstanceVersion> = backbone("ExampleScenarioInstanceVersion", "A specific version of the resource.", () => ({
  versionId: one(string, "The identifier of a specific version of a resource."),
  description: one(markdown, "The description of the resource version."),
}), { required: ["versionId", "description"] });

/** Resources contained in the instance. */
export type ExampleScenarioInstanceContainedInstance = R4.ExampleScenarioInstanceContainedInstance;
export const ExampleScenarioInstanceContainedInstance: FhirSchema<ExampleScenarioInstanceContainedInstance> = backbone("ExampleScenarioInstanceContainedInstance", "Resources contained in the instance.", () => ({
  resourceId: one(string, "Each resource contained in the instance."),
  versionId: one(string, "A specific version of a resource contained in the instance."),
}), { required: ["resourceId"] });

/** Each resource and each version that is present in the workflow. */
export type ExampleScenarioInstance = R4.ExampleScenarioInstance;
export const ExampleScenarioInstance: FhirSchema<ExampleScenarioInstance> = backbone("ExampleScenarioInstance", "Each resource and each version that is present in the workflow.", () => ({
  resourceId: one(string, "The id of the resource for referencing."),
  resourceType: one(oneOf("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "The type of the resource."),
  name: one(string, "A short name for the resource instance."),
  description: one(markdown, "Human-friendly description of the resource instance."),
  version: many(ExampleScenarioInstanceVersion, "A specific version of the resource."),
  containedInstance: many(ExampleScenarioInstanceContainedInstance, "Resources contained in the instance."),
}), { required: ["resourceId", "resourceType"] });

/** Each interaction or action. */
export type ExampleScenarioProcessStepOperation = R4.ExampleScenarioProcessStepOperation;
export const ExampleScenarioProcessStepOperation: FhirSchema<ExampleScenarioProcessStepOperation> = backbone("ExampleScenarioProcessStepOperation", "Each interaction or action.", () => ({
  number: one(string, "The sequential number of the interaction."),
  type: one(string, "The type of operation - CRUD."),
  name: one(string, "The human-friendly name of the interaction."),
  initiator: one(string, "Who starts the transaction."),
  receiver: one(string, "Who receives the transaction."),
  description: one(markdown, "A comment to be inserted in the diagram."),
  initiatorActive: one(boolean, "Whether the initiator is deactivated right after the transaction."),
  receiverActive: one(boolean, "Whether the receiver is deactivated right after the transaction."),
  request: one(ExampleScenarioInstanceContainedInstance, "Each resource instance used by the initiator."),
  response: one(ExampleScenarioInstanceContainedInstance, "Each resource instance used by the responder."),
}), { required: ["number"] });

const ExampleScenarioProcessStepAlternative: FhirSchema<R4.ExampleScenarioProcessStepAlternative> = backbone("ExampleScenarioProcessStepAlternative", "Alternate non-typical step action.", () => ({
  title: one(string, "Label for alternative."),
  description: one(markdown, "A human-readable description of each option."),
  step: many(itself("ExampleScenarioProcessStep"), "What happens in each alternative option."),
}), { required: ["title"] });

const ExampleScenarioProcessStep: FhirSchema<R4.ExampleScenarioProcessStep> = backbone("ExampleScenarioProcessStep", "Each step of the process.", () => ({
  process: many(itself("ExampleScenarioProcess"), "Nested process."),
  pause: one(boolean, "If there is a pause in the flow."),
  operation: one(ExampleScenarioProcessStepOperation, "Each interaction or action."),
  alternative: many(ExampleScenarioProcessStepAlternative, "Alternate non-typical step action."),
}));

/** Each major process - a group of operations. */
export type ExampleScenarioProcess = R4.ExampleScenarioProcess;
export const ExampleScenarioProcess: FhirSchema<ExampleScenarioProcess> = backbone("ExampleScenarioProcess", "Each major process - a group of operations.", () => ({
  title: one(string, "The diagram title of the group of operations."),
  description: one(markdown, "A longer description of the group of operations."),
  preConditions: one(markdown, "Description of initial status before the process starts."),
  postConditions: one(markdown, "Description of final status after the process ends."),
  step: many(ExampleScenarioProcessStep, "Each step of the process."),
}), { required: ["title"] });

/** Example of workflow instance. */
export type ExampleScenario = R4.ExampleScenario;
export const ExampleScenario: FhirSchema<ExampleScenario> = domainResource("ExampleScenario", "Example of workflow instance.", () => ({
  url: one(uri, "Canonical identifier for this example scenario, represented as a URI (globally unique)."),
  identifier: many(Identifier, "Additional identifier for the example scenario."),
  version: one(string, "Business version of the example scenario."),
  name: one(string, "Name for this example scenario (computer friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this example scenario."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for example scenario (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  purpose: one(markdown, "The purpose of the example, e.g. to illustrate a scenario."),
  actor: many(ExampleScenarioActor, "Actor participating in the resource."),
  instance: many(ExampleScenarioInstance, "Each resource and each version that is present in the workflow."),
  process: many(ExampleScenarioProcess, "Each major process - a group of operations."),
  workflow: many(canonical, "Another nested workflow. Refers to: ExampleScenario."),
}), { required: ["status"] });

