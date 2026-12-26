// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, canonical, code, dateTime, id, itself, many, markdown, one, oneOf, string, uri, url } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, ContactDetail, Reference, UsageContext } from './datatypes';

/** Another Implementation guide this depends on. */
export type ImplementationGuideDependsOn = R4.ImplementationGuideDependsOn;
export const ImplementationGuideDependsOn: FhirSchema<ImplementationGuideDependsOn> = backbone("ImplementationGuideDependsOn", "Another Implementation guide this depends on.", () => ({
  uri: one(canonical, "Identity of the IG that this depends on. Refers to: ImplementationGuide."),
  packageId: one(id, "NPM Package name for IG this depends on."),
  version: one(string, "Version of the IG."),
}), { required: ["uri"] });

/** Profiles that apply globally. */
export type ImplementationGuideGlobal = R4.ImplementationGuideGlobal;
export const ImplementationGuideGlobal: FhirSchema<ImplementationGuideGlobal> = backbone("ImplementationGuideGlobal", "Profiles that apply globally.", () => ({
  type: one(oneOf("Account", "ActivityDefinition", "AdverseEvent", "AllergyIntolerance", "Appointment", "AppointmentResponse", "AuditEvent", "Basic", "Binary", "BiologicallyDerivedProduct", "BodyStructure", "Bundle", "CapabilityStatement", "CarePlan", "CareTeam", "CatalogEntry", "ChargeItem", "ChargeItemDefinition", "Claim", "ClaimResponse", "ClinicalImpression", "CodeSystem", "Communication", "CommunicationRequest", "CompartmentDefinition", "Composition", "ConceptMap", "Condition", "Consent", "Contract", "Coverage", "CoverageEligibilityRequest", "CoverageEligibilityResponse", "DetectedIssue", "Device", "DeviceDefinition", "DeviceMetric", "DeviceRequest", "DeviceUseStatement", "DiagnosticReport", "DocumentManifest", "DocumentReference", "DomainResource", "EffectEvidenceSynthesis", "Encounter", "Endpoint", "EnrollmentRequest", "EnrollmentResponse", "EpisodeOfCare", "EventDefinition", "Evidence", "EvidenceVariable", "ExampleScenario", "ExplanationOfBenefit", "FamilyMemberHistory", "Flag", "Goal", "GraphDefinition", "Group", "GuidanceResponse", "HealthcareService", "ImagingStudy", "Immunization", "ImmunizationEvaluation", "ImmunizationRecommendation", "ImplementationGuide", "InsurancePlan", "Invoice", "Library", "Linkage", "List", "Location", "Measure", "MeasureReport", "Media", "Medication", "MedicationAdministration", "MedicationDispense", "MedicationKnowledge", "MedicationRequest", "MedicationStatement", "MedicinalProduct", "MedicinalProductAuthorization", "MedicinalProductContraindication", "MedicinalProductIndication", "MedicinalProductIngredient", "MedicinalProductInteraction", "MedicinalProductManufactured", "MedicinalProductPackaged", "MedicinalProductPharmaceutical", "MedicinalProductUndesirableEffect", "MessageDefinition", "MessageHeader", "MolecularSequence", "NamingSystem", "NutritionOrder", "Observation", "ObservationDefinition", "OperationDefinition", "OperationOutcome", "Organization", "OrganizationAffiliation", "Parameters", "Patient", "PaymentNotice", "PaymentReconciliation", "Person", "PlanDefinition", "Practitioner", "PractitionerRole", "Procedure", "Provenance", "Questionnaire", "QuestionnaireResponse", "RelatedPerson", "RequestGroup", "ResearchDefinition", "ResearchElementDefinition", "ResearchStudy", "ResearchSubject", "Resource", "RiskAssessment", "RiskEvidenceSynthesis", "Schedule", "SearchParameter", "ServiceRequest", "Slot", "Specimen", "SpecimenDefinition", "StructureDefinition", "StructureMap", "Subscription", "Substance", "SubstanceNucleicAcid", "SubstancePolymer", "SubstanceProtein", "SubstanceReferenceInformation", "SubstanceSourceMaterial", "SubstanceSpecification", "SupplyDelivery", "SupplyRequest", "Task", "TerminologyCapabilities", "TestReport", "TestScript", "ValueSet", "VerificationResult", "VisionPrescription"), "Type this profile applies to."),
  profile: one(canonical, "Profile that all resources must conform to. Refers to: StructureDefinition."),
}), { required: ["type", "profile"] });

/** Grouping used to present related resources in the IG. */
export type ImplementationGuideDefinitionGrouping = R4.ImplementationGuideDefinitionGrouping;
export const ImplementationGuideDefinitionGrouping: FhirSchema<ImplementationGuideDefinitionGrouping> = backbone("ImplementationGuideDefinitionGrouping", "Grouping used to present related resources in the IG.", () => ({
  name: one(string, "Descriptive name for the package."),
  description: one(string, "Human readable text describing the package."),
}), { required: ["name"] });

/** Resource in the implementation guide. */
export type ImplementationGuideDefinitionResource = R4.ImplementationGuideDefinitionResource;
export const ImplementationGuideDefinitionResource: FhirSchema<ImplementationGuideDefinitionResource> = backbone("ImplementationGuideDefinitionResource", "Resource in the implementation guide.", () => ({
  reference: one(Reference, "Location of the resource."),
  fhirVersion: many(oneOf("0.01", "0.05", "0.06", "0.11", "0.0.80", "0.0.81", "0.0.82", "0.4.0", "0.5.0", "1.0.0", "1.0.1", "1.0.2", "1.1.0", "1.4.0", "1.6.0", "1.8.0", "3.0.0", "3.0.1", "3.3.0", "3.5.0", "4.0.0", "4.0.1"), "Versions this applies to (if different to IG)."),
  name: one(string, "Human Name for the resource."),
  description: one(string, "Reason why included in guide."),
  exampleBoolean: one(boolean, "Is an example/What is this an example of? Refers to: StructureDefinition."),
  exampleCanonical: one(canonical, "Is an example/What is this an example of? Refers to: StructureDefinition."),
  groupingId: one(id, "Grouping this is part of."),
}), { required: ["reference"], choices: { "example[x]": ["exampleBoolean", "exampleCanonical"] } });

/** Page/Section in the Guide. */
export type ImplementationGuideDefinitionPage = R4.ImplementationGuideDefinitionPage;
export const ImplementationGuideDefinitionPage: FhirSchema<ImplementationGuideDefinitionPage> = backbone("ImplementationGuideDefinitionPage", "Page/Section in the Guide.", () => ({
  nameUrl: one(url, "Where to find that page. Refers to: Binary."),
  nameReference: one(Reference, "Where to find that page. Refers to: Binary."),
  title: one(string, "Short title shown for navigational assistance."),
  generation: one(oneOf("html", "markdown", "xml", "generated"), "A code that indicates how the page is generated."),
  page: many(itself("ImplementationGuideDefinitionPage"), "Nested Pages / Sections."),
}), { required: ["title", "generation"], requiredChoices: { "name[x]": ["nameUrl", "nameReference"] } });

/** Defines how IG is built by tools. */
export type ImplementationGuideDefinitionParameter = R4.ImplementationGuideDefinitionParameter;
export const ImplementationGuideDefinitionParameter: FhirSchema<ImplementationGuideDefinitionParameter> = backbone("ImplementationGuideDefinitionParameter", "Defines how IG is built by tools.", () => ({
  code: one(oneOf("apply", "path-resource", "path-pages", "path-tx-cache", "expansion-parameter", "rule-broken-links", "generate-xml", "generate-json", "generate-turtle", "html-template"), "apply | path-resource | path-pages | path-tx-cache | expansion-parameter | rule-broken-links | generate-xml | generate-json | generate-turtle | html-template."),
  value: one(string, "Value for named type."),
}), { required: ["code", "value"] });

/** A template for building resources. */
export type ImplementationGuideDefinitionTemplate = R4.ImplementationGuideDefinitionTemplate;
export const ImplementationGuideDefinitionTemplate: FhirSchema<ImplementationGuideDefinitionTemplate> = backbone("ImplementationGuideDefinitionTemplate", "A template for building resources.", () => ({
  code: one(code, "Type of template specified."),
  source: one(string, "The source location for the template."),
  scope: one(string, "The scope in which the template applies."),
}), { required: ["code", "source"] });

/** Information needed to build the IG. */
export type ImplementationGuideDefinition = R4.ImplementationGuideDefinition;
export const ImplementationGuideDefinition: FhirSchema<ImplementationGuideDefinition> = backbone("ImplementationGuideDefinition", "Information needed to build the IG.", () => ({
  grouping: many(ImplementationGuideDefinitionGrouping, "Grouping used to present related resources in the IG."),
  resource: many(ImplementationGuideDefinitionResource, "Resource in the implementation guide."),
  page: one(ImplementationGuideDefinitionPage, "Page/Section in the Guide."),
  parameter: many(ImplementationGuideDefinitionParameter, "Defines how IG is built by tools."),
  template: many(ImplementationGuideDefinitionTemplate, "A template for building resources."),
}), { required: ["resource"] });

/** Resource in the implementation guide. */
export type ImplementationGuideManifestResource = R4.ImplementationGuideManifestResource;
export const ImplementationGuideManifestResource: FhirSchema<ImplementationGuideManifestResource> = backbone("ImplementationGuideManifestResource", "Resource in the implementation guide.", () => ({
  reference: one(Reference, "Location of the resource."),
  exampleBoolean: one(boolean, "Is an example/What is this an example of? Refers to: StructureDefinition."),
  exampleCanonical: one(canonical, "Is an example/What is this an example of? Refers to: StructureDefinition."),
  relativePath: one(url, "Relative path for page in IG."),
}), { required: ["reference"], choices: { "example[x]": ["exampleBoolean", "exampleCanonical"] } });

/** HTML page within the parent IG. */
export type ImplementationGuideManifestPage = R4.ImplementationGuideManifestPage;
export const ImplementationGuideManifestPage: FhirSchema<ImplementationGuideManifestPage> = backbone("ImplementationGuideManifestPage", "HTML page within the parent IG.", () => ({
  name: one(string, "HTML page name."),
  title: one(string, "Title of the page, for references."),
  anchor: many(string, "Anchor available on the page."),
}), { required: ["name"] });

/** Information about an assembled IG. */
export type ImplementationGuideManifest = R4.ImplementationGuideManifest;
export const ImplementationGuideManifest: FhirSchema<ImplementationGuideManifest> = backbone("ImplementationGuideManifest", "Information about an assembled IG.", () => ({
  rendering: one(url, "Location of rendered implementation guide."),
  resource: many(ImplementationGuideManifestResource, "Resource in the implementation guide."),
  page: many(ImplementationGuideManifestPage, "HTML page within the parent IG."),
  image: many(string, "Image within the IG."),
  other: many(string, "Additional linkable file in IG."),
}), { required: ["resource"] });

/** A set of rules of how a particular interoperability or standards problem is solved - typically through the use of FHIR resources. */
export type ImplementationGuide = R4.ImplementationGuide;
export const ImplementationGuide: FhirSchema<ImplementationGuide> = domainResource("ImplementationGuide", "A set of rules of how a particular interoperability or standards problem is solved - typically through the use of FHIR resources.", () => ({
  url: one(uri, "Canonical identifier for this implementation guide, represented as a URI (globally unique)."),
  version: one(string, "Business version of the implementation guide."),
  name: one(string, "Name for this implementation guide (computer friendly)."),
  title: one(string, "Name for this implementation guide (human friendly)."),
  status: one(oneOf("draft", "active", "retired", "unknown"), "The status of this implementation guide."),
  experimental: one(boolean, "For testing purposes, not real usage."),
  date: one(dateTime, "Date last changed."),
  publisher: one(string, "Name of the publisher (organization or individual)."),
  contact: many(ContactDetail, "Contact details for the publisher."),
  description: one(markdown, "Natural language description of the implementation guide."),
  useContext: many(UsageContext, "The context that the content is intended to support."),
  jurisdiction: many(CodeableConcept, "Intended jurisdiction for implementation guide (if applicable)."),
  copyright: one(markdown, "Use and/or publishing restrictions."),
  packageId: one(id, "NPM Package name for IG."),
  license: one(code, "SPDX license code for this IG (or not-open-source)."),
  fhirVersion: many(oneOf("0.01", "0.05", "0.06", "0.11", "0.0.80", "0.0.81", "0.0.82", "0.4.0", "0.5.0", "1.0.0", "1.0.1", "1.0.2", "1.1.0", "1.4.0", "1.6.0", "1.8.0", "3.0.0", "3.0.1", "3.3.0", "3.5.0", "4.0.0", "4.0.1"), "FHIR Version(s) this Implementation Guide targets."),
  dependsOn: many(ImplementationGuideDependsOn, "Another Implementation guide this depends on."),
  global: many(ImplementationGuideGlobal, "Profiles that apply globally."),
  definition: one(ImplementationGuideDefinition, "Information needed to build the IG."),
  manifest: one(ImplementationGuideManifest, "Information about an assembled IG."),
}), { required: ["url", "name", "status", "packageId", "fhirVersion"] });

