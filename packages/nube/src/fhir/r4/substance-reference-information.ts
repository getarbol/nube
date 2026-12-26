// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Range, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Todo. */
export interface SubstanceReferenceInformationGene extends BackboneElement {
  /** Todo. */
  geneSequenceOrigin?: CodeableConcept;
  /** Todo. */
  gene?: CodeableConcept;
  /** Todo. Refers to: DocumentReference. */
  source?: Reference[];
}
/** Todo. */
export const SubstanceReferenceInformationGene: FhirSchema<SubstanceReferenceInformationGene> = backbone(
  'SubstanceReferenceInformationGene',
  'Todo.',
  () => ({
    geneSequenceOrigin: one(CodeableConcept, 'Todo.'),
    gene: one(CodeableConcept, 'Todo.'),
    source: many(Reference, 'Todo. Refers to: DocumentReference.'),
  })
);

/** Todo. */
export interface SubstanceReferenceInformationGeneElement extends BackboneElement {
  /** Todo. */
  type?: CodeableConcept;
  /** Todo. */
  element?: Identifier;
  /** Todo. Refers to: DocumentReference. */
  source?: Reference[];
}
/** Todo. */
export const SubstanceReferenceInformationGeneElement: FhirSchema<SubstanceReferenceInformationGeneElement> =
  backbone('SubstanceReferenceInformationGeneElement', 'Todo.', () => ({
    type: one(CodeableConcept, 'Todo.'),
    element: one(Identifier, 'Todo.'),
    source: many(Reference, 'Todo. Refers to: DocumentReference.'),
  }));

/** Todo. */
export interface SubstanceReferenceInformationClassification extends BackboneElement {
  /** Todo. */
  domain?: CodeableConcept;
  /** Todo. */
  classification?: CodeableConcept;
  /** Todo. */
  subtype?: CodeableConcept[];
  /** Todo. Refers to: DocumentReference. */
  source?: Reference[];
}
/** Todo. */
export const SubstanceReferenceInformationClassification: FhirSchema<SubstanceReferenceInformationClassification> =
  backbone('SubstanceReferenceInformationClassification', 'Todo.', () => ({
    domain: one(CodeableConcept, 'Todo.'),
    classification: one(CodeableConcept, 'Todo.'),
    subtype: many(CodeableConcept, 'Todo.'),
    source: many(Reference, 'Todo. Refers to: DocumentReference.'),
  }));

/** Todo. */
export interface SubstanceReferenceInformationTarget extends BackboneElement {
  /** Todo. */
  target?: Identifier;
  /** Todo. */
  type?: CodeableConcept;
  /** Todo. */
  interaction?: CodeableConcept;
  /** Todo. */
  organism?: CodeableConcept;
  /** Todo. */
  organismType?: CodeableConcept;
  /** Todo. */
  amountQuantity?: Quantity;
  /** Todo. */
  amountRange?: Range;
  /** Todo. */
  amountString?: string;
  /** The id and the extensions of amountString. */
  _amountString?: Element;
  /** Todo. */
  amountType?: CodeableConcept;
  /** Todo. Refers to: DocumentReference. */
  source?: Reference[];
}
/** Todo. */
export const SubstanceReferenceInformationTarget: FhirSchema<SubstanceReferenceInformationTarget> = backbone(
  'SubstanceReferenceInformationTarget',
  'Todo.',
  () => ({
    target: one(Identifier, 'Todo.'),
    type: one(CodeableConcept, 'Todo.'),
    interaction: one(CodeableConcept, 'Todo.'),
    organism: one(CodeableConcept, 'Todo.'),
    organismType: one(CodeableConcept, 'Todo.'),
    amountQuantity: one(Quantity, 'Todo.'),
    amountRange: one(Range, 'Todo.'),
    amountString: one(string, 'Todo.'),
    amountType: one(CodeableConcept, 'Todo.'),
    source: many(Reference, 'Todo. Refers to: DocumentReference.'),
  }),
  { choices: { 'amount[x]': ['amountQuantity', 'amountRange', 'amountString'] } }
);

/** Todo. */
export interface SubstanceReferenceInformation extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SubstanceReferenceInformation';
  /** Todo. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Todo. */
  gene?: SubstanceReferenceInformationGene[];
  /** Todo. */
  geneElement?: SubstanceReferenceInformationGeneElement[];
  /** Todo. */
  classification?: SubstanceReferenceInformationClassification[];
  /** Todo. */
  target?: SubstanceReferenceInformationTarget[];
}
/** Todo. */
export const SubstanceReferenceInformation: FhirSchema<SubstanceReferenceInformation> = domainResource(
  'SubstanceReferenceInformation',
  'Todo.',
  () => ({
    comment: one(string, 'Todo.'),
    gene: many(SubstanceReferenceInformationGene, 'Todo.'),
    geneElement: many(SubstanceReferenceInformationGeneElement, 'Todo.'),
    classification: many(SubstanceReferenceInformationClassification, 'Todo.'),
    target: many(SubstanceReferenceInformationTarget, 'Todo.'),
  })
);
