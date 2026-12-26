// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type { Account } from './account';
import type { ActivityDefinition } from './activity-definition';
import type { AdverseEvent } from './adverse-event';
import type { AllergyIntolerance } from './allergy-intolerance';
import type { Appointment } from './appointment';
import type { AppointmentResponse } from './appointment-response';
import type { AuditEvent } from './audit-event';
import type { Basic } from './basic';
import type { Binary } from './binary';
import type { BiologicallyDerivedProduct } from './biologically-derived-product';
import type { BodyStructure } from './body-structure';
import type { Bundle } from './bundle';
import type { CapabilityStatement } from './capability-statement';
import type { CarePlan } from './care-plan';
import type { CareTeam } from './care-team';
import type { CatalogEntry } from './catalog-entry';
import type { ChargeItem } from './charge-item';
import type { ChargeItemDefinition } from './charge-item-definition';
import type { Claim } from './claim';
import type { ClaimResponse } from './claim-response';
import type { ClinicalImpression } from './clinical-impression';
import type { CodeSystem } from './code-system';
import type { Communication } from './communication';
import type { CommunicationRequest } from './communication-request';
import type { CompartmentDefinition } from './compartment-definition';
import type { Composition } from './composition';
import type { ConceptMap } from './concept-map';
import type { Condition } from './condition';
import type { Consent } from './consent';
import type { Contract } from './contract';
import type { Coverage } from './coverage';
import type { CoverageEligibilityRequest } from './coverage-eligibility-request';
import type { CoverageEligibilityResponse } from './coverage-eligibility-response';
import type { DetectedIssue } from './detected-issue';
import type { Device } from './device';
import type { DeviceDefinition } from './device-definition';
import type { DeviceMetric } from './device-metric';
import type { DeviceRequest } from './device-request';
import type { DeviceUseStatement } from './device-use-statement';
import type { DiagnosticReport } from './diagnostic-report';
import type { DocumentManifest } from './document-manifest';
import type { DocumentReference } from './document-reference';
import type { EffectEvidenceSynthesis } from './effect-evidence-synthesis';
import type { Encounter } from './encounter';
import type { Endpoint } from './endpoint';
import type { EnrollmentRequest } from './enrollment-request';
import type { EnrollmentResponse } from './enrollment-response';
import type { EpisodeOfCare } from './episode-of-care';
import type { EventDefinition } from './event-definition';
import type { Evidence } from './evidence';
import type { EvidenceVariable } from './evidence-variable';
import type { ExampleScenario } from './example-scenario';
import type { ExplanationOfBenefit } from './explanation-of-benefit';
import type { FamilyMemberHistory } from './family-member-history';
import type { Flag } from './flag';
import type { Goal } from './goal';
import type { GraphDefinition } from './graph-definition';
import type { Group } from './group';
import type { GuidanceResponse } from './guidance-response';
import type { HealthcareService } from './healthcare-service';
import type { ImagingStudy } from './imaging-study';
import type { Immunization } from './immunization';
import type { ImmunizationEvaluation } from './immunization-evaluation';
import type { ImmunizationRecommendation } from './immunization-recommendation';
import type { ImplementationGuide } from './implementation-guide';
import type { InsurancePlan } from './insurance-plan';
import type { Invoice } from './invoice';
import type { Library } from './library';
import type { Linkage } from './linkage';
import type { List } from './list';
import type { Location } from './location';
import type { Measure } from './measure';
import type { MeasureReport } from './measure-report';
import type { Media } from './media';
import type { Medication } from './medication';
import type { MedicationAdministration } from './medication-administration';
import type { MedicationDispense } from './medication-dispense';
import type { MedicationKnowledge } from './medication-knowledge';
import type { MedicationRequest } from './medication-request';
import type { MedicationStatement } from './medication-statement';
import type { MedicinalProduct } from './medicinal-product';
import type { MedicinalProductAuthorization } from './medicinal-product-authorization';
import type { MedicinalProductContraindication } from './medicinal-product-contraindication';
import type { MedicinalProductIndication } from './medicinal-product-indication';
import type { MedicinalProductIngredient } from './medicinal-product-ingredient';
import type { MedicinalProductInteraction } from './medicinal-product-interaction';
import type { MedicinalProductManufactured } from './medicinal-product-manufactured';
import type { MedicinalProductPackaged } from './medicinal-product-packaged';
import type { MedicinalProductPharmaceutical } from './medicinal-product-pharmaceutical';
import type { MedicinalProductUndesirableEffect } from './medicinal-product-undesirable-effect';
import type { MessageDefinition } from './message-definition';
import type { MessageHeader } from './message-header';
import type { MolecularSequence } from './molecular-sequence';
import type { NamingSystem } from './naming-system';
import type { NutritionOrder } from './nutrition-order';
import type { Observation } from './observation';
import type { ObservationDefinition } from './observation-definition';
import type { OperationDefinition } from './operation-definition';
import type { OperationOutcome } from './operation-outcome';
import type { Organization } from './organization';
import type { OrganizationAffiliation } from './organization-affiliation';
import type { Parameters } from './parameters';
import type { Patient } from './patient';
import type { PaymentNotice } from './payment-notice';
import type { PaymentReconciliation } from './payment-reconciliation';
import type { Person } from './person';
import type { PlanDefinition } from './plan-definition';
import type { Practitioner } from './practitioner';
import type { PractitionerRole } from './practitioner-role';
import type { Procedure } from './procedure';
import type { Provenance } from './provenance';
import type { Questionnaire } from './questionnaire';
import type { QuestionnaireResponse } from './questionnaire-response';
import type { RelatedPerson } from './related-person';
import type { RequestGroup } from './request-group';
import type { ResearchDefinition } from './research-definition';
import type { ResearchElementDefinition } from './research-element-definition';
import type { ResearchStudy } from './research-study';
import type { ResearchSubject } from './research-subject';
import type { RiskAssessment } from './risk-assessment';
import type { RiskEvidenceSynthesis } from './risk-evidence-synthesis';
import type { Schedule } from './schedule';
import type { SearchParameter } from './search-parameter';
import type { ServiceRequest } from './service-request';
import type { Slot } from './slot';
import type { Specimen } from './specimen';
import type { SpecimenDefinition } from './specimen-definition';
import type { StructureDefinition } from './structure-definition';
import type { StructureMap } from './structure-map';
import type { Subscription } from './subscription';
import type { Substance } from './substance';
import type { SubstanceNucleicAcid } from './substance-nucleic-acid';
import type { SubstancePolymer } from './substance-polymer';
import type { SubstanceProtein } from './substance-protein';
import type { SubstanceReferenceInformation } from './substance-reference-information';
import type { SubstanceSourceMaterial } from './substance-source-material';
import type { SubstanceSpecification } from './substance-specification';
import type { SupplyDelivery } from './supply-delivery';
import type { SupplyRequest } from './supply-request';
import type { Task } from './task';
import type { TerminologyCapabilities } from './terminology-capabilities';
import type { TestReport } from './test-report';
import type { TestScript } from './test-script';
import type { ValueSet } from './value-set';
import type { VerificationResult } from './verification-result';
import type { VisionPrescription } from './vision-prescription';

export * from './datatypes';
export * from './account';
export * from './activity-definition';
export * from './adverse-event';
export * from './allergy-intolerance';
export * from './appointment';
export * from './appointment-response';
export * from './audit-event';
export * from './basic';
export * from './binary';
export * from './biologically-derived-product';
export * from './body-structure';
export * from './bundle';
export * from './capability-statement';
export * from './care-plan';
export * from './care-team';
export * from './catalog-entry';
export * from './charge-item';
export * from './charge-item-definition';
export * from './claim';
export * from './claim-response';
export * from './clinical-impression';
export * from './code-system';
export * from './communication';
export * from './communication-request';
export * from './compartment-definition';
export * from './composition';
export * from './concept-map';
export * from './condition';
export * from './consent';
export * from './contract';
export * from './coverage';
export * from './coverage-eligibility-request';
export * from './coverage-eligibility-response';
export * from './detected-issue';
export * from './device';
export * from './device-definition';
export * from './device-metric';
export * from './device-request';
export * from './device-use-statement';
export * from './diagnostic-report';
export * from './document-manifest';
export * from './document-reference';
export * from './effect-evidence-synthesis';
export * from './encounter';
export * from './endpoint';
export * from './enrollment-request';
export * from './enrollment-response';
export * from './episode-of-care';
export * from './event-definition';
export * from './evidence';
export * from './evidence-variable';
export * from './example-scenario';
export * from './explanation-of-benefit';
export * from './family-member-history';
export * from './flag';
export * from './goal';
export * from './graph-definition';
export * from './group';
export * from './guidance-response';
export * from './healthcare-service';
export * from './imaging-study';
export * from './immunization';
export * from './immunization-evaluation';
export * from './immunization-recommendation';
export * from './implementation-guide';
export * from './insurance-plan';
export * from './invoice';
export * from './library';
export * from './linkage';
export * from './list';
export * from './location';
export * from './measure';
export * from './measure-report';
export * from './media';
export * from './medication';
export * from './medication-administration';
export * from './medication-dispense';
export * from './medication-knowledge';
export * from './medication-request';
export * from './medication-statement';
export * from './medicinal-product';
export * from './medicinal-product-authorization';
export * from './medicinal-product-contraindication';
export * from './medicinal-product-indication';
export * from './medicinal-product-ingredient';
export * from './medicinal-product-interaction';
export * from './medicinal-product-manufactured';
export * from './medicinal-product-packaged';
export * from './medicinal-product-pharmaceutical';
export * from './medicinal-product-undesirable-effect';
export * from './message-definition';
export * from './message-header';
export * from './molecular-sequence';
export * from './naming-system';
export * from './nutrition-order';
export * from './observation';
export * from './observation-definition';
export * from './operation-definition';
export * from './operation-outcome';
export * from './organization';
export * from './organization-affiliation';
export * from './parameters';
export * from './patient';
export * from './payment-notice';
export * from './payment-reconciliation';
export * from './person';
export * from './plan-definition';
export * from './practitioner';
export * from './practitioner-role';
export * from './procedure';
export * from './provenance';
export * from './questionnaire';
export * from './questionnaire-response';
export * from './related-person';
export * from './request-group';
export * from './research-definition';
export * from './research-element-definition';
export * from './research-study';
export * from './research-subject';
export * from './risk-assessment';
export * from './risk-evidence-synthesis';
export * from './schedule';
export * from './search-parameter';
export * from './service-request';
export * from './slot';
export * from './specimen';
export * from './specimen-definition';
export * from './structure-definition';
export * from './structure-map';
export * from './subscription';
export * from './substance';
export * from './substance-nucleic-acid';
export * from './substance-polymer';
export * from './substance-protein';
export * from './substance-reference-information';
export * from './substance-source-material';
export * from './substance-specification';
export * from './supply-delivery';
export * from './supply-request';
export * from './task';
export * from './terminology-capabilities';
export * from './test-report';
export * from './test-script';
export * from './value-set';
export * from './verification-result';
export * from './vision-prescription';

/** Any resource of FHIR R4: its `resourceType` says which. */
export type Resource =
  | Account
  | ActivityDefinition
  | AdverseEvent
  | AllergyIntolerance
  | Appointment
  | AppointmentResponse
  | AuditEvent
  | Basic
  | Binary
  | BiologicallyDerivedProduct
  | BodyStructure
  | Bundle
  | CapabilityStatement
  | CarePlan
  | CareTeam
  | CatalogEntry
  | ChargeItem
  | ChargeItemDefinition
  | Claim
  | ClaimResponse
  | ClinicalImpression
  | CodeSystem
  | Communication
  | CommunicationRequest
  | CompartmentDefinition
  | Composition
  | ConceptMap
  | Condition
  | Consent
  | Contract
  | Coverage
  | CoverageEligibilityRequest
  | CoverageEligibilityResponse
  | DetectedIssue
  | Device
  | DeviceDefinition
  | DeviceMetric
  | DeviceRequest
  | DeviceUseStatement
  | DiagnosticReport
  | DocumentManifest
  | DocumentReference
  | EffectEvidenceSynthesis
  | Encounter
  | Endpoint
  | EnrollmentRequest
  | EnrollmentResponse
  | EpisodeOfCare
  | EventDefinition
  | Evidence
  | EvidenceVariable
  | ExampleScenario
  | ExplanationOfBenefit
  | FamilyMemberHistory
  | Flag
  | Goal
  | GraphDefinition
  | Group
  | GuidanceResponse
  | HealthcareService
  | ImagingStudy
  | Immunization
  | ImmunizationEvaluation
  | ImmunizationRecommendation
  | ImplementationGuide
  | InsurancePlan
  | Invoice
  | Library
  | Linkage
  | List
  | Location
  | Measure
  | MeasureReport
  | Media
  | Medication
  | MedicationAdministration
  | MedicationDispense
  | MedicationKnowledge
  | MedicationRequest
  | MedicationStatement
  | MedicinalProduct
  | MedicinalProductAuthorization
  | MedicinalProductContraindication
  | MedicinalProductIndication
  | MedicinalProductIngredient
  | MedicinalProductInteraction
  | MedicinalProductManufactured
  | MedicinalProductPackaged
  | MedicinalProductPharmaceutical
  | MedicinalProductUndesirableEffect
  | MessageDefinition
  | MessageHeader
  | MolecularSequence
  | NamingSystem
  | NutritionOrder
  | Observation
  | ObservationDefinition
  | OperationDefinition
  | OperationOutcome
  | Organization
  | OrganizationAffiliation
  | Parameters
  | Patient
  | PaymentNotice
  | PaymentReconciliation
  | Person
  | PlanDefinition
  | Practitioner
  | PractitionerRole
  | Procedure
  | Provenance
  | Questionnaire
  | QuestionnaireResponse
  | RelatedPerson
  | RequestGroup
  | ResearchDefinition
  | ResearchElementDefinition
  | ResearchStudy
  | ResearchSubject
  | RiskAssessment
  | RiskEvidenceSynthesis
  | Schedule
  | SearchParameter
  | ServiceRequest
  | Slot
  | Specimen
  | SpecimenDefinition
  | StructureDefinition
  | StructureMap
  | Subscription
  | Substance
  | SubstanceNucleicAcid
  | SubstancePolymer
  | SubstanceProtein
  | SubstanceReferenceInformation
  | SubstanceSourceMaterial
  | SubstanceSpecification
  | SupplyDelivery
  | SupplyRequest
  | Task
  | TerminologyCapabilities
  | TestReport
  | TestScript
  | ValueSet
  | VerificationResult
  | VisionPrescription;
