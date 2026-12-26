// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { integer, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier } from './datatypes';

/** The linkages between sugar residues will also be captured. */
export type SubstanceNucleicAcidSubunitLinkage = R4.SubstanceNucleicAcidSubunitLinkage;
export const SubstanceNucleicAcidSubunitLinkage: FhirSchema<SubstanceNucleicAcidSubunitLinkage> = backbone("SubstanceNucleicAcidSubunitLinkage", "The linkages between sugar residues will also be captured.", () => ({
  connectivity: one(string, "The entity that links the sugar residues together should also be captured for nearly all naturally occurring nucleic acid the linkage is a phosphate group."),
  identifier: one(Identifier, "Each linkage will be registered as a fragment and have an ID."),
  name: one(string, "Each linkage will be registered as a fragment and have at least one name."),
  residueSite: one(string, "Residues shall be captured as described in 5.3.6.8.3."),
}));

/** 5.3.6.8.1 Sugar ID (Mandatory). */
export type SubstanceNucleicAcidSubunitSugar = R4.SubstanceNucleicAcidSubunitSugar;
export const SubstanceNucleicAcidSubunitSugar: FhirSchema<SubstanceNucleicAcidSubunitSugar> = backbone("SubstanceNucleicAcidSubunitSugar", "5.3.6.8.1 Sugar ID (Mandatory).", () => ({
  identifier: one(Identifier, "The Substance ID of the sugar or sugar-like component that make up the nucleotide."),
  name: one(string, "The name of the sugar or sugar-like component that make up the nucleotide."),
  residueSite: one(string, "The residues that contain a given sugar will be captured."),
}));

/** Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times. */
export type SubstanceNucleicAcidSubunit = R4.SubstanceNucleicAcidSubunit;
export const SubstanceNucleicAcidSubunit: FhirSchema<SubstanceNucleicAcidSubunit> = backbone("SubstanceNucleicAcidSubunit", "Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times.", () => ({
  subunit: one(integer, "Index of linear sequences of nucleic acids in order of decreasing length."),
  sequence: one(string, "Actual nucleotide sequence notation from 5' to 3' end using standard single letter codes."),
  length: one(integer, "The length of the sequence shall be captured."),
  sequenceAttachment: one(Attachment, "(TBC)."),
  fivePrime: one(CodeableConcept, "The nucleotide present at the 5’ terminal shall be specified based on a controlled vocabulary."),
  threePrime: one(CodeableConcept, "The nucleotide present at the 3’ terminal shall be specified based on a controlled vocabulary."),
  linkage: many(SubstanceNucleicAcidSubunitLinkage, "The linkages between sugar residues will also be captured."),
  sugar: many(SubstanceNucleicAcidSubunitSugar, "5.3.6.8.1 Sugar ID (Mandatory)."),
}));

/** Nucleic acids are defined by three distinct elements: the base, sugar and linkage. */
export type SubstanceNucleicAcid = R4.SubstanceNucleicAcid;
export const SubstanceNucleicAcid: FhirSchema<SubstanceNucleicAcid> = domainResource("SubstanceNucleicAcid", "Nucleic acids are defined by three distinct elements: the base, sugar and linkage.", () => ({
  sequenceType: one(CodeableConcept, "The type of the sequence shall be specified based on a controlled vocabulary."),
  numberOfSubunits: one(integer, "The number of linear sequences of nucleotides linked through phosphodiester bonds shall be described."),
  areaOfHybridisation: one(string, "The area of hybridisation shall be described if applicable for double stranded RNA or DNA."),
  oligoNucleotideType: one(CodeableConcept, "(TBC)."),
  subunit: many(SubstanceNucleicAcidSubunit, "Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times."),
}));

