// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, choice, listedCode, many, markdown, one, required, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Dosage, Money, Quantity, Ratio, Reference } from './datatypes';

/** Associated or related medication information. */
export type MedicationKnowledgeRelatedMedicationKnowledge = R4.MedicationKnowledgeRelatedMedicationKnowledge;
export const MedicationKnowledgeRelatedMedicationKnowledge: FhirSchema<MedicationKnowledgeRelatedMedicationKnowledge> = backbone("MedicationKnowledgeRelatedMedicationKnowledge", "Associated or related medication information.", () => ({
  type: required(one(CodeableConcept, "Category of medicationKnowledge.")),
  reference: required(many(Reference, "Associated documentation about the associated medication knowledge. Refers to: MedicationKnowledge.")),
}));

/** Associated documentation about the medication. */
export type MedicationKnowledgeMonograph = R4.MedicationKnowledgeMonograph;
export const MedicationKnowledgeMonograph: FhirSchema<MedicationKnowledgeMonograph> = backbone("MedicationKnowledgeMonograph", "Associated documentation about the medication.", () => ({
  type: one(CodeableConcept, "The category of medication document."),
  source: one(Reference, "Associated documentation about the medication. Refers to: DocumentReference, Media."),
}));

/** Active or inactive ingredient. */
export type MedicationKnowledgeIngredient = R4.MedicationKnowledgeIngredient;
export const MedicationKnowledgeIngredient: FhirSchema<MedicationKnowledgeIngredient> = backbone("MedicationKnowledgeIngredient", "Active or inactive ingredient.", () => ({
  item: required(choice({ CodeableConcept, Reference }, "Medication(s) or substance(s) contained in the medication. Refers to: Substance.")),
  isActive: one(boolean, "Active ingredient indicator."),
  strength: one(Ratio, "Quantity of ingredient present."),
}));

/** The pricing of the medication. */
export type MedicationKnowledgeCost = R4.MedicationKnowledgeCost;
export const MedicationKnowledgeCost: FhirSchema<MedicationKnowledgeCost> = backbone("MedicationKnowledgeCost", "The pricing of the medication.", () => ({
  type: required(one(CodeableConcept, "The category of the cost information.")),
  source: one(string, "The source or owner for the price information."),
  cost: required(one(Money, "The price of the medication.")),
}));

/** Program under which a medication is reviewed. */
export type MedicationKnowledgeMonitoringProgram = R4.MedicationKnowledgeMonitoringProgram;
export const MedicationKnowledgeMonitoringProgram: FhirSchema<MedicationKnowledgeMonitoringProgram> = backbone("MedicationKnowledgeMonitoringProgram", "Program under which a medication is reviewed.", () => ({
  type: one(CodeableConcept, "Type of program under which the medication is monitored."),
  name: one(string, "Name of the reviewing program."),
}));

/** Dosage for the medication for the specific guidelines. */
export type MedicationKnowledgeAdministrationGuidelinesDosage = R4.MedicationKnowledgeAdministrationGuidelinesDosage;
export const MedicationKnowledgeAdministrationGuidelinesDosage: FhirSchema<MedicationKnowledgeAdministrationGuidelinesDosage> = backbone("MedicationKnowledgeAdministrationGuidelinesDosage", "Dosage for the medication for the specific guidelines.", () => ({
  type: required(one(CodeableConcept, "Type of dosage.")),
  dosage: required(many(Dosage, "Dosage for the medication for the specific guidelines.")),
}));

/** Characteristics of the patient that are relevant to the administration guidelines. */
export type MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics = R4.MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics;
export const MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics: FhirSchema<MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics> = backbone("MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics", "Characteristics of the patient that are relevant to the administration guidelines.", () => ({
  characteristic: required(choice({ CodeableConcept, Quantity }, "Specific characteristic that is relevant to the administration guideline.")),
  value: many(string, "The specific characteristic."),
}));

/** Guidelines for administration of the medication. */
export type MedicationKnowledgeAdministrationGuidelines = R4.MedicationKnowledgeAdministrationGuidelines;
export const MedicationKnowledgeAdministrationGuidelines: FhirSchema<MedicationKnowledgeAdministrationGuidelines> = backbone("MedicationKnowledgeAdministrationGuidelines", "Guidelines for administration of the medication.", () => ({
  dosage: many(MedicationKnowledgeAdministrationGuidelinesDosage),
  indication: choice({ CodeableConcept, Reference }, "Indication for use that apply to the specific administration guidelines. Refers to: ObservationDefinition."),
  patientCharacteristics: many(MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics),
}));

/** Categorization of the medication within a formulary or classification system. */
export type MedicationKnowledgeMedicineClassification = R4.MedicationKnowledgeMedicineClassification;
export const MedicationKnowledgeMedicineClassification: FhirSchema<MedicationKnowledgeMedicineClassification> = backbone("MedicationKnowledgeMedicineClassification", "Categorization of the medication within a formulary or classification system.", () => ({
  type: required(one(CodeableConcept, "The type of category for the medication (for example, therapeutic classification, therapeutic sub-classification).")),
  classification: many(CodeableConcept, "Specific category assigned to the medication."),
}));

/** Details about packaged medications. */
export type MedicationKnowledgePackaging = R4.MedicationKnowledgePackaging;
export const MedicationKnowledgePackaging: FhirSchema<MedicationKnowledgePackaging> = backbone("MedicationKnowledgePackaging", "Details about packaged medications.", () => ({
  type: one(CodeableConcept, "A code that defines the specific type of packaging that the medication can be found in."),
  quantity: one(Quantity, "The number of product units the package would contain if fully loaded."),
}));

/** Specifies descriptive properties of the medicine. */
export type MedicationKnowledgeDrugCharacteristic = R4.MedicationKnowledgeDrugCharacteristic;
export const MedicationKnowledgeDrugCharacteristic: FhirSchema<MedicationKnowledgeDrugCharacteristic> = backbone("MedicationKnowledgeDrugCharacteristic", "Specifies descriptive properties of the medicine.", () => ({
  type: one(CodeableConcept, "Code specifying the type of characteristic of medication."),
  value: choice({ CodeableConcept, string, Quantity, base64Binary }, "Description of the characteristic."),
}));

/** Specifies if changes are allowed when dispensing a medication from a regulatory perspective. */
export type MedicationKnowledgeRegulatorySubstitution = R4.MedicationKnowledgeRegulatorySubstitution;
export const MedicationKnowledgeRegulatorySubstitution: FhirSchema<MedicationKnowledgeRegulatorySubstitution> = backbone("MedicationKnowledgeRegulatorySubstitution", "Specifies if changes are allowed when dispensing a medication from a regulatory perspective.", () => ({
  type: required(one(CodeableConcept, "Specifies the type of substitution allowed.")),
  allowed: required(one(boolean, "Specifies if regulation allows for changes in the medication when dispensing.")),
}));

/** Specifies the schedule of a medication in jurisdiction. */
export type MedicationKnowledgeRegulatorySchedule = R4.MedicationKnowledgeRegulatorySchedule;
export const MedicationKnowledgeRegulatorySchedule: FhirSchema<MedicationKnowledgeRegulatorySchedule> = backbone("MedicationKnowledgeRegulatorySchedule", "Specifies the schedule of a medication in jurisdiction.", () => ({
  schedule: required(one(CodeableConcept, "Specifies the specific drug schedule.")),
}));

/** The maximum number of units of the medication that can be dispensed in a period. */
export type MedicationKnowledgeRegulatoryMaxDispense = R4.MedicationKnowledgeRegulatoryMaxDispense;
export const MedicationKnowledgeRegulatoryMaxDispense: FhirSchema<MedicationKnowledgeRegulatoryMaxDispense> = backbone("MedicationKnowledgeRegulatoryMaxDispense", "The maximum number of units of the medication that can be dispensed in a period.", () => ({
  quantity: required(one(Quantity, "The maximum number of units of the medication that can be dispensed.")),
  period: one(Quantity, "The period that applies to the maximum number of units."),
}));

/** Regulatory information about a medication. */
export type MedicationKnowledgeRegulatory = R4.MedicationKnowledgeRegulatory;
export const MedicationKnowledgeRegulatory: FhirSchema<MedicationKnowledgeRegulatory> = backbone("MedicationKnowledgeRegulatory", "Regulatory information about a medication.", () => ({
  regulatoryAuthority: required(one(Reference, "Specifies the authority of the regulation. Refers to: Organization.")),
  substitution: many(MedicationKnowledgeRegulatorySubstitution),
  schedule: many(MedicationKnowledgeRegulatorySchedule),
  maxDispense: one(MedicationKnowledgeRegulatoryMaxDispense),
}));

/** The time course of drug absorption, distribution, metabolism and excretion of a medication from the body. */
export type MedicationKnowledgeKinetics = R4.MedicationKnowledgeKinetics;
export const MedicationKnowledgeKinetics: FhirSchema<MedicationKnowledgeKinetics> = backbone("MedicationKnowledgeKinetics", "The time course of drug absorption, distribution, metabolism and excretion of a medication from the body.", () => ({
  areaUnderCurve: many(Quantity, "The drug concentration measured at certain discrete points in time."),
  lethalDose50: many(Quantity, "The median lethal dose of a drug."),
  halfLifePeriod: one(Quantity, "Time required for concentration in the body to decrease by half."),
}));

/** Information about a medication that is used to support knowledge. */
export type MedicationKnowledge = R4.MedicationKnowledge;
export const MedicationKnowledge: FhirSchema<MedicationKnowledge> = domainResource("MedicationKnowledge", "Information about a medication that is used to support knowledge.", () => ({
  code: one(CodeableConcept, "Code that identifies this medication."),
  status: one(listedCode("active", "inactive", "entered-in-error"), "A code to indicate if the medication is in active use."),
  manufacturer: one(Reference, "Manufacturer of the item. Refers to: Organization."),
  doseForm: one(CodeableConcept, "Describes the form of the item."),
  amount: one(Quantity, "Amount of drug in package."),
  synonym: many(string, "Additional names for a medication."),
  relatedMedicationKnowledge: many(MedicationKnowledgeRelatedMedicationKnowledge),
  associatedMedication: many(Reference, "A medication resource that is associated with this medication. Refers to: Medication."),
  productType: many(CodeableConcept, "Category of the medication or product."),
  monograph: many(MedicationKnowledgeMonograph),
  ingredient: many(MedicationKnowledgeIngredient),
  preparationInstruction: one(markdown, "The instructions for preparing the medication."),
  intendedRoute: many(CodeableConcept, "The intended or approved route of administration."),
  cost: many(MedicationKnowledgeCost),
  monitoringProgram: many(MedicationKnowledgeMonitoringProgram),
  administrationGuidelines: many(MedicationKnowledgeAdministrationGuidelines),
  medicineClassification: many(MedicationKnowledgeMedicineClassification),
  packaging: one(MedicationKnowledgePackaging),
  drugCharacteristic: many(MedicationKnowledgeDrugCharacteristic),
  contraindication: many(Reference, "Potential clinical issue with or between medication(s). Refers to: DetectedIssue."),
  regulatory: many(MedicationKnowledgeRegulatory),
  kinetics: many(MedicationKnowledgeKinetics),
}));

