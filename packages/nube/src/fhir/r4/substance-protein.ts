// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { integer, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier } from './datatypes';

/** This subclause refers to the description of each subunit constituting the SubstanceProtein. */
export type SubstanceProteinSubunit = R4.SubstanceProteinSubunit;
export const SubstanceProteinSubunit: FhirSchema<SubstanceProteinSubunit> = backbone("SubstanceProteinSubunit", "This subclause refers to the description of each subunit constituting the SubstanceProtein.", () => ({
  subunit: one(integer, "Index of primary sequences of amino acids linked through peptide bonds in order of decreasing length."),
  sequence: one(string, "The sequence information shall be provided enumerating the amino acids from N- to C-terminal end using standard single-letter amino acid codes."),
  length: one(integer, "Length of linear sequences of amino acids contained in the subunit."),
  sequenceAttachment: one(Attachment, "The sequence information shall be provided enumerating the amino acids from N- to C-terminal end using standard single-letter amino acid codes."),
  nTerminalModificationId: one(Identifier, "Unique identifier for molecular fragment modification based on the ISO 11238 Substance ID."),
  nTerminalModification: one(string, "The name of the fragment modified at the N-terminal of the SubstanceProtein shall be specified."),
  cTerminalModificationId: one(Identifier, "Unique identifier for molecular fragment modification based on the ISO 11238 Substance ID."),
  cTerminalModification: one(string, "The modification at the C-terminal shall be specified."),
}));

/** A SubstanceProtein is defined as a single unit of a linear amino acid sequence, or a combination of subunits that are either covalently linked or have a defined invariant stoichiometric relationship. */
export type SubstanceProtein = R4.SubstanceProtein;
export const SubstanceProtein: FhirSchema<SubstanceProtein> = domainResource("SubstanceProtein", "A SubstanceProtein is defined as a single unit of a linear amino acid sequence, or a combination of subunits that are either covalently linked or have a defined invariant stoichiometric relationship.", () => ({
  sequenceType: one(CodeableConcept, "The SubstanceProtein descriptive elements will only be used when a complete or partial amino acid sequence is available or derivable from a nucleic acid sequence."),
  numberOfSubunits: one(integer, "Number of linear sequences of amino acids linked through peptide bonds."),
  disulfideLinkage: many(string, "The disulphide bond between two cysteine residues either on the same subunit or on two different subunits shall be described."),
  subunit: many(SubstanceProteinSubunit, "This subclause refers to the description of each subunit constituting the SubstanceProtein."),
}));

