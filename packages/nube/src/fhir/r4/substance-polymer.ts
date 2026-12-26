// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, integer, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, SubstanceAmount } from './datatypes';

/** Todo. */
export type SubstancePolymerMonomerSetStartingMaterial = R4.SubstancePolymerMonomerSetStartingMaterial;
export const SubstancePolymerMonomerSetStartingMaterial: FhirSchema<SubstancePolymerMonomerSetStartingMaterial> = backbone("SubstancePolymerMonomerSetStartingMaterial", "Todo.", () => ({
  material: one(CodeableConcept, "Todo."),
  type: one(CodeableConcept, "Todo."),
  isDefining: one(boolean, "Todo."),
  amount: one(SubstanceAmount, "Todo."),
}));

/** Todo. */
export type SubstancePolymerMonomerSet = R4.SubstancePolymerMonomerSet;
export const SubstancePolymerMonomerSet: FhirSchema<SubstancePolymerMonomerSet> = backbone("SubstancePolymerMonomerSet", "Todo.", () => ({
  ratioType: one(CodeableConcept, "Todo."),
  startingMaterial: many(SubstancePolymerMonomerSetStartingMaterial, "Todo."),
}));

/** Todo. */
export type SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation = R4.SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation;
export const SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation: FhirSchema<SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation> = backbone("SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation", "Todo.", () => ({
  degree: one(CodeableConcept, "Todo."),
  amount: one(SubstanceAmount, "Todo."),
}));

/** Todo. */
export type SubstancePolymerRepeatRepeatUnitStructuralRepresentation = R4.SubstancePolymerRepeatRepeatUnitStructuralRepresentation;
export const SubstancePolymerRepeatRepeatUnitStructuralRepresentation: FhirSchema<SubstancePolymerRepeatRepeatUnitStructuralRepresentation> = backbone("SubstancePolymerRepeatRepeatUnitStructuralRepresentation", "Todo.", () => ({
  type: one(CodeableConcept, "Todo."),
  representation: one(string, "Todo."),
  attachment: one(Attachment, "Todo."),
}));

/** Todo. */
export type SubstancePolymerRepeatRepeatUnit = R4.SubstancePolymerRepeatRepeatUnit;
export const SubstancePolymerRepeatRepeatUnit: FhirSchema<SubstancePolymerRepeatRepeatUnit> = backbone("SubstancePolymerRepeatRepeatUnit", "Todo.", () => ({
  orientationOfPolymerisation: one(CodeableConcept, "Todo."),
  repeatUnit: one(string, "Todo."),
  amount: one(SubstanceAmount, "Todo."),
  degreeOfPolymerisation: many(SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation, "Todo."),
  structuralRepresentation: many(SubstancePolymerRepeatRepeatUnitStructuralRepresentation, "Todo."),
}));

/** Todo. */
export type SubstancePolymerRepeat = R4.SubstancePolymerRepeat;
export const SubstancePolymerRepeat: FhirSchema<SubstancePolymerRepeat> = backbone("SubstancePolymerRepeat", "Todo.", () => ({
  numberOfUnits: one(integer, "Todo."),
  averageMolecularFormula: one(string, "Todo."),
  repeatUnitAmountType: one(CodeableConcept, "Todo."),
  repeatUnit: many(SubstancePolymerRepeatRepeatUnit, "Todo."),
}));

/** Todo. */
export type SubstancePolymer = R4.SubstancePolymer;
export const SubstancePolymer: FhirSchema<SubstancePolymer> = domainResource("SubstancePolymer", "Todo.", () => ({
  class: one(CodeableConcept, "Todo."),
  geometry: one(CodeableConcept, "Todo."),
  copolymerConnectivity: many(CodeableConcept, "Todo."),
  modification: many(string, "Todo."),
  monomerSet: many(SubstancePolymerMonomerSet, "Todo."),
  repeat: many(SubstancePolymerRepeat, "Todo."),
}));

