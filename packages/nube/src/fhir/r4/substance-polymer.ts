// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, integer, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, SubstanceAmount } from './datatypes';
import type { BackboneElement } from './extension';

/** Todo. */
export interface SubstancePolymerMonomerSetStartingMaterial extends BackboneElement {
  /** Todo. */
  material?: CodeableConcept;
  /** Todo. */
  type?: CodeableConcept;
  /** Todo. */
  isDefining?: boolean;
  /** The id and the extensions of isDefining. */
  _isDefining?: Element;
  /** Todo. */
  amount?: SubstanceAmount;
}
/** Todo. */
export const SubstancePolymerMonomerSetStartingMaterial: FhirSchema<SubstancePolymerMonomerSetStartingMaterial> =
  backbone('SubstancePolymerMonomerSetStartingMaterial', 'Todo.', () => ({
    material: one(CodeableConcept, 'Todo.'),
    type: one(CodeableConcept, 'Todo.'),
    isDefining: one(boolean, 'Todo.'),
    amount: one(SubstanceAmount, 'Todo.'),
  }));

/** Todo. */
export interface SubstancePolymerMonomerSet extends BackboneElement {
  /** Todo. */
  ratioType?: CodeableConcept;
  /** Todo. */
  startingMaterial?: SubstancePolymerMonomerSetStartingMaterial[];
}
/** Todo. */
export const SubstancePolymerMonomerSet: FhirSchema<SubstancePolymerMonomerSet> = backbone(
  'SubstancePolymerMonomerSet',
  'Todo.',
  () => ({
    ratioType: one(CodeableConcept, 'Todo.'),
    startingMaterial: many(SubstancePolymerMonomerSetStartingMaterial, 'Todo.'),
  })
);

/** Todo. */
export interface SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation extends BackboneElement {
  /** Todo. */
  degree?: CodeableConcept;
  /** Todo. */
  amount?: SubstanceAmount;
}
/** Todo. */
export const SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation: FhirSchema<SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation> =
  backbone('SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation', 'Todo.', () => ({
    degree: one(CodeableConcept, 'Todo.'),
    amount: one(SubstanceAmount, 'Todo.'),
  }));

/** Todo. */
export interface SubstancePolymerRepeatRepeatUnitStructuralRepresentation extends BackboneElement {
  /** Todo. */
  type?: CodeableConcept;
  /** Todo. */
  representation?: string;
  /** The id and the extensions of representation. */
  _representation?: Element;
  /** Todo. */
  attachment?: Attachment;
}
/** Todo. */
export const SubstancePolymerRepeatRepeatUnitStructuralRepresentation: FhirSchema<SubstancePolymerRepeatRepeatUnitStructuralRepresentation> =
  backbone('SubstancePolymerRepeatRepeatUnitStructuralRepresentation', 'Todo.', () => ({
    type: one(CodeableConcept, 'Todo.'),
    representation: one(string, 'Todo.'),
    attachment: one(Attachment, 'Todo.'),
  }));

/** Todo. */
export interface SubstancePolymerRepeatRepeatUnit extends BackboneElement {
  /** Todo. */
  orientationOfPolymerisation?: CodeableConcept;
  /** Todo. */
  repeatUnit?: string;
  /** The id and the extensions of repeatUnit. */
  _repeatUnit?: Element;
  /** Todo. */
  amount?: SubstanceAmount;
  /** Todo. */
  degreeOfPolymerisation?: SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation[];
  /** Todo. */
  structuralRepresentation?: SubstancePolymerRepeatRepeatUnitStructuralRepresentation[];
}
/** Todo. */
export const SubstancePolymerRepeatRepeatUnit: FhirSchema<SubstancePolymerRepeatRepeatUnit> = backbone(
  'SubstancePolymerRepeatRepeatUnit',
  'Todo.',
  () => ({
    orientationOfPolymerisation: one(CodeableConcept, 'Todo.'),
    repeatUnit: one(string, 'Todo.'),
    amount: one(SubstanceAmount, 'Todo.'),
    degreeOfPolymerisation: many(SubstancePolymerRepeatRepeatUnitDegreeOfPolymerisation, 'Todo.'),
    structuralRepresentation: many(SubstancePolymerRepeatRepeatUnitStructuralRepresentation, 'Todo.'),
  })
);

/** Todo. */
export interface SubstancePolymerRepeat extends BackboneElement {
  /** Todo. */
  numberOfUnits?: number;
  /** The id and the extensions of numberOfUnits. */
  _numberOfUnits?: Element;
  /** Todo. */
  averageMolecularFormula?: string;
  /** The id and the extensions of averageMolecularFormula. */
  _averageMolecularFormula?: Element;
  /** Todo. */
  repeatUnitAmountType?: CodeableConcept;
  /** Todo. */
  repeatUnit?: SubstancePolymerRepeatRepeatUnit[];
}
/** Todo. */
export const SubstancePolymerRepeat: FhirSchema<SubstancePolymerRepeat> = backbone(
  'SubstancePolymerRepeat',
  'Todo.',
  () => ({
    numberOfUnits: one(integer, 'Todo.'),
    averageMolecularFormula: one(string, 'Todo.'),
    repeatUnitAmountType: one(CodeableConcept, 'Todo.'),
    repeatUnit: many(SubstancePolymerRepeatRepeatUnit, 'Todo.'),
  })
);

/** Todo. */
export interface SubstancePolymer extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SubstancePolymer';
  /** Todo. */
  class?: CodeableConcept;
  /** Todo. */
  geometry?: CodeableConcept;
  /** Todo. */
  copolymerConnectivity?: CodeableConcept[];
  /** Todo. */
  modification?: string[];
  /** The id and the extensions of modification. */
  _modification?: (Element | null)[];
  /** Todo. */
  monomerSet?: SubstancePolymerMonomerSet[];
  /** Todo. */
  repeat?: SubstancePolymerRepeat[];
}
/** Todo. */
export const SubstancePolymer: FhirSchema<SubstancePolymer> = domainResource(
  'SubstancePolymer',
  'Todo.',
  () => ({
    class: one(CodeableConcept, 'Todo.'),
    geometry: one(CodeableConcept, 'Todo.'),
    copolymerConnectivity: many(CodeableConcept, 'Todo.'),
    modification: many(string, 'Todo.'),
    monomerSet: many(SubstancePolymerMonomerSet, 'Todo.'),
    repeat: many(SubstancePolymerRepeat, 'Todo.'),
  })
);
