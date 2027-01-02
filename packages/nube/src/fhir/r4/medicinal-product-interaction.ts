// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { choice, many, one, required, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Reference } from './datatypes';

/** The specific medication, food or laboratory test that interacts. */
export type MedicinalProductInteractionInteractant = R4.MedicinalProductInteractionInteractant;
export const MedicinalProductInteractionInteractant: FhirSchema<MedicinalProductInteractionInteractant> = backbone("MedicinalProductInteractionInteractant", "The specific medication, food or laboratory test that interacts.", () => ({
  item: required(choice({ Reference, CodeableConcept }, "The specific medication, food or laboratory test that interacts. Refers to: MedicinalProduct, Medication, Substance, ObservationDefinition.")),
}));

/** The interactions of the medicinal product with other medicinal products, or other forms of interactions. */
export type MedicinalProductInteraction = R4.MedicinalProductInteraction;
export const MedicinalProductInteraction: FhirSchema<MedicinalProductInteraction> = domainResource("MedicinalProductInteraction", "The interactions of the medicinal product with other medicinal products, or other forms of interactions.", () => ({
  subject: many(Reference, "The medication for which this is a described interaction. Refers to: MedicinalProduct, Medication, Substance."),
  description: one(string, "The interaction described."),
  interactant: many(MedicinalProductInteractionInteractant),
  type: one(CodeableConcept, "The type of the interaction e.g. drug-drug interaction, drug-food interaction, drug-lab test interaction."),
  effect: one(CodeableConcept, "The effect of the interaction, for example \"reduced gastric absorption of primary medication\"."),
  incidence: one(CodeableConcept, "The incidence of the interaction, e.g. theoretical, observed."),
  management: one(CodeableConcept, "Actions for managing the interaction."),
}));

