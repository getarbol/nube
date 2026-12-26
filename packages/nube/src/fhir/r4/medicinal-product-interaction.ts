// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** The specific medication, food or laboratory test that interacts. */
export interface MedicinalProductInteractionInteractant extends BackboneElement {
  /** The specific medication, food or laboratory test that interacts. Refers to: MedicinalProduct, Medication, Substance, ObservationDefinition. */
  itemReference?: Reference;
  /** The specific medication, food or laboratory test that interacts. Refers to: MedicinalProduct, Medication, Substance, ObservationDefinition. */
  itemCodeableConcept?: CodeableConcept;
}
/** The specific medication, food or laboratory test that interacts. */
export const MedicinalProductInteractionInteractant: FhirSchema<MedicinalProductInteractionInteractant> =
  backbone(
    'MedicinalProductInteractionInteractant',
    'The specific medication, food or laboratory test that interacts.',
    () => ({
      itemReference: one(
        Reference,
        'The specific medication, food or laboratory test that interacts. Refers to: MedicinalProduct, Medication, Substance, ObservationDefinition.'
      ),
      itemCodeableConcept: one(
        CodeableConcept,
        'The specific medication, food or laboratory test that interacts. Refers to: MedicinalProduct, Medication, Substance, ObservationDefinition.'
      ),
    }),
    { requiredChoices: { 'item[x]': ['itemReference', 'itemCodeableConcept'] } }
  );

/** The interactions of the medicinal product with other medicinal products, or other forms of interactions. */
export interface MedicinalProductInteraction extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductInteraction';
  /** The medication for which this is a described interaction. Refers to: MedicinalProduct, Medication, Substance. */
  subject?: Reference[];
  /** The interaction described. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** The specific medication, food or laboratory test that interacts. */
  interactant?: MedicinalProductInteractionInteractant[];
  /** The type of the interaction e.g. drug-drug interaction, drug-food interaction, drug-lab test interaction. */
  type?: CodeableConcept;
  /** The effect of the interaction, for example "reduced gastric absorption of primary medication". */
  effect?: CodeableConcept;
  /** The incidence of the interaction, e.g. theoretical, observed. */
  incidence?: CodeableConcept;
  /** Actions for managing the interaction. */
  management?: CodeableConcept;
}
/** The interactions of the medicinal product with other medicinal products, or other forms of interactions. */
export const MedicinalProductInteraction: FhirSchema<MedicinalProductInteraction> = domainResource(
  'MedicinalProductInteraction',
  'The interactions of the medicinal product with other medicinal products, or other forms of interactions.',
  () => ({
    subject: many(
      Reference,
      'The medication for which this is a described interaction. Refers to: MedicinalProduct, Medication, Substance.'
    ),
    description: one(string, 'The interaction described.'),
    interactant: many(
      MedicinalProductInteractionInteractant,
      'The specific medication, food or laboratory test that interacts.'
    ),
    type: one(
      CodeableConcept,
      'The type of the interaction e.g. drug-drug interaction, drug-food interaction, drug-lab test interaction.'
    ),
    effect: one(
      CodeableConcept,
      'The effect of the interaction, for example "reduced gastric absorption of primary medication".'
    ),
    incidence: one(CodeableConcept, 'The incidence of the interaction, e.g. theoretical, observed.'),
    management: one(CodeableConcept, 'Actions for managing the interaction.'),
  })
);
