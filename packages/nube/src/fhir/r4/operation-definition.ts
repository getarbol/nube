// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, integer, itself, many, markdown, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, UsageContext } from './datatypes';

/** ValueSet details if this is coded. */
export type OperationDefinitionParameterBinding = R4.OperationDefinitionParameterBinding;
export const OperationDefinitionParameterBinding: FhirSchema<OperationDefinitionParameterBinding> = backbone("OperationDefinitionParameterBinding", "ValueSet details if this is coded.", () => ({
  strength: one(oneOf("required", "extensible", "preferred", "example"), "Indicates the degree of conformance expectations associated with this binding - that is, the degree to which the provided value set must be adhered to in the instances."),
  valueSet: one(canonical, "Source of value set. Refers to: ValueSet."),
}), { required: ["strength", "valueSet"] });

/** References to this parameter. */
export type OperationDefinitionParameterReferencedFrom = R4.OperationDefinitionParameterReferencedFrom;
export const OperationDefinitionParameterReferencedFrom: FhirSchema<OperationDefinitionParameterReferencedFrom> = backbone("OperationDefinitionParameterReferencedFrom", "References to this parameter.", () => ({
  source: one(string, "Referencing parameter."),
  sourceId: one(string, "Element id of reference."),
}), { required: ["source"] });

/** Parameters for the operation/query. */
export type OperationDefinitionParameter = R4.OperationDefinitionParameter;
export const OperationDefinitionParameter: FhirSchema<OperationDefinitionParameter> = backbone("OperationDefinitionParameter", "Parameters for the operation/query.", () => ({
  name: one(code, "Name in Parameters.parameter.name or in URL."),
  use: one(oneOf("in", "out"), "Whether this is an input or an output parameter."),
  min: one(integer, "Minimum Cardinality."),
  max: one(string, "Maximum Cardinality (a number or *)."),
  documentation: one(string, "Description of meaning/use."),
  type: one(oneOf("Address", "Age", "Annotation", "Attachment", "BackboneElement", "CodeableConcept", "Coding", "ContactDetail", "ContactPoint", "Contributor", "Count", "DataRequirement", "Distance", "Dosage", "Duration", "Element", "ElementDefinition", "Expression", "Extension", "HumanName", "Identifier", "MarketingStatus", "Meta", "Money", "MoneyQuantity", "Narrative", "ParameterDefinition", "Period", "Population", "ProdCharacteristic", "ProductShelfLife", "Quantity", "Range", "Ratio", "Reference", "RelatedArtifact", "SampledData", "Signature", "SimpleQuantity", "SubstanceAmount", "Timing", "TriggerDefinition", "UsageContext", "base64Binary", "boolean", "canonical", "code", "date", "dateTime", "decimal", "id", "instant", "integer", "markdown", "oid", "positiveInt", "string", "time", "unsignedInt", "uri", "url", "uuid", "xhtml", "Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription", "Type", "Any"), "What type this parameter has."),
  targetProfile: many(canonical, "Used when the type is \"Reference\" or \"canonical\", and identifies a profile structure or implementation Guide that applies to the target of the reference this parameter refers to. If any profiles are specified, then the content must conform to at least one of them. Refers to: StructureDefinition."),
  searchType: one(oneOf("number", "date", "string", "token", "reference", "composite", "quantity", "uri", "special"), "How the parameter is understood as a search parameter."),
  binding: one(OperationDefinitionParameterBinding, "ValueSet details if this is coded."),
  referencedFrom: many(OperationDefinitionParameterReferencedFrom, "References to this parameter."),
  part: many(itself("OperationDefinitionParameter"), "Parts of a nested Parameter."),
}), { required: ["name", "use", "min", "max"] });

/** Define overloaded variants for when generating code. */
export type OperationDefinitionOverload = R4.OperationDefinitionOverload;
export const OperationDefinitionOverload: FhirSchema<OperationDefinitionOverload> = backbone("OperationDefinitionOverload", "Define overloaded variants for when generating code.", () => ({
  parameterName: many(string, "Name of parameter to include in overload."),
  comment: one(string, "Comments to go on overload."),
}));

/** A formal computable definition of an operation (on the RESTful interface) or a named query (using the search interaction). */
export type OperationDefinition = R4.OperationDefinition;
export const OperationDefinition: FhirSchema<OperationDefinition> = domainResource("OperationDefinition", "A formal computable definition of an operation (on the RESTful interface) or a named query (using the search interaction).", () => ({
  url: one(uri, "Canonical identifier for this operation definition, represented as a URI (globally unique)."),
  version: one(string, "Business version of the operation definition."),
  name: one(string, "Name for this operation definition (computer friendly)."),
  title: one(string, "Name for this operation definition (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this operation definition."),
  kind: one(oneOf("operation", "query"), "Whether this is an operation or a named query."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the operation definition."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for operation definition (if applicable)."),
  purpose: one(markdown, "Why this operation definition is defined."),
  affectsState: one(boolean, "Whether content is changed by the operation."),
  code: one(code, "Name used to invoke the operation."),
  comment: one(markdown, "Additional information about use."),
  base: one(canonical, "Marks this as a profile of the base. Refers to: OperationDefinition."),
  resource: many(oneOf("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Types this operation applies to."),
  system: one(boolean, "Invoke at the system level?"),
  type: one(boolean, "Invoke at the type level?"),
  instance: one(boolean, "Invoke on an instance?"),
  inputProfile: one(canonical, "Validation information for in parameters. Refers to: StructureDefinition."),
  outputProfile: one(canonical, "Validation information for out parameters. Refers to: StructureDefinition."),
  parameter: many(OperationDefinitionParameter, "Parameters for the operation/query."),
  overload: many(OperationDefinitionOverload, "Define overloaded variants for when generating code."),
}), { required: ["name", "status", "kind", "code", "system", "type", "instance"] });

