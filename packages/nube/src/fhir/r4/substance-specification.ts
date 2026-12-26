// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, itself, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier, Quantity, Range, Ratio, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Moiety, for structural modifications. */
export interface SubstanceSpecificationMoiety extends BackboneElement {
  /** Role that the moiety is playing. */
  role?: CodeableConcept;
  /** Identifier by which this moiety substance is known. */
  identifier?: Identifier;
  /** Textual name for this moiety substance. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Stereochemistry type. */
  stereochemistry?: CodeableConcept;
  /** Optical activity type. */
  opticalActivity?: CodeableConcept;
  /** Molecular formula. */
  molecularFormula?: string;
  /** The id and the extensions of molecularFormula. */
  _molecularFormula?: Element;
  /** Quantitative value for this moiety. */
  amountQuantity?: Quantity;
  /** Quantitative value for this moiety. */
  amountString?: string;
  /** The id and the extensions of amountString. */
  _amountString?: Element;
}
/** Moiety, for structural modifications. */
export const SubstanceSpecificationMoiety: FhirSchema<SubstanceSpecificationMoiety> = backbone(
  'SubstanceSpecificationMoiety',
  'Moiety, for structural modifications.',
  () => ({
    role: one(CodeableConcept, 'Role that the moiety is playing.'),
    identifier: one(Identifier, 'Identifier by which this moiety substance is known.'),
    name: one(string, 'Textual name for this moiety substance.'),
    stereochemistry: one(CodeableConcept, 'Stereochemistry type.'),
    opticalActivity: one(CodeableConcept, 'Optical activity type.'),
    molecularFormula: one(string, 'Molecular formula.'),
    amountQuantity: one(Quantity, 'Quantitative value for this moiety.'),
    amountString: one(string, 'Quantitative value for this moiety.'),
  }),
  { choices: { 'amount[x]': ['amountQuantity', 'amountString'] } }
);

/** General specifications for this substance, including how it is related to other substances. */
export interface SubstanceSpecificationProperty extends BackboneElement {
  /** A category for this property, e.g. Physical, Chemical, Enzymatic. */
  category?: CodeableConcept;
  /** Property type e.g. viscosity, pH, isoelectric point. */
  code?: CodeableConcept;
  /** Parameters that were used in the measurement of a property (e.g. for viscosity: measured at 20C with a pH of 7.1). */
  parameters?: string;
  /** The id and the extensions of parameters. */
  _parameters?: Element;
  /** A substance upon which a defining property depends (e.g. for solubility: in water, in alcohol). Refers to: SubstanceSpecification, Substance. */
  definingSubstanceReference?: Reference;
  /** A substance upon which a defining property depends (e.g. for solubility: in water, in alcohol). Refers to: SubstanceSpecification, Substance. */
  definingSubstanceCodeableConcept?: CodeableConcept;
  /** Quantitative value for this property. */
  amountQuantity?: Quantity;
  /** Quantitative value for this property. */
  amountString?: string;
  /** The id and the extensions of amountString. */
  _amountString?: Element;
}
/** General specifications for this substance, including how it is related to other substances. */
export const SubstanceSpecificationProperty: FhirSchema<SubstanceSpecificationProperty> = backbone(
  'SubstanceSpecificationProperty',
  'General specifications for this substance, including how it is related to other substances.',
  () => ({
    category: one(CodeableConcept, 'A category for this property, e.g. Physical, Chemical, Enzymatic.'),
    code: one(CodeableConcept, 'Property type e.g. viscosity, pH, isoelectric point.'),
    parameters: one(
      string,
      'Parameters that were used in the measurement of a property (e.g. for viscosity: measured at 20C with a pH of 7.1).'
    ),
    definingSubstanceReference: one(
      Reference,
      'A substance upon which a defining property depends (e.g. for solubility: in water, in alcohol). Refers to: SubstanceSpecification, Substance.'
    ),
    definingSubstanceCodeableConcept: one(
      CodeableConcept,
      'A substance upon which a defining property depends (e.g. for solubility: in water, in alcohol). Refers to: SubstanceSpecification, Substance.'
    ),
    amountQuantity: one(Quantity, 'Quantitative value for this property.'),
    amountString: one(string, 'Quantitative value for this property.'),
  }),
  {
    choices: {
      'definingSubstance[x]': ['definingSubstanceReference', 'definingSubstanceCodeableConcept'],
      'amount[x]': ['amountQuantity', 'amountString'],
    },
  }
);

/** The molecular weight or weight range (for proteins, polymers or nucleic acids). */
export interface SubstanceSpecificationStructureIsotopeMolecularWeight extends BackboneElement {
  /** The method by which the molecular weight was determined. */
  method?: CodeableConcept;
  /** Type of molecular weight such as exact, average (also known as. number average), weight average. */
  type?: CodeableConcept;
  /** Used to capture quantitative values for a variety of elements. */
  amount?: Quantity;
}
/** The molecular weight or weight range (for proteins, polymers or nucleic acids). */
export const SubstanceSpecificationStructureIsotopeMolecularWeight: FhirSchema<SubstanceSpecificationStructureIsotopeMolecularWeight> =
  backbone(
    'SubstanceSpecificationStructureIsotopeMolecularWeight',
    'The molecular weight or weight range (for proteins, polymers or nucleic acids).',
    () => ({
      method: one(CodeableConcept, 'The method by which the molecular weight was determined.'),
      type: one(
        CodeableConcept,
        'Type of molecular weight such as exact, average (also known as. number average), weight average.'
      ),
      amount: one(Quantity, 'Used to capture quantitative values for a variety of elements.'),
    })
  );

/** Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio. */
export interface SubstanceSpecificationStructureIsotope extends BackboneElement {
  /** Substance identifier for each non-natural or radioisotope. */
  identifier?: Identifier;
  /** Substance name for each non-natural or radioisotope. */
  name?: CodeableConcept;
  /** The type of isotopic substitution present in a single substance. */
  substitution?: CodeableConcept;
  /** Half life - for a non-natural nuclide. */
  halfLife?: Quantity;
  /** The molecular weight or weight range (for proteins, polymers or nucleic acids). */
  molecularWeight?: SubstanceSpecificationStructureIsotopeMolecularWeight;
}
/** Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio. */
export const SubstanceSpecificationStructureIsotope: FhirSchema<SubstanceSpecificationStructureIsotope> =
  backbone(
    'SubstanceSpecificationStructureIsotope',
    'Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio.',
    () => ({
      identifier: one(Identifier, 'Substance identifier for each non-natural or radioisotope.'),
      name: one(CodeableConcept, 'Substance name for each non-natural or radioisotope.'),
      substitution: one(CodeableConcept, 'The type of isotopic substitution present in a single substance.'),
      halfLife: one(Quantity, 'Half life - for a non-natural nuclide.'),
      molecularWeight: one(
        SubstanceSpecificationStructureIsotopeMolecularWeight,
        'The molecular weight or weight range (for proteins, polymers or nucleic acids).'
      ),
    })
  );

/** Molecular structural representation. */
export interface SubstanceSpecificationStructureRepresentation extends BackboneElement {
  /** The type of structure (e.g. Full, Partial, Representative). */
  type?: CodeableConcept;
  /** The structural representation as text string in a format e.g. InChI, SMILES, MOLFILE, CDX. */
  representation?: string;
  /** The id and the extensions of representation. */
  _representation?: Element;
  /** An attached file with the structural representation. */
  attachment?: Attachment;
}
/** Molecular structural representation. */
export const SubstanceSpecificationStructureRepresentation: FhirSchema<SubstanceSpecificationStructureRepresentation> =
  backbone('SubstanceSpecificationStructureRepresentation', 'Molecular structural representation.', () => ({
    type: one(CodeableConcept, 'The type of structure (e.g. Full, Partial, Representative).'),
    representation: one(
      string,
      'The structural representation as text string in a format e.g. InChI, SMILES, MOLFILE, CDX.'
    ),
    attachment: one(Attachment, 'An attached file with the structural representation.'),
  }));

/** Structural information. */
export interface SubstanceSpecificationStructure extends BackboneElement {
  /** Stereochemistry type. */
  stereochemistry?: CodeableConcept;
  /** Optical activity type. */
  opticalActivity?: CodeableConcept;
  /** Molecular formula. */
  molecularFormula?: string;
  /** The id and the extensions of molecularFormula. */
  _molecularFormula?: Element;
  /** Specified per moiety according to the Hill system, i.e. first C, then H, then alphabetical, each moiety separated by a dot. */
  molecularFormulaByMoiety?: string;
  /** The id and the extensions of molecularFormulaByMoiety. */
  _molecularFormulaByMoiety?: Element;
  /** Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio. */
  isotope?: SubstanceSpecificationStructureIsotope[];
  /** The molecular weight or weight range (for proteins, polymers or nucleic acids). */
  molecularWeight?: SubstanceSpecificationStructureIsotopeMolecularWeight;
  /** Supporting literature. Refers to: DocumentReference. */
  source?: Reference[];
  /** Molecular structural representation. */
  representation?: SubstanceSpecificationStructureRepresentation[];
}
/** Structural information. */
export const SubstanceSpecificationStructure: FhirSchema<SubstanceSpecificationStructure> = backbone(
  'SubstanceSpecificationStructure',
  'Structural information.',
  () => ({
    stereochemistry: one(CodeableConcept, 'Stereochemistry type.'),
    opticalActivity: one(CodeableConcept, 'Optical activity type.'),
    molecularFormula: one(string, 'Molecular formula.'),
    molecularFormulaByMoiety: one(
      string,
      'Specified per moiety according to the Hill system, i.e. first C, then H, then alphabetical, each moiety separated by a dot.'
    ),
    isotope: many(
      SubstanceSpecificationStructureIsotope,
      'Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio.'
    ),
    molecularWeight: one(
      SubstanceSpecificationStructureIsotopeMolecularWeight,
      'The molecular weight or weight range (for proteins, polymers or nucleic acids).'
    ),
    source: many(Reference, 'Supporting literature. Refers to: DocumentReference.'),
    representation: many(
      SubstanceSpecificationStructureRepresentation,
      'Molecular structural representation.'
    ),
  })
);

/** Codes associated with the substance. */
export interface SubstanceSpecificationCode extends BackboneElement {
  /** The specific code. */
  code?: CodeableConcept;
  /** Status of the code assignment. */
  status?: CodeableConcept;
  /** The date at which the code status is changed as part of the terminology maintenance. */
  statusDate?: string;
  /** The id and the extensions of statusDate. */
  _statusDate?: Element;
  /** Any comment can be provided in this field, if necessary. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Supporting literature. Refers to: DocumentReference. */
  source?: Reference[];
}
/** Codes associated with the substance. */
export const SubstanceSpecificationCode: FhirSchema<SubstanceSpecificationCode> = backbone(
  'SubstanceSpecificationCode',
  'Codes associated with the substance.',
  () => ({
    code: one(CodeableConcept, 'The specific code.'),
    status: one(CodeableConcept, 'Status of the code assignment.'),
    statusDate: one(
      dateTime,
      'The date at which the code status is changed as part of the terminology maintenance.'
    ),
    comment: one(string, 'Any comment can be provided in this field, if necessary.'),
    source: many(Reference, 'Supporting literature. Refers to: DocumentReference.'),
  })
);

/** Details of the official nature of this name. */
export interface SubstanceSpecificationNameOfficial extends BackboneElement {
  /** Which authority uses this official name. */
  authority?: CodeableConcept;
  /** The status of the official name. */
  status?: CodeableConcept;
  /** Date of official name change. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
}
/** Details of the official nature of this name. */
export const SubstanceSpecificationNameOfficial: FhirSchema<SubstanceSpecificationNameOfficial> = backbone(
  'SubstanceSpecificationNameOfficial',
  'Details of the official nature of this name.',
  () => ({
    authority: one(CodeableConcept, 'Which authority uses this official name.'),
    status: one(CodeableConcept, 'The status of the official name.'),
    date: one(dateTime, 'Date of official name change.'),
  })
);

/** Names applicable to this substance. */
export interface SubstanceSpecificationName extends BackboneElement {
  /** The actual name. */
  name: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Name type. */
  type?: CodeableConcept;
  /** The status of the name. */
  status?: CodeableConcept;
  /** If this is the preferred name for this substance. */
  preferred?: boolean;
  /** The id and the extensions of preferred. */
  _preferred?: Element;
  /** Language of the name. */
  language?: CodeableConcept[];
  /** The use context of this name for example if there is a different name a drug active ingredient as opposed to a food colour additive. */
  domain?: CodeableConcept[];
  /** The jurisdiction where this name applies. */
  jurisdiction?: CodeableConcept[];
  /** A synonym of this name. */
  synonym?: SubstanceSpecificationName[];
  /** A translation for this name. */
  translation?: SubstanceSpecificationName[];
  /** Details of the official nature of this name. */
  official?: SubstanceSpecificationNameOfficial[];
  /** Supporting literature. Refers to: DocumentReference. */
  source?: Reference[];
}
/** Names applicable to this substance. */
export const SubstanceSpecificationName: FhirSchema<SubstanceSpecificationName> = backbone(
  'SubstanceSpecificationName',
  'Names applicable to this substance.',
  () => ({
    name: one(string, 'The actual name.'),
    type: one(CodeableConcept, 'Name type.'),
    status: one(CodeableConcept, 'The status of the name.'),
    preferred: one(boolean, 'If this is the preferred name for this substance.'),
    language: many(CodeableConcept, 'Language of the name.'),
    domain: many(
      CodeableConcept,
      'The use context of this name for example if there is a different name a drug active ingredient as opposed to a food colour additive.'
    ),
    jurisdiction: many(CodeableConcept, 'The jurisdiction where this name applies.'),
    synonym: many(itself('SubstanceSpecificationName'), 'A synonym of this name.'),
    translation: many(itself('SubstanceSpecificationName'), 'A translation for this name.'),
    official: many(SubstanceSpecificationNameOfficial, 'Details of the official nature of this name.'),
    source: many(Reference, 'Supporting literature. Refers to: DocumentReference.'),
  }),
  { required: ['name'] }
);

/** A link between this substance and another, with details of the relationship. */
export interface SubstanceSpecificationRelationship extends BackboneElement {
  /** A pointer to another substance, as a resource or just a representational code. Refers to: SubstanceSpecification. */
  substanceReference?: Reference;
  /** A pointer to another substance, as a resource or just a representational code. Refers to: SubstanceSpecification. */
  substanceCodeableConcept?: CodeableConcept;
  /** For example "salt to parent", "active moiety", "starting material". */
  relationship?: CodeableConcept;
  /** For example where an enzyme strongly bonds with a particular substance, this is a defining relationship for that enzyme, out of several possible substance relationships. */
  isDefining?: boolean;
  /** The id and the extensions of isDefining. */
  _isDefining?: Element;
  /** A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other. */
  amountQuantity?: Quantity;
  /** A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other. */
  amountRange?: Range;
  /** A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other. */
  amountRatio?: Ratio;
  /** A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other. */
  amountString?: string;
  /** The id and the extensions of amountString. */
  _amountString?: Element;
  /** For use when the numeric. */
  amountRatioLowLimit?: Ratio;
  /** An operator for the amount, for example "average", "approximately", "less than". */
  amountType?: CodeableConcept;
  /** Supporting literature. Refers to: DocumentReference. */
  source?: Reference[];
}
/** A link between this substance and another, with details of the relationship. */
export const SubstanceSpecificationRelationship: FhirSchema<SubstanceSpecificationRelationship> = backbone(
  'SubstanceSpecificationRelationship',
  'A link between this substance and another, with details of the relationship.',
  () => ({
    substanceReference: one(
      Reference,
      'A pointer to another substance, as a resource or just a representational code. Refers to: SubstanceSpecification.'
    ),
    substanceCodeableConcept: one(
      CodeableConcept,
      'A pointer to another substance, as a resource or just a representational code. Refers to: SubstanceSpecification.'
    ),
    relationship: one(CodeableConcept, 'For example "salt to parent", "active moiety", "starting material".'),
    isDefining: one(
      boolean,
      'For example where an enzyme strongly bonds with a particular substance, this is a defining relationship for that enzyme, out of several possible substance relationships.'
    ),
    amountQuantity: one(
      Quantity,
      'A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other.'
    ),
    amountRange: one(
      Range,
      'A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other.'
    ),
    amountRatio: one(
      Ratio,
      'A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other.'
    ),
    amountString: one(
      string,
      'A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other.'
    ),
    amountRatioLowLimit: one(Ratio, 'For use when the numeric.'),
    amountType: one(
      CodeableConcept,
      'An operator for the amount, for example "average", "approximately", "less than".'
    ),
    source: many(Reference, 'Supporting literature. Refers to: DocumentReference.'),
  }),
  {
    choices: {
      'substance[x]': ['substanceReference', 'substanceCodeableConcept'],
      'amount[x]': ['amountQuantity', 'amountRange', 'amountRatio', 'amountString'],
    },
  }
);

/** The detailed description of a substance, typically at a level beyond what is used for prescribing. */
export interface SubstanceSpecification extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SubstanceSpecification';
  /** Identifier by which this substance is known. */
  identifier?: Identifier;
  /** High level categorization, e.g. polymer or nucleic acid. */
  type?: CodeableConcept;
  /** Status of substance within the catalogue e.g. approved. */
  status?: CodeableConcept;
  /** If the substance applies to only human or veterinary use. */
  domain?: CodeableConcept;
  /** Textual description of the substance. */
  description?: string;
  /** The id and the extensions of description. */
  _description?: Element;
  /** Supporting literature. Refers to: DocumentReference. */
  source?: Reference[];
  /** Textual comment about this record of a substance. */
  comment?: string;
  /** The id and the extensions of comment. */
  _comment?: Element;
  /** Moiety, for structural modifications. */
  moiety?: SubstanceSpecificationMoiety[];
  /** General specifications for this substance, including how it is related to other substances. */
  property?: SubstanceSpecificationProperty[];
  /** General information detailing this substance. Refers to: SubstanceReferenceInformation. */
  referenceInformation?: Reference;
  /** Structural information. */
  structure?: SubstanceSpecificationStructure;
  /** Codes associated with the substance. */
  code?: SubstanceSpecificationCode[];
  /** Names applicable to this substance. */
  name?: SubstanceSpecificationName[];
  /** The molecular weight or weight range (for proteins, polymers or nucleic acids). */
  molecularWeight?: SubstanceSpecificationStructureIsotopeMolecularWeight[];
  /** A link between this substance and another, with details of the relationship. */
  relationship?: SubstanceSpecificationRelationship[];
  /** Data items specific to nucleic acids. Refers to: SubstanceNucleicAcid. */
  nucleicAcid?: Reference;
  /** Data items specific to polymers. Refers to: SubstancePolymer. */
  polymer?: Reference;
  /** Data items specific to proteins. Refers to: SubstanceProtein. */
  protein?: Reference;
  /** Material or taxonomic/anatomical source for the substance. Refers to: SubstanceSourceMaterial. */
  sourceMaterial?: Reference;
}
/** The detailed description of a substance, typically at a level beyond what is used for prescribing. */
export const SubstanceSpecification: FhirSchema<SubstanceSpecification> = domainResource(
  'SubstanceSpecification',
  'The detailed description of a substance, typically at a level beyond what is used for prescribing.',
  () => ({
    identifier: one(Identifier, 'Identifier by which this substance is known.'),
    type: one(CodeableConcept, 'High level categorization, e.g. polymer or nucleic acid.'),
    status: one(CodeableConcept, 'Status of substance within the catalogue e.g. approved.'),
    domain: one(CodeableConcept, 'If the substance applies to only human or veterinary use.'),
    description: one(string, 'Textual description of the substance.'),
    source: many(Reference, 'Supporting literature. Refers to: DocumentReference.'),
    comment: one(string, 'Textual comment about this record of a substance.'),
    moiety: many(SubstanceSpecificationMoiety, 'Moiety, for structural modifications.'),
    property: many(
      SubstanceSpecificationProperty,
      'General specifications for this substance, including how it is related to other substances.'
    ),
    referenceInformation: one(
      Reference,
      'General information detailing this substance. Refers to: SubstanceReferenceInformation.'
    ),
    structure: one(SubstanceSpecificationStructure, 'Structural information.'),
    code: many(SubstanceSpecificationCode, 'Codes associated with the substance.'),
    name: many(SubstanceSpecificationName, 'Names applicable to this substance.'),
    molecularWeight: many(
      SubstanceSpecificationStructureIsotopeMolecularWeight,
      'The molecular weight or weight range (for proteins, polymers or nucleic acids).'
    ),
    relationship: many(
      SubstanceSpecificationRelationship,
      'A link between this substance and another, with details of the relationship.'
    ),
    nucleicAcid: one(Reference, 'Data items specific to nucleic acids. Refers to: SubstanceNucleicAcid.'),
    polymer: one(Reference, 'Data items specific to polymers. Refers to: SubstancePolymer.'),
    protein: one(Reference, 'Data items specific to proteins. Refers to: SubstanceProtein.'),
    sourceMaterial: one(
      Reference,
      'Material or taxonomic/anatomical source for the substance. Refers to: SubstanceSourceMaterial.'
    ),
  })
);
