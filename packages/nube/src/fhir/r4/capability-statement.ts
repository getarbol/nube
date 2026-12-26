// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, many, markdown, one, oneOf, string, unsignedInt, uri, url } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Reference, UsageContext } from './datatypes';

/** Software that is covered by this capability statement. */
export type CapabilityStatementSoftware = R4.CapabilityStatementSoftware;
export const CapabilityStatementSoftware: FhirSchema<CapabilityStatementSoftware> = backbone("CapabilityStatementSoftware", "Software that is covered by this capability statement.", () => ({
  name: one(string, "A name the software is known by."),
  version: one(string, "Version covered by this statement."),
  releaseDate: one(dateTime, "Date this version was released."),
}), { required: ["name"] });

/** If this describes a specific instance. */
export type CapabilityStatementImplementation = R4.CapabilityStatementImplementation;
export const CapabilityStatementImplementation: FhirSchema<CapabilityStatementImplementation> = backbone("CapabilityStatementImplementation", "If this describes a specific instance.", () => ({
  description: one(string, "Describes this specific instance."),
  url: one(url, "Base URL for the installation."),
  custodian: one(Reference, "Organization that manages the data. Refers to: Organization."),
}), { required: ["description"] });

/** Information about security of implementation. */
export type CapabilityStatementRestSecurity = R4.CapabilityStatementRestSecurity;
export const CapabilityStatementRestSecurity: FhirSchema<CapabilityStatementRestSecurity> = backbone("CapabilityStatementRestSecurity", "Information about security of implementation.", () => ({
  cors: one(boolean, "Adds CORS Headers (http://enable-cors.org/)."),
  service: many(CodeableConcept, "Types of security services that are supported/required by the system."),
  description: one(markdown, "General description of how security works."),
}));

/** What operations are supported? */
export type CapabilityStatementRestResourceInteraction = R4.CapabilityStatementRestResourceInteraction;
export const CapabilityStatementRestResourceInteraction: FhirSchema<CapabilityStatementRestResourceInteraction> = backbone("CapabilityStatementRestResourceInteraction", "What operations are supported?", () => ({
  code: one(oneOf("read", "vread", "update", "patch", "delete", "history-instance", "history-type", "create", "search-type"), "Coded identifier of the operation, supported by the system resource."),
  documentation: one(markdown, "Anything special about operation behavior."),
}), { required: ["code"] });

/** Search parameters supported by implementation. */
export type CapabilityStatementRestResourceSearchParam = R4.CapabilityStatementRestResourceSearchParam;
export const CapabilityStatementRestResourceSearchParam: FhirSchema<CapabilityStatementRestResourceSearchParam> = backbone("CapabilityStatementRestResourceSearchParam", "Search parameters supported by implementation.", () => ({
  name: one(string, "Name of search parameter."),
  definition: one(canonical, "Source of definition for parameter. Refers to: SearchParameter."),
  type: one(oneOf("number", "date", "string", "token", "reference", "composite", "quantity", "uri", "special"), "The type of value a search parameter refers to, and how the content is interpreted."),
  documentation: one(markdown, "Server-specific usage."),
}), { required: ["name", "type"] });

/** Definition of a resource operation. */
export type CapabilityStatementRestResourceOperation = R4.CapabilityStatementRestResourceOperation;
export const CapabilityStatementRestResourceOperation: FhirSchema<CapabilityStatementRestResourceOperation> = backbone("CapabilityStatementRestResourceOperation", "Definition of a resource operation.", () => ({
  name: one(string, "Name by which the operation/query is invoked."),
  definition: one(canonical, "The defined operation/query. Refers to: OperationDefinition."),
  documentation: one(markdown, "Specific details about operation behavior."),
}), { required: ["name", "definition"] });

/** Resource served on the REST interface. */
export type CapabilityStatementRestResource = R4.CapabilityStatementRestResource;
export const CapabilityStatementRestResource: FhirSchema<CapabilityStatementRestResource> = backbone("CapabilityStatementRestResource", "Resource served on the REST interface.", () => ({
  type: one(oneOf("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "A resource type that is supported."),
  profile: one(canonical, "Base System profile for all uses of resource. Refers to: StructureDefinition."),
  supportedProfile: many(canonical, "Profiles for use cases supported. Refers to: StructureDefinition."),
  documentation: one(markdown, "Additional information about the use of the resource type."),
  interaction: many(CapabilityStatementRestResourceInteraction, "What operations are supported?"),
  versioning: one(oneOf("no-version", "versioned", "versioned-update"), "This field is set to no-version to specify that the system does not support (server) or use (client) versioning for this resource type."),
  readHistory: one(boolean, "Whether vRead can return past versions."),
  updateCreate: one(boolean, "If update can commit to a new identity."),
  conditionalCreate: one(boolean, "If allows/uses conditional create."),
  conditionalRead: one(oneOf("not-supported", "modified-since", "not-match", "full-support"), "A code that indicates how the server supports conditional read."),
  conditionalUpdate: one(boolean, "If allows/uses conditional update."),
  conditionalDelete: one(oneOf("not-supported", "single", "multiple"), "A code that indicates how the server supports conditional delete."),
  referencePolicy: many(oneOf("literal", "logical", "resolves", "enforced", "local"), "A set of flags that defines how references are supported."),
  searchInclude: many(string, "_include values supported by the server."),
  searchRevInclude: many(string, "_revinclude values supported by the server."),
  searchParam: many(CapabilityStatementRestResourceSearchParam, "Search parameters supported by implementation."),
  operation: many(CapabilityStatementRestResourceOperation, "Definition of a resource operation."),
}), { required: ["type"] });

/** What operations are supported? */
export type CapabilityStatementRestInteraction = R4.CapabilityStatementRestInteraction;
export const CapabilityStatementRestInteraction: FhirSchema<CapabilityStatementRestInteraction> = backbone("CapabilityStatementRestInteraction", "What operations are supported?", () => ({
  code: one(oneOf("transaction", "batch", "search-system", "history-system"), "A coded identifier of the operation, supported by the system."),
  documentation: one(markdown, "Anything special about operation behavior."),
}), { required: ["code"] });

/** If the endpoint is a RESTful one. */
export type CapabilityStatementRest = R4.CapabilityStatementRest;
export const CapabilityStatementRest: FhirSchema<CapabilityStatementRest> = backbone("CapabilityStatementRest", "If the endpoint is a RESTful one.", () => ({
  mode: one(oneOf("client", "server"), "Identifies whether this portion of the statement is describing the ability to initiate or receive restful operations."),
  documentation: one(markdown, "General description of implementation."),
  security: one(CapabilityStatementRestSecurity, "Information about security of implementation."),
  resource: many(CapabilityStatementRestResource, "Resource served on the REST interface."),
  interaction: many(CapabilityStatementRestInteraction, "What operations are supported?"),
  searchParam: many(CapabilityStatementRestResourceSearchParam, "Search parameters for searching all resources."),
  operation: many(CapabilityStatementRestResourceOperation, "Definition of a system level operation."),
  compartment: many(canonical, "Compartments served/used by system. Refers to: CompartmentDefinition."),
}), { required: ["mode"] });

/** Where messages should be sent. */
export type CapabilityStatementMessagingEndpoint = R4.CapabilityStatementMessagingEndpoint;
export const CapabilityStatementMessagingEndpoint: FhirSchema<CapabilityStatementMessagingEndpoint> = backbone("CapabilityStatementMessagingEndpoint", "Where messages should be sent.", () => ({
  protocol: one(Coding, "A list of the messaging transport protocol(s) identifiers, supported by this endpoint."),
  address: one(url, "Network address or identifier of the end-point."),
}), { required: ["protocol", "address"] });

/** Messages supported by this system. */
export type CapabilityStatementMessagingSupportedMessage = R4.CapabilityStatementMessagingSupportedMessage;
export const CapabilityStatementMessagingSupportedMessage: FhirSchema<CapabilityStatementMessagingSupportedMessage> = backbone("CapabilityStatementMessagingSupportedMessage", "Messages supported by this system.", () => ({
  mode: one(oneOf("sender", "receiver"), "The mode of this event declaration - whether application is sender or receiver."),
  definition: one(canonical, "Message supported by this system. Refers to: MessageDefinition."),
}), { required: ["mode", "definition"] });

/** If messaging is supported. */
export type CapabilityStatementMessaging = R4.CapabilityStatementMessaging;
export const CapabilityStatementMessaging: FhirSchema<CapabilityStatementMessaging> = backbone("CapabilityStatementMessaging", "If messaging is supported.", () => ({
  endpoint: many(CapabilityStatementMessagingEndpoint, "Where messages should be sent."),
  reliableCache: one(unsignedInt, "Reliable Message Cache Length (min)."),
  documentation: one(markdown, "Messaging interface behavior details."),
  supportedMessage: many(CapabilityStatementMessagingSupportedMessage, "Messages supported by this system."),
}));

/** Document definition. */
export type CapabilityStatementDocument = R4.CapabilityStatementDocument;
export const CapabilityStatementDocument: FhirSchema<CapabilityStatementDocument> = backbone("CapabilityStatementDocument", "Document definition.", () => ({
  mode: one(oneOf("producer", "consumer"), "Mode of this document declaration - whether an application is a producer or consumer."),
  documentation: one(markdown, "Description of document support."),
  profile: one(canonical, "Constraint on the resources used in the document. Refers to: StructureDefinition."),
}), { required: ["mode", "profile"] });

/** A Capability Statement documents a set of capabilities (behaviors) of a FHIR Server for a particular version of FHIR that may be used as a statement of actual server functionality or a statement of required or desired server implementation. */
export type CapabilityStatement = R4.CapabilityStatement;
export const CapabilityStatement: FhirSchema<CapabilityStatement> = domainResource("CapabilityStatement", "A Capability Statement documents a set of capabilities (behaviors) of a FHIR Server for a particular version of FHIR that may be used as a statement of actual server functionality or a statement of required or desired server implementation.", () => ({
  url: one(uri, "Canonical identifier for this capability statement, represented as a URI (globally unique)."),
  version: one(string, "Business version of the capability statement."),
  name: one(string, "Name for this capability statement (computer friendly)."),
  title: one(string, "Name for this capability statement (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this capability statement."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the capability statement."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for capability statement (if applicable)."),
  purpose: one(markdown, "Why this capability statement is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  kind: one(oneOf("instance", "capability", "requirements"), "The way that this statement is intended to be used, to describe an actual running instance of software, a particular product (kind, not instance of software) or a class of implementation (e.g. a desired purchase)."),
  instantiates: many(canonical, "Canonical URL of another capability statement this implements. Refers to: CapabilityStatement."),
  imports: many(canonical, "Canonical URL of another capability statement this adds to. Refers to: CapabilityStatement."),
  software: one(CapabilityStatementSoftware, "Software that is covered by this capability statement."),
  implementation: one(CapabilityStatementImplementation, "If this describes a specific instance."),
  fhirVersion: one(oneOf("0.01", "0.05", "0.06", "0.11", "0.0.80", "0.0.81", "0.0.82", "0.4.0", "0.5.0", "1.0.0", "1.0.1", "1.0.2", "1.1.0", "1.4.0", "1.6.0", "1.8.0", "3.0.0", "3.0.1", "3.3.0", "3.5.0", "4.0.0", "4.0.1"), "FHIR Version the system supports."),
  format: many(code, "A list of the formats supported by this implementation using their content types."),
  patchFormat: many(code, "Patch formats supported."),
  implementationGuide: many(canonical, "Implementation guides supported. Refers to: ImplementationGuide."),
  rest: many(CapabilityStatementRest, "If the endpoint is a RESTful one."),
  messaging: many(CapabilityStatementMessaging, "If messaging is supported."),
  document: many(CapabilityStatementDocument, "Document definition."),
}), { required: ["status", "date", "kind", "fhirVersion", "format"] });

