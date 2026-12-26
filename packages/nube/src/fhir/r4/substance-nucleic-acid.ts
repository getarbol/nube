// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { integer, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier } from './datatypes';
import type { BackboneElement } from './extension';

/** The linkages between sugar residues will also be captured. */
export interface SubstanceNucleicAcidSubunitLinkage extends BackboneElement {
  /** The entity that links the sugar residues together should also be captured for nearly all naturally occurring nucleic acid the linkage is a phosphate group. */
  connectivity?: string;
  /** The id and the extensions of connectivity. */
  _connectivity?: Element;
  /** Each linkage will be registered as a fragment and have an ID. */
  identifier?: Identifier;
  /** Each linkage will be registered as a fragment and have at least one name. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Residues shall be captured as described in 5.3.6.8.3. */
  residueSite?: string;
  /** The id and the extensions of residueSite. */
  _residueSite?: Element;
}
/** The linkages between sugar residues will also be captured. */
export const SubstanceNucleicAcidSubunitLinkage: FhirSchema<SubstanceNucleicAcidSubunitLinkage> = backbone(
  'SubstanceNucleicAcidSubunitLinkage',
  'The linkages between sugar residues will also be captured.',
  () => ({
    connectivity: one(
      string,
      'The entity that links the sugar residues together should also be captured for nearly all naturally occurring nucleic acid the linkage is a phosphate group.'
    ),
    identifier: one(Identifier, 'Each linkage will be registered as a fragment and have an ID.'),
    name: one(string, 'Each linkage will be registered as a fragment and have at least one name.'),
    residueSite: one(string, 'Residues shall be captured as described in 5.3.6.8.3.'),
  })
);

/** 5.3.6.8.1 Sugar ID (Mandatory). */
export interface SubstanceNucleicAcidSubunitSugar extends BackboneElement {
  /** The Substance ID of the sugar or sugar-like component that make up the nucleotide. */
  identifier?: Identifier;
  /** The name of the sugar or sugar-like component that make up the nucleotide. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** The residues that contain a given sugar will be captured. */
  residueSite?: string;
  /** The id and the extensions of residueSite. */
  _residueSite?: Element;
}
/** 5.3.6.8.1 Sugar ID (Mandatory). */
export const SubstanceNucleicAcidSubunitSugar: FhirSchema<SubstanceNucleicAcidSubunitSugar> = backbone(
  'SubstanceNucleicAcidSubunitSugar',
  '5.3.6.8.1 Sugar ID (Mandatory).',
  () => ({
    identifier: one(
      Identifier,
      'The Substance ID of the sugar or sugar-like component that make up the nucleotide.'
    ),
    name: one(string, 'The name of the sugar or sugar-like component that make up the nucleotide.'),
    residueSite: one(string, 'The residues that contain a given sugar will be captured.'),
  })
);

/** Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times. */
export interface SubstanceNucleicAcidSubunit extends BackboneElement {
  /** Index of linear sequences of nucleic acids in order of decreasing length. */
  subunit?: number;
  /** The id and the extensions of subunit. */
  _subunit?: Element;
  /** Actual nucleotide sequence notation from 5' to 3' end using standard single letter codes. */
  sequence?: string;
  /** The id and the extensions of sequence. */
  _sequence?: Element;
  /** The length of the sequence shall be captured. */
  length?: number;
  /** The id and the extensions of length. */
  _length?: Element;
  /** (TBC). */
  sequenceAttachment?: Attachment;
  /** The nucleotide present at the 5’ terminal shall be specified based on a controlled vocabulary. */
  fivePrime?: CodeableConcept;
  /** The nucleotide present at the 3’ terminal shall be specified based on a controlled vocabulary. */
  threePrime?: CodeableConcept;
  /** The linkages between sugar residues will also be captured. */
  linkage?: SubstanceNucleicAcidSubunitLinkage[];
  /** 5.3.6.8.1 Sugar ID (Mandatory). */
  sugar?: SubstanceNucleicAcidSubunitSugar[];
}
/** Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times. */
export const SubstanceNucleicAcidSubunit: FhirSchema<SubstanceNucleicAcidSubunit> = backbone(
  'SubstanceNucleicAcidSubunit',
  'Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times.',
  () => ({
    subunit: one(integer, 'Index of linear sequences of nucleic acids in order of decreasing length.'),
    sequence: one(
      string,
      "Actual nucleotide sequence notation from 5' to 3' end using standard single letter codes."
    ),
    length: one(integer, 'The length of the sequence shall be captured.'),
    sequenceAttachment: one(Attachment, '(TBC).'),
    fivePrime: one(
      CodeableConcept,
      'The nucleotide present at the 5’ terminal shall be specified based on a controlled vocabulary.'
    ),
    threePrime: one(
      CodeableConcept,
      'The nucleotide present at the 3’ terminal shall be specified based on a controlled vocabulary.'
    ),
    linkage: many(
      SubstanceNucleicAcidSubunitLinkage,
      'The linkages between sugar residues will also be captured.'
    ),
    sugar: many(SubstanceNucleicAcidSubunitSugar, '5.3.6.8.1 Sugar ID (Mandatory).'),
  })
);

/** Nucleic acids are defined by three distinct elements: the base, sugar and linkage. */
export interface SubstanceNucleicAcid extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SubstanceNucleicAcid';
  /** The type of the sequence shall be specified based on a controlled vocabulary. */
  sequenceType?: CodeableConcept;
  /** The number of linear sequences of nucleotides linked through phosphodiester bonds shall be described. */
  numberOfSubunits?: number;
  /** The id and the extensions of numberOfSubunits. */
  _numberOfSubunits?: Element;
  /** The area of hybridisation shall be described if applicable for double stranded RNA or DNA. */
  areaOfHybridisation?: string;
  /** The id and the extensions of areaOfHybridisation. */
  _areaOfHybridisation?: Element;
  /** (TBC). */
  oligoNucleotideType?: CodeableConcept;
  /** Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times. */
  subunit?: SubstanceNucleicAcidSubunit[];
}
/** Nucleic acids are defined by three distinct elements: the base, sugar and linkage. */
export const SubstanceNucleicAcid: FhirSchema<SubstanceNucleicAcid> = domainResource(
  'SubstanceNucleicAcid',
  'Nucleic acids are defined by three distinct elements: the base, sugar and linkage.',
  () => ({
    sequenceType: one(
      CodeableConcept,
      'The type of the sequence shall be specified based on a controlled vocabulary.'
    ),
    numberOfSubunits: one(
      integer,
      'The number of linear sequences of nucleotides linked through phosphodiester bonds shall be described.'
    ),
    areaOfHybridisation: one(
      string,
      'The area of hybridisation shall be described if applicable for double stranded RNA or DNA.'
    ),
    oligoNucleotideType: one(CodeableConcept, '(TBC).'),
    subunit: many(
      SubstanceNucleicAcidSubunit,
      'Subunits are listed in order of decreasing length; sequences of the same length will be ordered by molecular weight; subunits that have identical sequences will be repeated multiple times.'
    ),
  })
);
