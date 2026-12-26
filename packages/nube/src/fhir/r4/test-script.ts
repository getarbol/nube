// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, id, integer, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Coding, ContactDetail, Identifier, Reference, UsageContext } from './datatypes';

/** An abstract server representing a client or sender in a message exchange. */
export type TestScriptOrigin = R4.TestScriptOrigin;
export const TestScriptOrigin: FhirSchema<TestScriptOrigin> = backbone("TestScriptOrigin", "An abstract server representing a client or sender in a message exchange.", () => ({
  index: one(integer, "The index of the abstract origin server starting at 1."),
  profile: one(Coding, "The type of origin profile the test system supports."),
}), { required: ["index", "profile"] });

/** An abstract server representing a destination or receiver in a message exchange. */
export type TestScriptDestination = R4.TestScriptDestination;
export const TestScriptDestination: FhirSchema<TestScriptDestination> = backbone("TestScriptDestination", "An abstract server representing a destination or receiver in a message exchange.", () => ({
  index: one(integer, "The index of the abstract destination server starting at 1."),
  profile: one(Coding, "The type of destination profile the test system supports."),
}), { required: ["index", "profile"] });

/** Links to the FHIR specification. */
export type TestScriptMetadataLink = R4.TestScriptMetadataLink;
export const TestScriptMetadataLink: FhirSchema<TestScriptMetadataLink> = backbone("TestScriptMetadataLink", "Links to the FHIR specification.", () => ({
  url: one(uri, "URL to the specification."),
  description: one(string, "Short description."),
}), { required: ["url"] });

/** Capabilities that are assumed to function correctly on the FHIR server being tested. */
export type TestScriptMetadataCapability = R4.TestScriptMetadataCapability;
export const TestScriptMetadataCapability: FhirSchema<TestScriptMetadataCapability> = backbone("TestScriptMetadataCapability", "Capabilities that are assumed to function correctly on the FHIR server being tested.", () => ({
  required: one(boolean, "Are the capabilities required?"),
  validated: one(boolean, "Are the capabilities validated?"),
  description: one(string, "The expected capabilities of the server."),
  origin: many(integer, "Which origin server these requirements apply to."),
  destination: one(integer, "Which server these requirements apply to."),
  link: many(uri, "Links to the FHIR specification."),
  capabilities: one(canonical, "Required Capability Statement. Refers to: CapabilityStatement."),
}), { required: ["required", "validated", "capabilities"] });

/** Required capability that is assumed to function correctly on the FHIR server being tested. */
export type TestScriptMetadata = R4.TestScriptMetadata;
export const TestScriptMetadata: FhirSchema<TestScriptMetadata> = backbone("TestScriptMetadata", "Required capability that is assumed to function correctly on the FHIR server being tested.", () => ({
  link: many(TestScriptMetadataLink, "Links to the FHIR specification."),
  capability: many(TestScriptMetadataCapability, "Capabilities that are assumed to function correctly on the FHIR server being tested."),
}), { required: ["capability"] });

/** Fixture in the test script - by reference (uri). */
export type TestScriptFixture = R4.TestScriptFixture;
export const TestScriptFixture: FhirSchema<TestScriptFixture> = backbone("TestScriptFixture", "Fixture in the test script - by reference (uri).", () => ({
  autocreate: one(boolean, "Whether or not to implicitly create the fixture during setup."),
  autodelete: one(boolean, "Whether or not to implicitly delete the fixture during teardown."),
  resource: one(Reference, "Reference of the resource."),
}), { required: ["autocreate", "autodelete"] });

/** Placeholder for evaluated elements. */
export type TestScriptVariable = R4.TestScriptVariable;
export const TestScriptVariable: FhirSchema<TestScriptVariable> = backbone("TestScriptVariable", "Placeholder for evaluated elements.", () => ({
  name: one(string, "Descriptive name for this variable."),
  defaultValue: one(string, "Default, hard-coded, or user-defined value for this variable."),
  description: one(string, "Natural language description of the variable."),
  expression: one(string, "The FHIRPath expression against the fixture body."),
  headerField: one(string, "HTTP header field name for source."),
  hint: one(string, "Hint help text for default value to enter."),
  path: one(string, "XPath or JSONPath against the fixture body."),
  sourceId: one(id, "Fixture Id of source expression or headerField within this variable."),
}), { required: ["name"] });

/** Each operation can have one or more header elements. */
export type TestScriptSetupActionOperationRequestHeader = R4.TestScriptSetupActionOperationRequestHeader;
export const TestScriptSetupActionOperationRequestHeader: FhirSchema<TestScriptSetupActionOperationRequestHeader> = backbone("TestScriptSetupActionOperationRequestHeader", "Each operation can have one or more header elements.", () => ({
  field: one(string, "HTTP header field name."),
  value: one(string, "HTTP headerfield value."),
}), { required: ["field", "value"] });

/** The setup operation to perform. */
export type TestScriptSetupActionOperation = R4.TestScriptSetupActionOperation;
export const TestScriptSetupActionOperation: FhirSchema<TestScriptSetupActionOperation> = backbone("TestScriptSetupActionOperation", "The setup operation to perform.", () => ({
  type: one(Coding, "The operation code type that will be executed."),
  resource: one(oneOf("Address", "Age", "Annotation", "Attachment", "BackboneElement", "CodeableConcept", "Coding", "ContactDetail", "ContactPoint", "Contributor", "Count", "DataRequirement", "Distance", "Dosage", "Duration", "Element", "ElementDefinition", "Expression", "Extension", "HumanName", "Identifier", "MarketingStatus", "Meta", "Money", "MoneyQuantity", "Narrative", "ParameterDefinition", "Period", "Population", "ProdCharacteristic", "ProductShelfLife", "Quantity", "Range", "Ratio", "Reference", "RelatedArtifact", "SampledData", "Signature", "SimpleQuantity", "SubstanceAmount", "Timing", "TriggerDefinition", "UsageContext", "base64Binary", "boolean", "canonical", "code", "date", "dateTime", "decimal", "id", "instant", "integer", "markdown", "oid", "positiveInt", "string", "time", "unsignedInt", "uri", "url", "uuid", "xhtml", "Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Resource type."),
  label: one(string, "Tracking/logging operation label."),
  description: one(string, "Tracking/reporting operation description."),
  accept: one(code, "Mime type to accept in the payload of the response, with charset etc."),
  contentType: one(code, "Mime type of the request payload contents, with charset etc."),
  destination: one(integer, "Server responding to the request."),
  encodeRequestUrl: one(boolean, "Whether or not to send the request url in encoded format."),
  method: one(oneOf("delete", "get", "options", "patch", "post", "put", "head"), "The HTTP method the test engine MUST use for this operation regardless of any other operation details."),
  origin: one(integer, "Server initiating the request."),
  params: one(string, "Explicitly defined path parameters."),
  requestHeader: many(TestScriptSetupActionOperationRequestHeader, "Each operation can have one or more header elements."),
  requestId: one(id, "Fixture Id of mapped request."),
  responseId: one(id, "Fixture Id of mapped response."),
  sourceId: one(id, "Fixture Id of body for PUT and POST requests."),
  targetId: one(id, "Id of fixture used for extracting the [id], [type], and [vid] for GET requests."),
  url: one(string, "Request URL."),
}), { required: ["encodeRequestUrl"] });

/** The assertion to perform. */
export type TestScriptSetupActionAssert = R4.TestScriptSetupActionAssert;
export const TestScriptSetupActionAssert: FhirSchema<TestScriptSetupActionAssert> = backbone("TestScriptSetupActionAssert", "The assertion to perform.", () => ({
  label: one(string, "Tracking/logging assertion label."),
  description: one(string, "Tracking/reporting assertion description."),
  direction: one(oneOf("response", "request"), "The direction to use for the assertion."),
  compareToSourceId: one(string, "Id of the source fixture to be evaluated."),
  compareToSourceExpression: one(string, "The FHIRPath expression to evaluate against the source fixture."),
  compareToSourcePath: one(string, "XPath or JSONPath expression to evaluate against the source fixture."),
  contentType: one(code, "Mime type to compare against the 'Content-Type' header."),
  expression: one(string, "The FHIRPath expression to be evaluated."),
  headerField: one(string, "HTTP header field name."),
  minimumId: one(string, "Fixture Id of minimum content resource."),
  navigationLinks: one(boolean, "Perform validation on navigation links?"),
  operator: one(oneOf("equals", "notEquals", "in", "notIn", "greaterThan", "lessThan", "empty", "notEmpty", "contains", "notContains", "eval"), "The operator type defines the conditional behavior of the assert."),
  path: one(string, "XPath or JSONPath expression."),
  requestMethod: one(oneOf("delete", "get", "options", "patch", "post", "put", "head"), "The request method or HTTP operation code to compare against that used by the client system under test."),
  requestURL: one(string, "Request URL comparison value."),
  resource: one(oneOf("Address", "Age", "Annotation", "Attachment", "BackboneElement", "CodeableConcept", "Coding", "ContactDetail", "ContactPoint", "Contributor", "Count", "DataRequirement", "Distance", "Dosage", "Duration", "Element", "ElementDefinition", "Expression", "Extension", "HumanName", "Identifier", "MarketingStatus", "Meta", "Money", "MoneyQuantity", "Narrative", "ParameterDefinition", "Period", "Population", "ProdCharacteristic", "ProductShelfLife", "Quantity", "Range", "Ratio", "Reference", "RelatedArtifact", "SampledData", "Signature", "SimpleQuantity", "SubstanceAmount", "Timing", "TriggerDefinition", "UsageContext", "base64Binary", "boolean", "canonical", "code", "date", "dateTime", "decimal", "id", "instant", "integer", "markdown", "oid", "positiveInt", "string", "time", "unsignedInt", "uri", "url", "uuid", "xhtml", "Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Resource type."),
  response: one(oneOf("okay", "created", "noContent", "notModified", "bad", "forbidden", "notFound", "methodNotAllowed", "conflict", "gone", "preconditionFailed", "unprocessable"), "okay | created | noContent | notModified | bad | forbidden | notFound | methodNotAllowed | conflict | gone | preconditionFailed | unprocessable."),
  responseCode: one(string, "HTTP response code to test."),
  sourceId: one(id, "Fixture Id of source expression or headerField."),
  validateProfileId: one(id, "Profile Id of validation profile reference."),
  value: one(string, "The value to compare to."),
  warningOnly: one(boolean, "Will this assert produce a warning only on error?"),
}), { required: ["warningOnly"] });

/** A setup operation or assert to perform. */
export type TestScriptSetupAction = R4.TestScriptSetupAction;
export const TestScriptSetupAction: FhirSchema<TestScriptSetupAction> = backbone("TestScriptSetupAction", "A setup operation or assert to perform.", () => ({
  operation: one(TestScriptSetupActionOperation, "The setup operation to perform."),
  assert: one(TestScriptSetupActionAssert, "The assertion to perform."),
}));

/** A series of required setup operations before tests are executed. */
export type TestScriptSetup = R4.TestScriptSetup;
export const TestScriptSetup: FhirSchema<TestScriptSetup> = backbone("TestScriptSetup", "A series of required setup operations before tests are executed.", () => ({
  action: many(TestScriptSetupAction, "A setup operation or assert to perform."),
}), { required: ["action"] });

/** A test operation or assert to perform. */
export type TestScriptTestAction = R4.TestScriptTestAction;
export const TestScriptTestAction: FhirSchema<TestScriptTestAction> = backbone("TestScriptTestAction", "A test operation or assert to perform.", () => ({
  operation: one(TestScriptSetupActionOperation, "The setup operation to perform."),
  assert: one(TestScriptSetupActionAssert, "The setup assertion to perform."),
}));

/** A test in this script. */
export type TestScriptTest = R4.TestScriptTest;
export const TestScriptTest: FhirSchema<TestScriptTest> = backbone("TestScriptTest", "A test in this script.", () => ({
  name: one(string, "Tracking/logging name of this test."),
  description: one(string, "Tracking/reporting short description of the test."),
  action: many(TestScriptTestAction, "A test operation or assert to perform."),
}), { required: ["action"] });

/** One or more teardown operations to perform. */
export type TestScriptTeardownAction = R4.TestScriptTeardownAction;
export const TestScriptTeardownAction: FhirSchema<TestScriptTeardownAction> = backbone("TestScriptTeardownAction", "One or more teardown operations to perform.", () => ({
  operation: one(TestScriptSetupActionOperation, "The teardown operation to perform."),
}), { required: ["operation"] });

/** A series of required clean up steps. */
export type TestScriptTeardown = R4.TestScriptTeardown;
export const TestScriptTeardown: FhirSchema<TestScriptTeardown> = backbone("TestScriptTeardown", "A series of required clean up steps.", () => ({
  action: many(TestScriptTeardownAction, "One or more teardown operations to perform."),
}), { required: ["action"] });

/** A structured set of tests against a FHIR server or client implementation to determine compliance against the FHIR specification. */
export type TestScript = R4.TestScript;
export const TestScript: FhirSchema<TestScript> = domainResource("TestScript", "A structured set of tests against a FHIR server or client implementation to determine compliance against the FHIR specification.", () => ({
  url: one(uri, "Canonical identifier for this test script, represented as a URI (globally unique)."),
  identifier: one(Identifier, "Additional identifier for the test script."),
  version: one(string, "Business version of the test script."),
  name: one(string, "Name for this test script (computer friendly)."),
  title: one(string, "Name for this test script (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this test script."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the test script."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for test script (if applicable)."),
  purpose: one(markdown, "Why this test script is defined."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  origin: many(TestScriptOrigin, "An abstract server representing a client or sender in a message exchange."),
  destination: many(TestScriptDestination, "An abstract server representing a destination or receiver in a message exchange."),
  metadata: one(TestScriptMetadata, "Required capability that is assumed to function correctly on the FHIR server being tested."),
  fixture: many(TestScriptFixture, "Fixture in the test script - by reference (uri)."),
  profile: many(Reference, "Reference of the validation profile."),
  variable: many(TestScriptVariable, "Placeholder for evaluated elements."),
  setup: one(TestScriptSetup, "A series of required setup operations before tests are executed."),
  test: many(TestScriptTest, "A test in this script."),
  teardown: one(TestScriptTeardown, "A series of required clean up steps."),
}), { required: ["url", "name", "status"] });

