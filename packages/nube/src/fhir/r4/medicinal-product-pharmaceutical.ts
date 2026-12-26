// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Ratio, Reference } from './datatypes';

/** Characteristics e.g. a products onset of action. */
export type MedicinalProductPharmaceuticalCharacteristics = R4.MedicinalProductPharmaceuticalCharacteristics;
export const MedicinalProductPharmaceuticalCharacteristics: FhirSchema<MedicinalProductPharmaceuticalCharacteristics> = backbone("MedicinalProductPharmaceuticalCharacteristics", "Characteristics e.g. a products onset of action.", () => ({
  code: one(CodeableConcept, "A coded characteristic."),
  status: one(CodeableConcept, "The status of characteristic e.g. assigned or pending."),
}), { required: ["code"] });

/** A species specific time during which consumption of animal product is not appropriate. */
export type MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod = R4.MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod;
export const MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod: FhirSchema<MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod> = backbone("MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod", "A species specific time during which consumption of animal product is not appropriate.", () => ({
  tissue: one(CodeableConcept, "Coded expression for the type of tissue for which the withdrawal period applues, e.g. meat, milk."),
  value: one(Quantity, "A value for the time."),
  supportingInformation: one(string, "Extra information about the withdrawal period."),
}), { required: ["tissue", "value"] });

/** A species for which this route applies. */
export type MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies = R4.MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies;
export const MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies: FhirSchema<MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies> = backbone("MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies", "A species for which this route applies.", () => ({
  code: one(CodeableConcept, "Coded expression for the species."),
  withdrawalPeriod: many(MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpeciesWithdrawalPeriod, "A species specific time during which consumption of animal product is not appropriate."),
}), { required: ["code"] });

/** The path by which the pharmaceutical product is taken into or makes contact with the body. */
export type MedicinalProductPharmaceuticalRouteOfAdministration = R4.MedicinalProductPharmaceuticalRouteOfAdministration;
export const MedicinalProductPharmaceuticalRouteOfAdministration: FhirSchema<MedicinalProductPharmaceuticalRouteOfAdministration> = backbone("MedicinalProductPharmaceuticalRouteOfAdministration", "The path by which the pharmaceutical product is taken into or makes contact with the body.", () => ({
  code: one(CodeableConcept, "Coded expression for the route."),
  firstDose: one(Quantity, "The first dose (dose quantity) administered in humans can be specified, for a product under investigation, using a numerical value and its unit of measurement."),
  maxSingleDose: one(Quantity, "The maximum single dose that can be administered as per the protocol of a clinical trial can be specified using a numerical value and its unit of measurement."),
  maxDosePerDay: one(Quantity, "The maximum dose per day (maximum dose quantity to be administered in any one 24-h period) that can be administered as per the protocol referenced in the clinical trial authorisation."),
  maxDosePerTreatmentPeriod: one(Ratio, "The maximum dose per treatment period that can be administered as per the protocol referenced in the clinical trial authorisation."),
  maxTreatmentPeriod: one(Quantity, "The maximum treatment period during which an Investigational Medicinal Product can be administered as per the protocol referenced in the clinical trial authorisation."),
  targetSpecies: many(MedicinalProductPharmaceuticalRouteOfAdministrationTargetSpecies, "A species for which this route applies."),
}), { required: ["code"] });

/** A pharmaceutical product described in terms of its composition and dose form. */
export type MedicinalProductPharmaceutical = R4.MedicinalProductPharmaceutical;
export const MedicinalProductPharmaceutical: FhirSchema<MedicinalProductPharmaceutical> = domainResource("MedicinalProductPharmaceutical", "A pharmaceutical product described in terms of its composition and dose form.", () => ({
  identifier: many(Identifier, "An identifier for the pharmaceutical medicinal product."),
  administrableDoseForm: one(CodeableConcept, "The administrable dose form, after necessary reconstitution."),
  unitOfPresentation: one(CodeableConcept, "Todo."),
  ingredient: many(Reference, "Ingredient. Refers to: MedicinalProductIngredient."),
  device: many(Reference, "Accompanying device. Refers to: DeviceDefinition."),
  characteristics: many(MedicinalProductPharmaceuticalCharacteristics, "Characteristics e.g. a products onset of action."),
  routeOfAdministration: many(MedicinalProductPharmaceuticalRouteOfAdministration, "The path by which the pharmaceutical product is taken into or makes contact with the body."),
}), { required: ["administrableDoseForm", "routeOfAdministration"] });

