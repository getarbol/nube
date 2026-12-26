// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Population, Reference } from './datatypes';

/** Information about the use of the medicinal product in relation to other therapies described as part of the indication. */
export type MedicinalProductContraindicationOtherTherapy = R4.MedicinalProductContraindicationOtherTherapy;
export const MedicinalProductContraindicationOtherTherapy: FhirSchema<MedicinalProductContraindicationOtherTherapy> = backbone("MedicinalProductContraindicationOtherTherapy", "Information about the use of the medicinal product in relation to other therapies described as part of the indication.", () => ({
  therapyRelationshipType: one(CodeableConcept, "The type of relationship between the medicinal product indication or contraindication and another therapy."),
  medicationCodeableConcept: one(CodeableConcept, "Reference to a specific medication (active substance, medicinal product or class of products) as part of an indication or contraindication. Refers to: MedicinalProduct, Medication, Substance, SubstanceSpecification."),
  medicationReference: one(Reference, "Reference to a specific medication (active substance, medicinal product or class of products) as part of an indication or contraindication. Refers to: MedicinalProduct, Medication, Substance, SubstanceSpecification."),
}), { required: ["therapyRelationshipType"], requiredChoices: { "medication[x]": ["medicationCodeableConcept", "medicationReference"] } });

/** The clinical particulars - indications, contraindications etc. of a medicinal product, including for regulatory purposes. */
export type MedicinalProductContraindication = R4.MedicinalProductContraindication;
export const MedicinalProductContraindication: FhirSchema<MedicinalProductContraindication> = domainResource("MedicinalProductContraindication", "The clinical particulars - indications, contraindications etc. of a medicinal product, including for regulatory purposes.", () => ({
  subject: many(Reference, "The medication for which this is an indication. Refers to: MedicinalProduct, Medication."),
  disease: one(CodeableConcept, "The disease, symptom or procedure for the contraindication."),
  diseaseStatus: one(CodeableConcept, "The status of the disease or symptom for the contraindication."),
  comorbidity: many(CodeableConcept, "A comorbidity (concurrent condition) or coinfection."),
  therapeuticIndication: many(Reference, "Information about the use of the medicinal product in relation to other therapies as part of the indication. Refers to: MedicinalProductIndication."),
  otherTherapy: many(MedicinalProductContraindicationOtherTherapy, "Information about the use of the medicinal product in relation to other therapies described as part of the indication."),
  population: many(Population, "The population group to which this applies."),
}));

