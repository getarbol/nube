// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { base64Binary, boolean, many, markdown, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Dosage, Money, Quantity, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Associated or related medication information. */
export interface MedicationKnowledgeRelatedMedicationKnowledge extends BackboneElement {
  /** Category of medicationKnowledge. */
  type: CodeableConcept;
  /** Associated documentation about the associated medication knowledge. Refers to: MedicationKnowledge. */
  reference: Reference[];
}
/** Associated or related medication information. */
export const MedicationKnowledgeRelatedMedicationKnowledge: FhirSchema<MedicationKnowledgeRelatedMedicationKnowledge> =
  backbone(
    'MedicationKnowledgeRelatedMedicationKnowledge',
    'Associated or related medication information.',
    () => ({
      type: one(CodeableConcept, 'Category of medicationKnowledge.'),
      reference: many(
        Reference,
        'Associated documentation about the associated medication knowledge. Refers to: MedicationKnowledge.'
      ),
    }),
    { required: ['type', 'reference'] }
  );

/** Associated documentation about the medication. */
export interface MedicationKnowledgeMonograph extends BackboneElement {
  /** The category of medication document. */
  type?: CodeableConcept;
  /** Associated documentation about the medication. Refers to: DocumentReference, Media. */
  source?: Reference;
}
/** Associated documentation about the medication. */
export const MedicationKnowledgeMonograph: FhirSchema<MedicationKnowledgeMonograph> = backbone(
  'MedicationKnowledgeMonograph',
  'Associated documentation about the medication.',
  () => ({
    type: one(CodeableConcept, 'The category of medication document.'),
    source: one(
      Reference,
      'Associated documentation about the medication. Refers to: DocumentReference, Media.'
    ),
  })
);

/** Active or inactive ingredient. */
export interface MedicationKnowledgeIngredient extends BackboneElement {
  /** Medication(s) or substance(s) contained in the medication. Refers to: Substance. */
  itemCodeableConcept?: CodeableConcept;
  /** Medication(s) or substance(s) contained in the medication. Refers to: Substance. */
  itemReference?: Reference;
  /** Active ingredient indicator. */
  isActive?: boolean;
  /** The id and the extensions of isActive. */
  _isActive?: Element;
  /** Quantity of ingredient present. */
  strength?: Ratio;
}
/** Active or inactive ingredient. */
export const MedicationKnowledgeIngredient: FhirSchema<MedicationKnowledgeIngredient> = backbone(
  'MedicationKnowledgeIngredient',
  'Active or inactive ingredient.',
  () => ({
    itemCodeableConcept: one(
      CodeableConcept,
      'Medication(s) or substance(s) contained in the medication. Refers to: Substance.'
    ),
    itemReference: one(
      Reference,
      'Medication(s) or substance(s) contained in the medication. Refers to: Substance.'
    ),
    isActive: one(boolean, 'Active ingredient indicator.'),
    strength: one(Ratio, 'Quantity of ingredient present.'),
  }),
  { requiredChoices: { 'item[x]': ['itemCodeableConcept', 'itemReference'] } }
);

/** The pricing of the medication. */
export interface MedicationKnowledgeCost extends BackboneElement {
  /** The category of the cost information. */
  type: CodeableConcept;
  /** The source or owner for the price information. */
  source?: string;
  /** The id and the extensions of source. */
  _source?: Element;
  /** The price of the medication. */
  cost: Money;
}
/** The pricing of the medication. */
export const MedicationKnowledgeCost: FhirSchema<MedicationKnowledgeCost> = backbone(
  'MedicationKnowledgeCost',
  'The pricing of the medication.',
  () => ({
    type: one(CodeableConcept, 'The category of the cost information.'),
    source: one(string, 'The source or owner for the price information.'),
    cost: one(Money, 'The price of the medication.'),
  }),
  { required: ['type', 'cost'] }
);

/** Program under which a medication is reviewed. */
export interface MedicationKnowledgeMonitoringProgram extends BackboneElement {
  /** Type of program under which the medication is monitored. */
  type?: CodeableConcept;
  /** Name of the reviewing program. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
}
/** Program under which a medication is reviewed. */
export const MedicationKnowledgeMonitoringProgram: FhirSchema<MedicationKnowledgeMonitoringProgram> =
  backbone('MedicationKnowledgeMonitoringProgram', 'Program under which a medication is reviewed.', () => ({
    type: one(CodeableConcept, 'Type of program under which the medication is monitored.'),
    name: one(string, 'Name of the reviewing program.'),
  }));

/** Dosage for the medication for the specific guidelines. */
export interface MedicationKnowledgeAdministrationGuidelinesDosage extends BackboneElement {
  /** Type of dosage. */
  type: CodeableConcept;
  /** Dosage for the medication for the specific guidelines. */
  dosage: Dosage[];
}
/** Dosage for the medication for the specific guidelines. */
export const MedicationKnowledgeAdministrationGuidelinesDosage: FhirSchema<MedicationKnowledgeAdministrationGuidelinesDosage> =
  backbone(
    'MedicationKnowledgeAdministrationGuidelinesDosage',
    'Dosage for the medication for the specific guidelines.',
    () => ({
      type: one(CodeableConcept, 'Type of dosage.'),
      dosage: many(Dosage, 'Dosage for the medication for the specific guidelines.'),
    }),
    { required: ['type', 'dosage'] }
  );

/** Characteristics of the patient that are relevant to the administration guidelines. */
export interface MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics extends BackboneElement {
  /** Specific characteristic that is relevant to the administration guideline. */
  characteristicCodeableConcept?: CodeableConcept;
  /** Specific characteristic that is relevant to the administration guideline. */
  characteristicQuantity?: Quantity;
  /** The specific characteristic. */
  value?: string[];
  /** The id and the extensions of value. */
  _value?: (Element | null)[];
}
/** Characteristics of the patient that are relevant to the administration guidelines. */
export const MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics: FhirSchema<MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics> =
  backbone(
    'MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics',
    'Characteristics of the patient that are relevant to the administration guidelines.',
    () => ({
      characteristicCodeableConcept: one(
        CodeableConcept,
        'Specific characteristic that is relevant to the administration guideline.'
      ),
      characteristicQuantity: one(
        Quantity,
        'Specific characteristic that is relevant to the administration guideline.'
      ),
      value: many(string, 'The specific characteristic.'),
    }),
    {
      requiredChoices: {
        'characteristic[x]': ['characteristicCodeableConcept', 'characteristicQuantity'],
      },
    }
  );

/** Guidelines for administration of the medication. */
export interface MedicationKnowledgeAdministrationGuidelines extends BackboneElement {
  /** Dosage for the medication for the specific guidelines. */
  dosage?: MedicationKnowledgeAdministrationGuidelinesDosage[];
  /** Indication for use that apply to the specific administration guidelines. Refers to: ObservationDefinition. */
  indicationCodeableConcept?: CodeableConcept;
  /** Indication for use that apply to the specific administration guidelines. Refers to: ObservationDefinition. */
  indicationReference?: Reference;
  /** Characteristics of the patient that are relevant to the administration guidelines. */
  patientCharacteristics?: MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics[];
}
/** Guidelines for administration of the medication. */
export const MedicationKnowledgeAdministrationGuidelines: FhirSchema<MedicationKnowledgeAdministrationGuidelines> =
  backbone(
    'MedicationKnowledgeAdministrationGuidelines',
    'Guidelines for administration of the medication.',
    () => ({
      dosage: many(
        MedicationKnowledgeAdministrationGuidelinesDosage,
        'Dosage for the medication for the specific guidelines.'
      ),
      indicationCodeableConcept: one(
        CodeableConcept,
        'Indication for use that apply to the specific administration guidelines. Refers to: ObservationDefinition.'
      ),
      indicationReference: one(
        Reference,
        'Indication for use that apply to the specific administration guidelines. Refers to: ObservationDefinition.'
      ),
      patientCharacteristics: many(
        MedicationKnowledgeAdministrationGuidelinesPatientCharacteristics,
        'Characteristics of the patient that are relevant to the administration guidelines.'
      ),
    }),
    { choices: { 'indication[x]': ['indicationCodeableConcept', 'indicationReference'] } }
  );

/** Categorization of the medication within a formulary or classification system. */
export interface MedicationKnowledgeMedicineClassification extends BackboneElement {
  /** The type of category for the medication (for example, therapeutic classification, therapeutic sub-classification). */
  type: CodeableConcept;
  /** Specific category assigned to the medication. */
  classification?: CodeableConcept[];
}
/** Categorization of the medication within a formulary or classification system. */
export const MedicationKnowledgeMedicineClassification: FhirSchema<MedicationKnowledgeMedicineClassification> =
  backbone(
    'MedicationKnowledgeMedicineClassification',
    'Categorization of the medication within a formulary or classification system.',
    () => ({
      type: one(
        CodeableConcept,
        'The type of category for the medication (for example, therapeutic classification, therapeutic sub-classification).'
      ),
      classification: many(CodeableConcept, 'Specific category assigned to the medication.'),
    }),
    { required: ['type'] }
  );

/** Details about packaged medications. */
export interface MedicationKnowledgePackaging extends BackboneElement {
  /** A code that defines the specific type of packaging that the medication can be found in. */
  type?: CodeableConcept;
  /** The number of product units the package would contain if fully loaded. */
  quantity?: Quantity;
}
/** Details about packaged medications. */
export const MedicationKnowledgePackaging: FhirSchema<MedicationKnowledgePackaging> = backbone(
  'MedicationKnowledgePackaging',
  'Details about packaged medications.',
  () => ({
    type: one(
      CodeableConcept,
      'A code that defines the specific type of packaging that the medication can be found in.'
    ),
    quantity: one(Quantity, 'The number of product units the package would contain if fully loaded.'),
  })
);

/** Specifies descriptive properties of the medicine. */
export interface MedicationKnowledgeDrugCharacteristic extends BackboneElement {
  /** Code specifying the type of characteristic of medication. */
  type?: CodeableConcept;
  /** Description of the characteristic. */
  valueCodeableConcept?: CodeableConcept;
  /** Description of the characteristic. */
  valueString?: string;
  /** The id and the extensions of valueString. */
  _valueString?: Element;
  /** Description of the characteristic. */
  valueQuantity?: Quantity;
  /** Description of the characteristic. */
  valueBase64Binary?: string;
  /** The id and the extensions of valueBase64Binary. */
  _valueBase64Binary?: Element;
}
/** Specifies descriptive properties of the medicine. */
export const MedicationKnowledgeDrugCharacteristic: FhirSchema<MedicationKnowledgeDrugCharacteristic> =
  backbone(
    'MedicationKnowledgeDrugCharacteristic',
    'Specifies descriptive properties of the medicine.',
    () => ({
      type: one(CodeableConcept, 'Code specifying the type of characteristic of medication.'),
      valueCodeableConcept: one(CodeableConcept, 'Description of the characteristic.'),
      valueString: one(string, 'Description of the characteristic.'),
      valueQuantity: one(Quantity, 'Description of the characteristic.'),
      valueBase64Binary: one(base64Binary, 'Description of the characteristic.'),
    }),
    {
      choices: {
        'value[x]': ['valueCodeableConcept', 'valueString', 'valueQuantity', 'valueBase64Binary'],
      },
    }
  );

/** Specifies if changes are allowed when dispensing a medication from a regulatory perspective. */
export interface MedicationKnowledgeRegulatorySubstitution extends BackboneElement {
  /** Specifies the type of substitution allowed. */
  type: CodeableConcept;
  /** Specifies if regulation allows for changes in the medication when dispensing. */
  allowed: boolean;
  /** The id and the extensions of allowed. */
  _allowed?: Element;
}
/** Specifies if changes are allowed when dispensing a medication from a regulatory perspective. */
export const MedicationKnowledgeRegulatorySubstitution: FhirSchema<MedicationKnowledgeRegulatorySubstitution> =
  backbone(
    'MedicationKnowledgeRegulatorySubstitution',
    'Specifies if changes are allowed when dispensing a medication from a regulatory perspective.',
    () => ({
      type: one(CodeableConcept, 'Specifies the type of substitution allowed.'),
      allowed: one(boolean, 'Specifies if regulation allows for changes in the medication when dispensing.'),
    }),
    { required: ['type', 'allowed'] }
  );

/** Specifies the schedule of a medication in jurisdiction. */
export interface MedicationKnowledgeRegulatorySchedule extends BackboneElement {
  /** Specifies the specific drug schedule. */
  schedule: CodeableConcept;
}
/** Specifies the schedule of a medication in jurisdiction. */
export const MedicationKnowledgeRegulatorySchedule: FhirSchema<MedicationKnowledgeRegulatorySchedule> =
  backbone(
    'MedicationKnowledgeRegulatorySchedule',
    'Specifies the schedule of a medication in jurisdiction.',
    () => ({
      schedule: one(CodeableConcept, 'Specifies the specific drug schedule.'),
    }),
    { required: ['schedule'] }
  );

/** The maximum number of units of the medication that can be dispensed in a period. */
export interface MedicationKnowledgeRegulatoryMaxDispense extends BackboneElement {
  /** The maximum number of units of the medication that can be dispensed. */
  quantity: Quantity;
  /** The period that applies to the maximum number of units. */
  period?: Quantity;
}
/** The maximum number of units of the medication that can be dispensed in a period. */
export const MedicationKnowledgeRegulatoryMaxDispense: FhirSchema<MedicationKnowledgeRegulatoryMaxDispense> =
  backbone(
    'MedicationKnowledgeRegulatoryMaxDispense',
    'The maximum number of units of the medication that can be dispensed in a period.',
    () => ({
      quantity: one(Quantity, 'The maximum number of units of the medication that can be dispensed.'),
      period: one(Quantity, 'The period that applies to the maximum number of units.'),
    }),
    { required: ['quantity'] }
  );

/** Regulatory information about a medication. */
export interface MedicationKnowledgeRegulatory extends BackboneElement {
  /** Specifies the authority of the regulation. Refers to: Organization. */
  regulatoryAuthority: Reference;
  /** Specifies if changes are allowed when dispensing a medication from a regulatory perspective. */
  substitution?: MedicationKnowledgeRegulatorySubstitution[];
  /** Specifies the schedule of a medication in jurisdiction. */
  schedule?: MedicationKnowledgeRegulatorySchedule[];
  /** The maximum number of units of the medication that can be dispensed in a period. */
  maxDispense?: MedicationKnowledgeRegulatoryMaxDispense;
}
/** Regulatory information about a medication. */
export const MedicationKnowledgeRegulatory: FhirSchema<MedicationKnowledgeRegulatory> = backbone(
  'MedicationKnowledgeRegulatory',
  'Regulatory information about a medication.',
  () => ({
    regulatoryAuthority: one(
      Reference,
      'Specifies the authority of the regulation. Refers to: Organization.'
    ),
    substitution: many(
      MedicationKnowledgeRegulatorySubstitution,
      'Specifies if changes are allowed when dispensing a medication from a regulatory perspective.'
    ),
    schedule: many(
      MedicationKnowledgeRegulatorySchedule,
      'Specifies the schedule of a medication in jurisdiction.'
    ),
    maxDispense: one(
      MedicationKnowledgeRegulatoryMaxDispense,
      'The maximum number of units of the medication that can be dispensed in a period.'
    ),
  }),
  { required: ['regulatoryAuthority'] }
);

/** The time course of drug absorption, distribution, metabolism and excretion of a medication from the body. */
export interface MedicationKnowledgeKinetics extends BackboneElement {
  /** The drug concentration measured at certain discrete points in time. */
  areaUnderCurve?: Quantity[];
  /** The median lethal dose of a drug. */
  lethalDose50?: Quantity[];
  /** Time required for concentration in the body to decrease by half. */
  halfLifePeriod?: Quantity;
}
/** The time course of drug absorption, distribution, metabolism and excretion of a medication from the body. */
export const MedicationKnowledgeKinetics: FhirSchema<MedicationKnowledgeKinetics> = backbone(
  'MedicationKnowledgeKinetics',
  'The time course of drug absorption, distribution, metabolism and excretion of a medication from the body.',
  () => ({
    areaUnderCurve: many(Quantity, 'The drug concentration measured at certain discrete points in time.'),
    lethalDose50: many(Quantity, 'The median lethal dose of a drug.'),
    halfLifePeriod: one(Quantity, 'Time required for concentration in the body to decrease by half.'),
  })
);

/** Information about a medication that is used to support knowledge. */
export interface MedicationKnowledge extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicationKnowledge';
  /** Code that identifies this medication. */
  code?: CodeableConcept;
  /** A code to indicate if the medication is in active use. */
  status?: 'active' | 'inactive' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Manufacturer of the item. Refers to: Organization. */
  manufacturer?: Reference;
  /** Describes the form of the item. */
  doseForm?: CodeableConcept;
  /** Amount of drug in package. */
  amount?: Quantity;
  /** Additional names for a medication. */
  synonym?: string[];
  /** The id and the extensions of synonym. */
  _synonym?: (Element | null)[];
  /** Associated or related medication information. */
  relatedMedicationKnowledge?: MedicationKnowledgeRelatedMedicationKnowledge[];
  /** A medication resource that is associated with this medication. Refers to: Medication. */
  associatedMedication?: Reference[];
  /** Category of the medication or product. */
  productType?: CodeableConcept[];
  /** Associated documentation about the medication. */
  monograph?: MedicationKnowledgeMonograph[];
  /** Active or inactive ingredient. */
  ingredient?: MedicationKnowledgeIngredient[];
  /** The instructions for preparing the medication. */
  preparationInstruction?: string;
  /** The id and the extensions of preparationInstruction. */
  _preparationInstruction?: Element;
  /** The intended or approved route of administration. */
  intendedRoute?: CodeableConcept[];
  /** The pricing of the medication. */
  cost?: MedicationKnowledgeCost[];
  /** Program under which a medication is reviewed. */
  monitoringProgram?: MedicationKnowledgeMonitoringProgram[];
  /** Guidelines for administration of the medication. */
  administrationGuidelines?: MedicationKnowledgeAdministrationGuidelines[];
  /** Categorization of the medication within a formulary or classification system. */
  medicineClassification?: MedicationKnowledgeMedicineClassification[];
  /** Details about packaged medications. */
  packaging?: MedicationKnowledgePackaging;
  /** Specifies descriptive properties of the medicine. */
  drugCharacteristic?: MedicationKnowledgeDrugCharacteristic[];
  /** Potential clinical issue with or between medication(s). Refers to: DetectedIssue. */
  contraindication?: Reference[];
  /** Regulatory information about a medication. */
  regulatory?: MedicationKnowledgeRegulatory[];
  /** The time course of drug absorption, distribution, metabolism and excretion of a medication from the body. */
  kinetics?: MedicationKnowledgeKinetics[];
}
/** Information about a medication that is used to support knowledge. */
export const MedicationKnowledge: FhirSchema<MedicationKnowledge> = domainResource(
  'MedicationKnowledge',
  'Information about a medication that is used to support knowledge.',
  () => ({
    code: one(CodeableConcept, 'Code that identifies this medication.'),
    status: one(
      oneOf('active', 'inactive', 'entered-in-error'),
      'A code to indicate if the medication is in active use.'
    ),
    manufacturer: one(Reference, 'Manufacturer of the item. Refers to: Organization.'),
    doseForm: one(CodeableConcept, 'Describes the form of the item.'),
    amount: one(Quantity, 'Amount of drug in package.'),
    synonym: many(string, 'Additional names for a medication.'),
    relatedMedicationKnowledge: many(
      MedicationKnowledgeRelatedMedicationKnowledge,
      'Associated or related medication information.'
    ),
    associatedMedication: many(
      Reference,
      'A medication resource that is associated with this medication. Refers to: Medication.'
    ),
    productType: many(CodeableConcept, 'Category of the medication or product.'),
    monograph: many(MedicationKnowledgeMonograph, 'Associated documentation about the medication.'),
    ingredient: many(MedicationKnowledgeIngredient, 'Active or inactive ingredient.'),
    preparationInstruction: one(markdown, 'The instructions for preparing the medication.'),
    intendedRoute: many(CodeableConcept, 'The intended or approved route of administration.'),
    cost: many(MedicationKnowledgeCost, 'The pricing of the medication.'),
    monitoringProgram: many(
      MedicationKnowledgeMonitoringProgram,
      'Program under which a medication is reviewed.'
    ),
    administrationGuidelines: many(
      MedicationKnowledgeAdministrationGuidelines,
      'Guidelines for administration of the medication.'
    ),
    medicineClassification: many(
      MedicationKnowledgeMedicineClassification,
      'Categorization of the medication within a formulary or classification system.'
    ),
    packaging: one(MedicationKnowledgePackaging, 'Details about packaged medications.'),
    drugCharacteristic: many(
      MedicationKnowledgeDrugCharacteristic,
      'Specifies descriptive properties of the medicine.'
    ),
    contraindication: many(
      Reference,
      'Potential clinical issue with or between medication(s). Refers to: DetectedIssue.'
    ),
    regulatory: many(MedicationKnowledgeRegulatory, 'Regulatory information about a medication.'),
    kinetics: many(
      MedicationKnowledgeKinetics,
      'The time course of drug absorption, distribution, metabolism and excretion of a medication from the body.'
    ),
  })
);
