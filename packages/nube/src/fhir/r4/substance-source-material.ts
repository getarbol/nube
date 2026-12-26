// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier } from './datatypes';

/** Many complex materials are fractions of parts of plants, animals, or minerals. */
export type SubstanceSourceMaterialFractionDescription = R4.SubstanceSourceMaterialFractionDescription;
export const SubstanceSourceMaterialFractionDescription: FhirSchema<SubstanceSourceMaterialFractionDescription> = backbone("SubstanceSourceMaterialFractionDescription", "Many complex materials are fractions of parts of plants, animals, or minerals.", () => ({
  fraction: one(string, "This element is capturing information about the fraction of a plant part, or human plasma for fractionation."),
  materialType: one(CodeableConcept, "The specific type of the material constituting the component."),
}));

/** 4.9.13.6.1 Author type (Conditional). */
export type SubstanceSourceMaterialOrganismAuthor = R4.SubstanceSourceMaterialOrganismAuthor;
export const SubstanceSourceMaterialOrganismAuthor: FhirSchema<SubstanceSourceMaterialOrganismAuthor> = backbone("SubstanceSourceMaterialOrganismAuthor", "4.9.13.6.1 Author type (Conditional).", () => ({
  authorType: one(CodeableConcept, "The type of author of an organism species shall be specified."),
  authorDescription: one(string, "The author of an organism species shall be specified."),
}));

/** 4.9.13.8.1 Hybrid species maternal organism ID (Optional). */
export type SubstanceSourceMaterialOrganismHybrid = R4.SubstanceSourceMaterialOrganismHybrid;
export const SubstanceSourceMaterialOrganismHybrid: FhirSchema<SubstanceSourceMaterialOrganismHybrid> = backbone("SubstanceSourceMaterialOrganismHybrid", "4.9.13.8.1 Hybrid species maternal organism ID (Optional).", () => ({
  maternalOrganismId: one(string, "The identifier of the maternal species constituting the hybrid organism shall be specified based on a controlled vocabulary."),
  maternalOrganismName: one(string, "The name of the maternal species constituting the hybrid organism shall be specified."),
  paternalOrganismId: one(string, "The identifier of the paternal species constituting the hybrid organism shall be specified based on a controlled vocabulary."),
  paternalOrganismName: one(string, "The name of the paternal species constituting the hybrid organism shall be specified."),
  hybridType: one(CodeableConcept, "The hybrid type of an organism shall be specified."),
}));

/** 4.9.13.7.1 Kingdom (Conditional). */
export type SubstanceSourceMaterialOrganismOrganismGeneral = R4.SubstanceSourceMaterialOrganismOrganismGeneral;
export const SubstanceSourceMaterialOrganismOrganismGeneral: FhirSchema<SubstanceSourceMaterialOrganismOrganismGeneral> = backbone("SubstanceSourceMaterialOrganismOrganismGeneral", "4.9.13.7.1 Kingdom (Conditional).", () => ({
  kingdom: one(CodeableConcept, "The kingdom of an organism shall be specified."),
  phylum: one(CodeableConcept, "The phylum of an organism shall be specified."),
  class: one(CodeableConcept, "The class of an organism shall be specified."),
  order: one(CodeableConcept, "The order of an organism shall be specified,."),
}));

/** This subclause describes the organism which the substance is derived from. */
export type SubstanceSourceMaterialOrganism = R4.SubstanceSourceMaterialOrganism;
export const SubstanceSourceMaterialOrganism: FhirSchema<SubstanceSourceMaterialOrganism> = backbone("SubstanceSourceMaterialOrganism", "This subclause describes the organism which the substance is derived from.", () => ({
  family: one(CodeableConcept, "The family of an organism shall be specified."),
  genus: one(CodeableConcept, "The genus of an organism shall be specified; refers to the Latin epithet of the genus element of the plant/animal scientific name; it is present in names for genera, species and infraspecies."),
  species: one(CodeableConcept, "The species of an organism shall be specified; refers to the Latin epithet of the species of the plant/animal; it is present in names for species and infraspecies."),
  intraspecificType: one(CodeableConcept, "The Intraspecific type of an organism shall be specified."),
  intraspecificDescription: one(string, "The intraspecific description of an organism shall be specified based on a controlled vocabulary."),
  author: many(SubstanceSourceMaterialOrganismAuthor, "4.9.13.6.1 Author type (Conditional)."),
  hybrid: one(SubstanceSourceMaterialOrganismHybrid, "4.9.13.8.1 Hybrid species maternal organism ID (Optional)."),
  organismGeneral: one(SubstanceSourceMaterialOrganismOrganismGeneral, "4.9.13.7.1 Kingdom (Conditional)."),
}));

/** To do. */
export type SubstanceSourceMaterialPartDescription = R4.SubstanceSourceMaterialPartDescription;
export const SubstanceSourceMaterialPartDescription: FhirSchema<SubstanceSourceMaterialPartDescription> = backbone("SubstanceSourceMaterialPartDescription", "To do.", () => ({
  part: one(CodeableConcept, "Entity of anatomical origin of source material within an organism."),
  partLocation: one(CodeableConcept, "The detailed anatomic location when the part can be extracted from different anatomical locations of the organism."),
}));

/** Source material shall capture information on the taxonomic and anatomical origins as well as the fraction of a material that can result in or can be modified to form a substance. */
export type SubstanceSourceMaterial = R4.SubstanceSourceMaterial;
export const SubstanceSourceMaterial: FhirSchema<SubstanceSourceMaterial> = domainResource("SubstanceSourceMaterial", "Source material shall capture information on the taxonomic and anatomical origins as well as the fraction of a material that can result in or can be modified to form a substance.", () => ({
  sourceMaterialClass: one(CodeableConcept, "General high level classification of the source material specific to the origin of the material."),
  sourceMaterialType: one(CodeableConcept, "The type of the source material shall be specified based on a controlled vocabulary."),
  sourceMaterialState: one(CodeableConcept, "The state of the source material when extracted."),
  organismId: one(Identifier, "The unique identifier associated with the source material parent organism shall be specified."),
  organismName: one(string, "The organism accepted Scientific name shall be provided based on the organism taxonomy."),
  parentSubstanceId: many(Identifier, "The parent of the herbal drug Ginkgo biloba, Leaf is the substance ID of the substance (fresh) of Ginkgo biloba L. or Ginkgo biloba L. (Whole plant)."),
  parentSubstanceName: many(string, "The parent substance of the Herbal Drug, or Herbal preparation."),
  countryOfOrigin: many(CodeableConcept, "The country where the plant material is harvested or the countries where the plasma is sourced from as laid down in accordance with the Plasma Master File."),
  geographicalLocation: many(string, "The place/region where the plant is harvested or the places/regions where the animal source material has its habitat."),
  developmentStage: one(CodeableConcept, "Stage of life for animals, plants, insects and microorganisms."),
  fractionDescription: many(SubstanceSourceMaterialFractionDescription, "Many complex materials are fractions of parts of plants, animals, or minerals."),
  organism: one(SubstanceSourceMaterialOrganism, "This subclause describes the organism which the substance is derived from."),
  partDescription: many(SubstanceSourceMaterialPartDescription, "To do."),
}));

