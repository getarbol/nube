// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** If this describes a specific package/container of the substance. */
export interface SubstanceInstance extends BackboneElement {
  /** Identifier of the package/container. */
  identifier?: Identifier;
  /** When no longer valid to use. */
  expiry?: string;
  /** The id and the extensions of expiry. */
  _expiry?: Element;
  /** Amount of substance in the package. */
  quantity?: Quantity;
}
/** If this describes a specific package/container of the substance. */
export const SubstanceInstance: FhirSchema<SubstanceInstance> = backbone(
  'SubstanceInstance',
  'If this describes a specific package/container of the substance.',
  () => ({
    identifier: one(Identifier, 'Identifier of the package/container.'),
    expiry: one(dateTime, 'When no longer valid to use.'),
    quantity: one(Quantity, 'Amount of substance in the package.'),
  })
);

/** Composition information about the substance. */
export interface SubstanceIngredient extends BackboneElement {
  /** Optional amount (concentration). */
  quantity?: Ratio;
  /** A component of the substance. Refers to: Substance. */
  substanceCodeableConcept?: CodeableConcept;
  /** A component of the substance. Refers to: Substance. */
  substanceReference?: Reference;
}
/** Composition information about the substance. */
export const SubstanceIngredient: FhirSchema<SubstanceIngredient> = backbone(
  'SubstanceIngredient',
  'Composition information about the substance.',
  () => ({
    quantity: one(Ratio, 'Optional amount (concentration).'),
    substanceCodeableConcept: one(CodeableConcept, 'A component of the substance. Refers to: Substance.'),
    substanceReference: one(Reference, 'A component of the substance. Refers to: Substance.'),
  }),
  { requiredChoices: { 'substance[x]': ['substanceCodeableConcept', 'substanceReference'] } }
);

/** A homogeneous material with a definite composition. */
export interface Substance extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Substance';
  /** Unique identifier. */
  identifier?: Identifier[];
  /** A code to indicate if the substance is actively used. */
  status?: 'active' | 'inactive' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** What class/type of substance this is. */
  category?: CodeableConcept[];
  /** What substance this is. */
  code: CodeableConcept;
  /** Textual description of the substance, comments. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** If this describes a specific package/container of the substance. */
  instance?: SubstanceInstance[];
  /** Composition information about the substance. */
  ingredient?: SubstanceIngredient[];
}
/** A homogeneous material with a definite composition. */
export const Substance: FhirSchema<Substance> = domainResource(
  'Substance',
  'A homogeneous material with a definite composition.',
  () => ({
    identifier: many(Identifier, 'Unique identifier.'),
    status: one(
      oneOf('active', 'inactive', 'entered-in-error'),
      'A code to indicate if the substance is actively used.'
    ),
    category: many(CodeableConcept, 'What class/type of substance this is.'),
    code: one(CodeableConcept, 'What substance this is.'),
    description: one(string, 'Textual description of the substance, comments.'),
    instance: many(SubstanceInstance, 'If this describes a specific package/container of the substance.'),
    ingredient: many(SubstanceIngredient, 'Composition information about the substance.'),
  }),
  { required: ['code'] }
);
