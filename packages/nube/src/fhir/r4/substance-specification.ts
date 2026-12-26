// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, dateTime, itself, many, one, string } from '../fields';
import { domainResource } from '../resource';
import { Attachment, CodeableConcept, Identifier, Quantity, Range, Ratio, Reference } from './datatypes';

/** Moiety, for structural modifications. */
export type SubstanceSpecificationMoiety = R4.SubstanceSpecificationMoiety;
export const SubstanceSpecificationMoiety: FhirSchema<SubstanceSpecificationMoiety> = backbone("SubstanceSpecificationMoiety", "Moiety, for structural modifications.", () => ({
  role: one(CodeableConcept, "Role that the moiety is playing."),
  identifier: one(Identifier, "Identifier by which this moiety substance is known."),
  name: one(string, "Textual name for this moiety substance."),
  stereochemistry: one(CodeableConcept, "Stereochemistry type."),
  opticalActivity: one(CodeableConcept, "Optical activity type."),
  molecularFormula: one(string, "Molecular formula."),
  amountQuantity: one(Quantity, "Quantitative value for this moiety."),
  amountString: one(string, "Quantitative value for this moiety."),
}), { choices: { "amount[x]": ["amountQuantity", "amountString"] } });

/** General specifications for this substance, including how it is related to other substances. */
export type SubstanceSpecificationProperty = R4.SubstanceSpecificationProperty;
export const SubstanceSpecificationProperty: FhirSchema<SubstanceSpecificationProperty> = backbone("SubstanceSpecificationProperty", "General specifications for this substance, including how it is related to other substances.", () => ({
  category: one(CodeableConcept, "A category for this property, e.g. Physical, Chemical, Enzymatic."),
  code: one(CodeableConcept, "Property type e.g. viscosity, pH, isoelectric point."),
  parameters: one(string, "Parameters that were used in the measurement of a property (e.g. for viscosity: measured at 20C with a pH of 7.1)."),
  definingSubstanceReference: one(Reference, "A substance upon which a defining property depends (e.g. for solubility: in water, in alcohol). Refers to: SubstanceSpecification, Substance."),
  definingSubstanceCodeableConcept: one(CodeableConcept, "A substance upon which a defining property depends (e.g. for solubility: in water, in alcohol). Refers to: SubstanceSpecification, Substance."),
  amountQuantity: one(Quantity, "Quantitative value for this property."),
  amountString: one(string, "Quantitative value for this property."),
}), { choices: { "definingSubstance[x]": ["definingSubstanceReference", "definingSubstanceCodeableConcept"], "amount[x]": ["amountQuantity", "amountString"] } });

/** The molecular weight or weight range (for proteins, polymers or nucleic acids). */
export type SubstanceSpecificationStructureIsotopeMolecularWeight = R4.SubstanceSpecificationStructureIsotopeMolecularWeight;
export const SubstanceSpecificationStructureIsotopeMolecularWeight: FhirSchema<SubstanceSpecificationStructureIsotopeMolecularWeight> = backbone("SubstanceSpecificationStructureIsotopeMolecularWeight", "The molecular weight or weight range (for proteins, polymers or nucleic acids).", () => ({
  method: one(CodeableConcept, "The method by which the molecular weight was determined."),
  type: one(CodeableConcept, "Type of molecular weight such as exact, average (also known as. number average), weight average."),
  amount: one(Quantity, "Used to capture quantitative values for a variety of elements."),
}));

/** Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio. */
export type SubstanceSpecificationStructureIsotope = R4.SubstanceSpecificationStructureIsotope;
export const SubstanceSpecificationStructureIsotope: FhirSchema<SubstanceSpecificationStructureIsotope> = backbone("SubstanceSpecificationStructureIsotope", "Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio.", () => ({
  identifier: one(Identifier, "Substance identifier for each non-natural or radioisotope."),
  name: one(CodeableConcept, "Substance name for each non-natural or radioisotope."),
  substitution: one(CodeableConcept, "The type of isotopic substitution present in a single substance."),
  halfLife: one(Quantity, "Half life - for a non-natural nuclide."),
  molecularWeight: one(SubstanceSpecificationStructureIsotopeMolecularWeight, "The molecular weight or weight range (for proteins, polymers or nucleic acids)."),
}));

/** Molecular structural representation. */
export type SubstanceSpecificationStructureRepresentation = R4.SubstanceSpecificationStructureRepresentation;
export const SubstanceSpecificationStructureRepresentation: FhirSchema<SubstanceSpecificationStructureRepresentation> = backbone("SubstanceSpecificationStructureRepresentation", "Molecular structural representation.", () => ({
  type: one(CodeableConcept, "The type of structure (e.g. Full, Partial, Representative)."),
  representation: one(string, "The structural representation as text string in a format e.g. InChI, SMILES, MOLFILE, CDX."),
  attachment: one(Attachment, "An attached file with the structural representation."),
}));

/** Structural information. */
export type SubstanceSpecificationStructure = R4.SubstanceSpecificationStructure;
export const SubstanceSpecificationStructure: FhirSchema<SubstanceSpecificationStructure> = backbone("SubstanceSpecificationStructure", "Structural information.", () => ({
  stereochemistry: one(CodeableConcept, "Stereochemistry type."),
  opticalActivity: one(CodeableConcept, "Optical activity type."),
  molecularFormula: one(string, "Molecular formula."),
  molecularFormulaByMoiety: one(string, "Specified per moiety according to the Hill system, i.e. first C, then H, then alphabetical, each moiety separated by a dot."),
  isotope: many(SubstanceSpecificationStructureIsotope, "Applicable for single substances that contain a radionuclide or a non-natural isotopic ratio."),
  molecularWeight: one(SubstanceSpecificationStructureIsotopeMolecularWeight, "The molecular weight or weight range (for proteins, polymers or nucleic acids)."),
  source: many(Reference, "Supporting literature. Refers to: DocumentReference."),
  representation: many(SubstanceSpecificationStructureRepresentation, "Molecular structural representation."),
}));

/** Codes associated with the substance. */
export type SubstanceSpecificationCode = R4.SubstanceSpecificationCode;
export const SubstanceSpecificationCode: FhirSchema<SubstanceSpecificationCode> = backbone("SubstanceSpecificationCode", "Codes associated with the substance.", () => ({
  code: one(CodeableConcept, "The specific code."),
  status: one(CodeableConcept, "Status of the code assignment."),
  statusDate: one(dateTime, "The date at which the code status is changed as part of the terminology maintenance."),
  comment: one(string, "Any comment can be provided in this field, if necessary."),
  source: many(Reference, "Supporting literature. Refers to: DocumentReference."),
}));

/** Details of the official nature of this name. */
export type SubstanceSpecificationNameOfficial = R4.SubstanceSpecificationNameOfficial;
export const SubstanceSpecificationNameOfficial: FhirSchema<SubstanceSpecificationNameOfficial> = backbone("SubstanceSpecificationNameOfficial", "Details of the official nature of this name.", () => ({
  authority: one(CodeableConcept, "Which authority uses this official name."),
  status: one(CodeableConcept, "The status of the official name."),
  date: one(dateTime, "Date of official name change."),
}));

/** Names applicable to this substance. */
export type SubstanceSpecificationName = R4.SubstanceSpecificationName;
export const SubstanceSpecificationName: FhirSchema<SubstanceSpecificationName> = backbone("SubstanceSpecificationName", "Names applicable to this substance.", () => ({
  name: one(string, "The actual name."),
  type: one(CodeableConcept, "Name type."),
  status: one(CodeableConcept, "The status of the name."),
  preferred: one(boolean, "If this is the preferred name for this substance."),
  language: many(CodeableConcept, "Language of the name."),
  domain: many(CodeableConcept, "The use context of this name for example if there is a different name a drug active ingredient as opposed to a food colour additive."),
  jurisdiction: many(CodeableConcept, "The jurisdiction where this name applies."),
  synonym: many(itself("SubstanceSpecificationName"), "A synonym of this name."),
  translation: many(itself("SubstanceSpecificationName"), "A translation for this name."),
  official: many(SubstanceSpecificationNameOfficial, "Details of the official nature of this name."),
  source: many(Reference, "Supporting literature. Refers to: DocumentReference."),
}), { required: ["name"] });

/** A link between this substance and another, with details of the relationship. */
export type SubstanceSpecificationRelationship = R4.SubstanceSpecificationRelationship;
export const SubstanceSpecificationRelationship: FhirSchema<SubstanceSpecificationRelationship> = backbone("SubstanceSpecificationRelationship", "A link between this substance and another, with details of the relationship.", () => ({
  substanceReference: one(Reference, "A pointer to another substance, as a resource or just a representational code. Refers to: SubstanceSpecification."),
  substanceCodeableConcept: one(CodeableConcept, "A pointer to another substance, as a resource or just a representational code. Refers to: SubstanceSpecification."),
  relationship: one(CodeableConcept, "For example \"salt to parent\", \"active moiety\", \"starting material\"."),
  isDefining: one(boolean, "For example where an enzyme strongly bonds with a particular substance, this is a defining relationship for that enzyme, out of several possible substance relationships."),
  amountQuantity: one(Quantity, "A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other."),
  amountRange: one(Range, "A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other."),
  amountRatio: one(Ratio, "A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other."),
  amountString: one(string, "A numeric factor for the relationship, for instance to express that the salt of a substance has some percentage of the active substance in relation to some other."),
  amountRatioLowLimit: one(Ratio, "For use when the numeric."),
  amountType: one(CodeableConcept, "An operator for the amount, for example \"average\", \"approximately\", \"less than\"."),
  source: many(Reference, "Supporting literature. Refers to: DocumentReference."),
}), { choices: { "substance[x]": ["substanceReference", "substanceCodeableConcept"], "amount[x]": ["amountQuantity", "amountRange", "amountRatio", "amountString"] } });

/** The detailed description of a substance, typically at a level beyond what is used for prescribing. */
export type SubstanceSpecification = R4.SubstanceSpecification;
export const SubstanceSpecification: FhirSchema<SubstanceSpecification> = domainResource("SubstanceSpecification", "The detailed description of a substance, typically at a level beyond what is used for prescribing.", () => ({
  identifier: one(Identifier, "Identifier by which this substance is known."),
  type: one(CodeableConcept, "High level categorization, e.g. polymer or nucleic acid."),
  status: one(CodeableConcept, "Status of substance within the catalogue e.g. approved."),
  domain: one(CodeableConcept, "If the substance applies to only human or veterinary use."),
  description: one(string, "Textual description of the substance."),
  source: many(Reference, "Supporting literature. Refers to: DocumentReference."),
  comment: one(string, "Textual comment about this record of a substance."),
  moiety: many(SubstanceSpecificationMoiety, "Moiety, for structural modifications."),
  property: many(SubstanceSpecificationProperty, "General specifications for this substance, including how it is related to other substances."),
  referenceInformation: one(Reference, "General information detailing this substance. Refers to: SubstanceReferenceInformation."),
  structure: one(SubstanceSpecificationStructure, "Structural information."),
  code: many(SubstanceSpecificationCode, "Codes associated with the substance."),
  name: many(SubstanceSpecificationName, "Names applicable to this substance."),
  molecularWeight: many(SubstanceSpecificationStructureIsotopeMolecularWeight, "The molecular weight or weight range (for proteins, polymers or nucleic acids)."),
  relationship: many(SubstanceSpecificationRelationship, "A link between this substance and another, with details of the relationship."),
  nucleicAcid: one(Reference, "Data items specific to nucleic acids. Refers to: SubstanceNucleicAcid."),
  polymer: one(Reference, "Data items specific to polymers. Refers to: SubstancePolymer."),
  protein: one(Reference, "Data items specific to proteins. Refers to: SubstanceProtein."),
  sourceMaterial: one(Reference, "Material or taxonomic/anatomical source for the substance. Refers to: SubstanceSourceMaterial."),
}));

