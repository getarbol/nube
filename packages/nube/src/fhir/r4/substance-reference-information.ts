// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Range, Reference } from './datatypes';

/** Todo. */
export type SubstanceReferenceInformationGene = R4.SubstanceReferenceInformationGene;
export const SubstanceReferenceInformationGene: FhirSchema<SubstanceReferenceInformationGene> = backbone("SubstanceReferenceInformationGene", "Todo.", () => ({
  geneSequenceOrigin: one(CodeableConcept, "Todo."),
  gene: one(CodeableConcept, "Todo."),
  source: many(Reference, "Todo. Refers to: DocumentReference."),
}));

/** Todo. */
export type SubstanceReferenceInformationGeneElement = R4.SubstanceReferenceInformationGeneElement;
export const SubstanceReferenceInformationGeneElement: FhirSchema<SubstanceReferenceInformationGeneElement> = backbone("SubstanceReferenceInformationGeneElement", "Todo.", () => ({
  type: one(CodeableConcept, "Todo."),
  element: one(Identifier, "Todo."),
  source: many(Reference, "Todo. Refers to: DocumentReference."),
}));

/** Todo. */
export type SubstanceReferenceInformationClassification = R4.SubstanceReferenceInformationClassification;
export const SubstanceReferenceInformationClassification: FhirSchema<SubstanceReferenceInformationClassification> = backbone("SubstanceReferenceInformationClassification", "Todo.", () => ({
  domain: one(CodeableConcept, "Todo."),
  classification: one(CodeableConcept, "Todo."),
  subtype: many(CodeableConcept, "Todo."),
  source: many(Reference, "Todo. Refers to: DocumentReference."),
}));

/** Todo. */
export type SubstanceReferenceInformationTarget = R4.SubstanceReferenceInformationTarget;
export const SubstanceReferenceInformationTarget: FhirSchema<SubstanceReferenceInformationTarget> = backbone("SubstanceReferenceInformationTarget", "Todo.", () => ({
  target: one(Identifier, "Todo."),
  type: one(CodeableConcept, "Todo."),
  interaction: one(CodeableConcept, "Todo."),
  organism: one(CodeableConcept, "Todo."),
  organismType: one(CodeableConcept, "Todo."),
  amountQuantity: one(Quantity, "Todo."),
  amountRange: one(Range, "Todo."),
  amountString: one(string, "Todo."),
  amountType: one(CodeableConcept, "Todo."),
  source: many(Reference, "Todo. Refers to: DocumentReference."),
}), { choices: { "amount[x]": ["amountQuantity", "amountRange", "amountString"] } });

/** Todo. */
export type SubstanceReferenceInformation = R4.SubstanceReferenceInformation;
export const SubstanceReferenceInformation: FhirSchema<SubstanceReferenceInformation> = domainResource("SubstanceReferenceInformation", "Todo.", () => ({
  comment: one(string, "Todo."),
  gene: many(SubstanceReferenceInformationGene, "Todo."),
  geneElement: many(SubstanceReferenceInformationGeneElement, "Todo."),
  classification: many(SubstanceReferenceInformationClassification, "Todo."),
  target: many(SubstanceReferenceInformationTarget, "Todo."),
}));

