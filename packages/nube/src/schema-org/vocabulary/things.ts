// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  bioChemEntityFields,
  chemicalSubstanceFields,
  geneFields,
  molecularEntityFields,
  personFields,
  proteinFields,
  taxonFields,
} from './fields';
import type {
  BioChemEntityFields,
  ChemicalSubstanceFields,
  GeneFields,
  MolecularEntityFields,
  PersonFields,
  ProteinFields,
  TaxonFields,
} from './fields';
import { thingFields } from './parts';
import type { ThingFields } from './parts';

/** A bio chem entity, as [schema.org](https://schema.org/BioChemEntity) has it. */
export type BioChemEntity = Typed<'BioChemEntity'> & BioChemEntityFields;
/** A bio chem entity, as [schema.org](https://schema.org/BioChemEntity) has it. */
export const BioChemEntity: EntitySchema<BioChemEntity> = entity('BioChemEntity', bioChemEntityFields);

/** A chemical substance, as [schema.org](https://schema.org/ChemicalSubstance) has it. */
export type ChemicalSubstance = Typed<'ChemicalSubstance'> & ChemicalSubstanceFields;
/** A chemical substance, as [schema.org](https://schema.org/ChemicalSubstance) has it. */
export const ChemicalSubstance: EntitySchema<ChemicalSubstance> = entity(
  'ChemicalSubstance',
  chemicalSubstanceFields
);

/** A gene, as [schema.org](https://schema.org/Gene) has it. */
export type Gene = Typed<'Gene'> & GeneFields;
/** A gene, as [schema.org](https://schema.org/Gene) has it. */
export const Gene: EntitySchema<Gene> = entity('Gene', geneFields);

/** A molecular entity, as [schema.org](https://schema.org/MolecularEntity) has it. */
export type MolecularEntity = Typed<'MolecularEntity'> & MolecularEntityFields;
/** A molecular entity, as [schema.org](https://schema.org/MolecularEntity) has it. */
export const MolecularEntity: EntitySchema<MolecularEntity> = entity(
  'MolecularEntity',
  molecularEntityFields
);

/** A person, as [schema.org](https://schema.org/Person) has it. */
export type Person = Typed<'Person'> & PersonFields;
/** A person, as [schema.org](https://schema.org/Person) has it. */
export const Person: EntitySchema<Person> = entity('Person', personFields);

/** A protein, as [schema.org](https://schema.org/Protein) has it. */
export type Protein = Typed<'Protein'> & ProteinFields;
/** A protein, as [schema.org](https://schema.org/Protein) has it. */
export const Protein: EntitySchema<Protein> = entity('Protein', proteinFields);

/** A taxon, as [schema.org](https://schema.org/Taxon) has it. */
export type Taxon = Typed<'Taxon'> & TaxonFields;
/** A taxon, as [schema.org](https://schema.org/Taxon) has it. */
export const Taxon: EntitySchema<Taxon> = entity('Taxon', taxonFields);

/** A thing, as [schema.org](https://schema.org/Thing) has it. */
export type Thing = Typed<'Thing'> & ThingFields;
/** A thing, as [schema.org](https://schema.org/Thing) has it. */
export const Thing: EntitySchema<Thing> = entity('Thing', thingFields);
