// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier } from './datatypes';
import type { BackboneElement } from './extension';

/** Many complex materials are fractions of parts of plants, animals, or minerals. */
export interface SubstanceSourceMaterialFractionDescription extends BackboneElement {
  /** This element is capturing information about the fraction of a plant part, or human plasma for fractionation. */
  fraction?: string;
  /** The id and the extensions of fraction. */
  _fraction?: Element;
  /** The specific type of the material constituting the component. */
  materialType?: CodeableConcept;
}
/** Many complex materials are fractions of parts of plants, animals, or minerals. */
export const SubstanceSourceMaterialFractionDescription: FhirSchema<SubstanceSourceMaterialFractionDescription> =
  backbone(
    'SubstanceSourceMaterialFractionDescription',
    'Many complex materials are fractions of parts of plants, animals, or minerals.',
    () => ({
      fraction: one(
        string,
        'This element is capturing information about the fraction of a plant part, or human plasma for fractionation.'
      ),
      materialType: one(CodeableConcept, 'The specific type of the material constituting the component.'),
    })
  );

/** 4.9.13.6.1 Author type (Conditional). */
export interface SubstanceSourceMaterialOrganismAuthor extends BackboneElement {
  /** The type of author of an organism species shall be specified. */
  authorType?: CodeableConcept;
  /** The author of an organism species shall be specified. */
  authorDescription?: string;
  /** The id and the extensions of authorDescription. */
  _authorDescription?: Element;
}
/** 4.9.13.6.1 Author type (Conditional). */
export const SubstanceSourceMaterialOrganismAuthor: FhirSchema<SubstanceSourceMaterialOrganismAuthor> =
  backbone('SubstanceSourceMaterialOrganismAuthor', '4.9.13.6.1 Author type (Conditional).', () => ({
    authorType: one(CodeableConcept, 'The type of author of an organism species shall be specified.'),
    authorDescription: one(string, 'The author of an organism species shall be specified.'),
  }));

/** 4.9.13.8.1 Hybrid species maternal organism ID (Optional). */
export interface SubstanceSourceMaterialOrganismHybrid extends BackboneElement {
  /** The identifier of the maternal species constituting the hybrid organism shall be specified based on a controlled vocabulary. */
  maternalOrganismId?: string;
  /** The id and the extensions of maternalOrganismId. */
  _maternalOrganismId?: Element;
  /** The name of the maternal species constituting the hybrid organism shall be specified. */
  maternalOrganismName?: string;
  /** The id and the extensions of maternalOrganismName. */
  _maternalOrganismName?: Element;
  /** The identifier of the paternal species constituting the hybrid organism shall be specified based on a controlled vocabulary. */
  paternalOrganismId?: string;
  /** The id and the extensions of paternalOrganismId. */
  _paternalOrganismId?: Element;
  /** The name of the paternal species constituting the hybrid organism shall be specified. */
  paternalOrganismName?: string;
  /** The id and the extensions of paternalOrganismName. */
  _paternalOrganismName?: Element;
  /** The hybrid type of an organism shall be specified. */
  hybridType?: CodeableConcept;
}
/** 4.9.13.8.1 Hybrid species maternal organism ID (Optional). */
export const SubstanceSourceMaterialOrganismHybrid: FhirSchema<SubstanceSourceMaterialOrganismHybrid> =
  backbone(
    'SubstanceSourceMaterialOrganismHybrid',
    '4.9.13.8.1 Hybrid species maternal organism ID (Optional).',
    () => ({
      maternalOrganismId: one(
        string,
        'The identifier of the maternal species constituting the hybrid organism shall be specified based on a controlled vocabulary.'
      ),
      maternalOrganismName: one(
        string,
        'The name of the maternal species constituting the hybrid organism shall be specified.'
      ),
      paternalOrganismId: one(
        string,
        'The identifier of the paternal species constituting the hybrid organism shall be specified based on a controlled vocabulary.'
      ),
      paternalOrganismName: one(
        string,
        'The name of the paternal species constituting the hybrid organism shall be specified.'
      ),
      hybridType: one(CodeableConcept, 'The hybrid type of an organism shall be specified.'),
    })
  );

/** 4.9.13.7.1 Kingdom (Conditional). */
export interface SubstanceSourceMaterialOrganismOrganismGeneral extends BackboneElement {
  /** The kingdom of an organism shall be specified. */
  kingdom?: CodeableConcept;
  /** The phylum of an organism shall be specified. */
  phylum?: CodeableConcept;
  /** The class of an organism shall be specified. */
  class?: CodeableConcept;
  /** The order of an organism shall be specified,. */
  order?: CodeableConcept;
}
/** 4.9.13.7.1 Kingdom (Conditional). */
export const SubstanceSourceMaterialOrganismOrganismGeneral: FhirSchema<SubstanceSourceMaterialOrganismOrganismGeneral> =
  backbone('SubstanceSourceMaterialOrganismOrganismGeneral', '4.9.13.7.1 Kingdom (Conditional).', () => ({
    kingdom: one(CodeableConcept, 'The kingdom of an organism shall be specified.'),
    phylum: one(CodeableConcept, 'The phylum of an organism shall be specified.'),
    class: one(CodeableConcept, 'The class of an organism shall be specified.'),
    order: one(CodeableConcept, 'The order of an organism shall be specified,.'),
  }));

/** This subclause describes the organism which the substance is derived from. */
export interface SubstanceSourceMaterialOrganism extends BackboneElement {
  /** The family of an organism shall be specified. */
  family?: CodeableConcept;
  /** The genus of an organism shall be specified; refers to the Latin epithet of the genus element of the plant/animal scientific name; it is present in names for genera, species and infraspecies. */
  genus?: CodeableConcept;
  /** The species of an organism shall be specified; refers to the Latin epithet of the species of the plant/animal; it is present in names for species and infraspecies. */
  species?: CodeableConcept;
  /** The Intraspecific type of an organism shall be specified. */
  intraspecificType?: CodeableConcept;
  /** The intraspecific description of an organism shall be specified based on a controlled vocabulary. */
  intraspecificDescription?: string;
  /** The id and the extensions of intraspecificDescription. */
  _intraspecificDescription?: Element;
  /** 4.9.13.6.1 Author type (Conditional). */
  author?: SubstanceSourceMaterialOrganismAuthor[];
  /** 4.9.13.8.1 Hybrid species maternal organism ID (Optional). */
  hybrid?: SubstanceSourceMaterialOrganismHybrid;
  /** 4.9.13.7.1 Kingdom (Conditional). */
  organismGeneral?: SubstanceSourceMaterialOrganismOrganismGeneral;
}
/** This subclause describes the organism which the substance is derived from. */
export const SubstanceSourceMaterialOrganism: FhirSchema<SubstanceSourceMaterialOrganism> = backbone(
  'SubstanceSourceMaterialOrganism',
  'This subclause describes the organism which the substance is derived from.',
  () => ({
    family: one(CodeableConcept, 'The family of an organism shall be specified.'),
    genus: one(
      CodeableConcept,
      'The genus of an organism shall be specified; refers to the Latin epithet of the genus element of the plant/animal scientific name; it is present in names for genera, species and infraspecies.'
    ),
    species: one(
      CodeableConcept,
      'The species of an organism shall be specified; refers to the Latin epithet of the species of the plant/animal; it is present in names for species and infraspecies.'
    ),
    intraspecificType: one(CodeableConcept, 'The Intraspecific type of an organism shall be specified.'),
    intraspecificDescription: one(
      string,
      'The intraspecific description of an organism shall be specified based on a controlled vocabulary.'
    ),
    author: many(SubstanceSourceMaterialOrganismAuthor, '4.9.13.6.1 Author type (Conditional).'),
    hybrid: one(
      SubstanceSourceMaterialOrganismHybrid,
      '4.9.13.8.1 Hybrid species maternal organism ID (Optional).'
    ),
    organismGeneral: one(SubstanceSourceMaterialOrganismOrganismGeneral, '4.9.13.7.1 Kingdom (Conditional).'),
  })
);

/** To do. */
export interface SubstanceSourceMaterialPartDescription extends BackboneElement {
  /** Entity of anatomical origin of source material within an organism. */
  part?: CodeableConcept;
  /** The detailed anatomic location when the part can be extracted from different anatomical locations of the organism. */
  partLocation?: CodeableConcept;
}
/** To do. */
export const SubstanceSourceMaterialPartDescription: FhirSchema<SubstanceSourceMaterialPartDescription> =
  backbone('SubstanceSourceMaterialPartDescription', 'To do.', () => ({
    part: one(CodeableConcept, 'Entity of anatomical origin of source material within an organism.'),
    partLocation: one(
      CodeableConcept,
      'The detailed anatomic location when the part can be extracted from different anatomical locations of the organism.'
    ),
  }));

/** Source material shall capture information on the taxonomic and anatomical origins as well as the fraction of a material that can result in or can be modified to form a substance. */
export interface SubstanceSourceMaterial extends DomainResource {
  /** Which resource it is. */
  resourceType: 'SubstanceSourceMaterial';
  /** General high level classification of the source material specific to the origin of the material. */
  sourceMaterialClass?: CodeableConcept;
  /** The type of the source material shall be specified based on a controlled vocabulary. */
  sourceMaterialType?: CodeableConcept;
  /** The state of the source material when extracted. */
  sourceMaterialState?: CodeableConcept;
  /** The unique identifier associated with the source material parent organism shall be specified. */
  organismId?: Identifier;
  /** The organism accepted Scientific name shall be provided based on the organism taxonomy. */
  organismName?: string;
  /** The id and the extensions of organismName. */
  _organismName?: Element;
  /** The parent of the herbal drug Ginkgo biloba, Leaf is the substance ID of the substance (fresh) of Ginkgo biloba L. or Ginkgo biloba L. (Whole plant). */
  parentSubstanceId?: Identifier[];
  /** The parent substance of the Herbal Drug, or Herbal preparation. */
  parentSubstanceName?: string[];
  /** The id and the extensions of parentSubstanceName. */
  _parentSubstanceName?: (Element | null)[];
  /** The country where the plant material is harvested or the countries where the plasma is sourced from as laid down in accordance with the Plasma Master File. */
  countryOfOrigin?: CodeableConcept[];
  /** The place/region where the plant is harvested or the places/regions where the animal source material has its habitat. */
  geographicalLocation?: string[];
  /** The id and the extensions of geographicalLocation. */
  _geographicalLocation?: (Element | null)[];
  /** Stage of life for animals, plants, insects and microorganisms. */
  developmentStage?: CodeableConcept;
  /** Many complex materials are fractions of parts of plants, animals, or minerals. */
  fractionDescription?: SubstanceSourceMaterialFractionDescription[];
  /** This subclause describes the organism which the substance is derived from. */
  organism?: SubstanceSourceMaterialOrganism;
  /** To do. */
  partDescription?: SubstanceSourceMaterialPartDescription[];
}
/** Source material shall capture information on the taxonomic and anatomical origins as well as the fraction of a material that can result in or can be modified to form a substance. */
export const SubstanceSourceMaterial: FhirSchema<SubstanceSourceMaterial> = domainResource(
  'SubstanceSourceMaterial',
  'Source material shall capture information on the taxonomic and anatomical origins as well as the fraction of a material that can result in or can be modified to form a substance.',
  () => ({
    sourceMaterialClass: one(
      CodeableConcept,
      'General high level classification of the source material specific to the origin of the material.'
    ),
    sourceMaterialType: one(
      CodeableConcept,
      'The type of the source material shall be specified based on a controlled vocabulary.'
    ),
    sourceMaterialState: one(CodeableConcept, 'The state of the source material when extracted.'),
    organismId: one(
      Identifier,
      'The unique identifier associated with the source material parent organism shall be specified.'
    ),
    organismName: one(
      string,
      'The organism accepted Scientific name shall be provided based on the organism taxonomy.'
    ),
    parentSubstanceId: many(
      Identifier,
      'The parent of the herbal drug Ginkgo biloba, Leaf is the substance ID of the substance (fresh) of Ginkgo biloba L. or Ginkgo biloba L. (Whole plant).'
    ),
    parentSubstanceName: many(string, 'The parent substance of the Herbal Drug, or Herbal preparation.'),
    countryOfOrigin: many(
      CodeableConcept,
      'The country where the plant material is harvested or the countries where the plasma is sourced from as laid down in accordance with the Plasma Master File.'
    ),
    geographicalLocation: many(
      string,
      'The place/region where the plant is harvested or the places/regions where the animal source material has its habitat.'
    ),
    developmentStage: one(CodeableConcept, 'Stage of life for animals, plants, insects and microorganisms.'),
    fractionDescription: many(
      SubstanceSourceMaterialFractionDescription,
      'Many complex materials are fractions of parts of plants, animals, or minerals.'
    ),
    organism: one(
      SubstanceSourceMaterialOrganism,
      'This subclause describes the organism which the substance is derived from.'
    ),
    partDescription: many(SubstanceSourceMaterialPartDescription, 'To do.'),
  })
);
