// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { boolean, decimal, integer, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Reference } from './datatypes';

/** A sequence used as reference. */
export type MolecularSequenceReferenceSeq = R4.MolecularSequenceReferenceSeq;
export const MolecularSequenceReferenceSeq: FhirSchema<MolecularSequenceReferenceSeq> = backbone("MolecularSequenceReferenceSeq", "A sequence used as reference.", () => ({
  chromosome: one(CodeableConcept, "Chromosome containing genetic finding."),
  genomeBuild: one(string, "The Genome Build used for reference, following GRCh build versions e.g. 'GRCh 37'."),
  orientation: one(oneOf("sense", "antisense"), "A relative reference to a DNA strand based on gene orientation."),
  referenceSeqId: one(CodeableConcept, "Reference identifier."),
  referenceSeqPointer: one(Reference, "A pointer to another MolecularSequence entity as reference sequence. Refers to: MolecularSequence."),
  referenceSeqString: one(string, "A string to represent reference sequence."),
  strand: one(oneOf("watson", "crick"), "An absolute reference to a strand."),
  windowStart: one(integer, "Start position of the window on the reference sequence."),
  windowEnd: one(integer, "End position of the window on the reference sequence."),
}));

/** Variant in sequence. */
export type MolecularSequenceVariant = R4.MolecularSequenceVariant;
export const MolecularSequenceVariant: FhirSchema<MolecularSequenceVariant> = backbone("MolecularSequenceVariant", "Variant in sequence.", () => ({
  start: one(integer, "Start position of the variant on the reference sequence."),
  end: one(integer, "End position of the variant on the reference sequence."),
  observedAllele: one(string, "Allele that was observed."),
  referenceAllele: one(string, "Allele in the reference sequence."),
  cigar: one(string, "Extended CIGAR string for aligning the sequence with reference bases."),
  variantPointer: one(Reference, "Pointer to observed variant information. Refers to: Observation."),
}));

/** Receiver Operator Characteristic (ROC) Curve. */
export type MolecularSequenceQualityRoc = R4.MolecularSequenceQualityRoc;
export const MolecularSequenceQualityRoc: FhirSchema<MolecularSequenceQualityRoc> = backbone("MolecularSequenceQualityRoc", "Receiver Operator Characteristic (ROC) Curve.", () => ({
  score: many(integer, "Genotype quality score."),
  numTP: many(integer, "Roc score true positive numbers."),
  numFP: many(integer, "Roc score false positive numbers."),
  numFN: many(integer, "Roc score false negative numbers."),
  precision: many(decimal, "Precision of the GQ score."),
  sensitivity: many(decimal, "Sensitivity of the GQ score."),
  fMeasure: many(decimal, "FScore of the GQ score."),
}));

/** An set of value as quality of sequence. */
export type MolecularSequenceQuality = R4.MolecularSequenceQuality;
export const MolecularSequenceQuality: FhirSchema<MolecularSequenceQuality> = backbone("MolecularSequenceQuality", "An set of value as quality of sequence.", () => ({
  type: one(oneOf("indel", "snp", "unknown"), "INDEL / SNP / Undefined variant."),
  standardSequence: one(CodeableConcept, "Standard sequence for comparison."),
  start: one(integer, "Start position of the sequence."),
  end: one(integer, "End position of the sequence."),
  score: one(Quantity, "Quality score for the comparison."),
  method: one(CodeableConcept, "Method to get quality."),
  truthTP: one(decimal, "True positives from the perspective of the truth data."),
  queryTP: one(decimal, "True positives from the perspective of the query data."),
  truthFN: one(decimal, "False negatives."),
  queryFP: one(decimal, "False positives."),
  gtFP: one(decimal, "False positives where the non-REF alleles in the Truth and Query Call Sets match."),
  precision: one(decimal, "Precision of comparison."),
  recall: one(decimal, "Recall of comparison."),
  fScore: one(decimal, "F-score."),
  roc: one(MolecularSequenceQualityRoc, "Receiver Operator Characteristic (ROC) Curve."),
}), { required: ["type"] });

/** External repository which contains detailed report related with observedSeq in this resource. */
export type MolecularSequenceRepository = R4.MolecularSequenceRepository;
export const MolecularSequenceRepository: FhirSchema<MolecularSequenceRepository> = backbone("MolecularSequenceRepository", "External repository which contains detailed report related with observedSeq in this resource.", () => ({
  type: one(oneOf("directlink", "openapi", "login", "oauth", "other"), "Click and see / RESTful API / Need login to see / RESTful API with authentication / Other ways to see resource."),
  url: one(uri, "URI of the repository."),
  name: one(string, "Repository's name."),
  datasetId: one(string, "Id of the dataset that used to call for dataset in repository."),
  variantsetId: one(string, "Id of the variantset that used to call for variantset in repository."),
  readsetId: one(string, "Id of the read."),
}), { required: ["type"] });

/** Structural variant outer. */
export type MolecularSequenceStructureVariantOuter = R4.MolecularSequenceStructureVariantOuter;
export const MolecularSequenceStructureVariantOuter: FhirSchema<MolecularSequenceStructureVariantOuter> = backbone("MolecularSequenceStructureVariantOuter", "Structural variant outer.", () => ({
  start: one(integer, "Structural variant outer start."),
  end: one(integer, "Structural variant outer end."),
}));

/** Structural variant inner. */
export type MolecularSequenceStructureVariantInner = R4.MolecularSequenceStructureVariantInner;
export const MolecularSequenceStructureVariantInner: FhirSchema<MolecularSequenceStructureVariantInner> = backbone("MolecularSequenceStructureVariantInner", "Structural variant inner.", () => ({
  start: one(integer, "Structural variant inner start."),
  end: one(integer, "Structural variant inner end."),
}));

/** Structural variant. */
export type MolecularSequenceStructureVariant = R4.MolecularSequenceStructureVariant;
export const MolecularSequenceStructureVariant: FhirSchema<MolecularSequenceStructureVariant> = backbone("MolecularSequenceStructureVariant", "Structural variant.", () => ({
  variantType: one(CodeableConcept, "Structural variant change type."),
  exact: one(boolean, "Does the structural variant have base pair resolution breakpoints?"),
  length: one(integer, "Structural variant length."),
  outer: one(MolecularSequenceStructureVariantOuter, "Structural variant outer."),
  inner: one(MolecularSequenceStructureVariantInner, "Structural variant inner."),
}));

/** Raw data describing a biological sequence. */
export type MolecularSequence = R4.MolecularSequence;
export const MolecularSequence: FhirSchema<MolecularSequence> = domainResource("MolecularSequence", "Raw data describing a biological sequence.", () => ({
  identifier: many(Identifier, "Unique ID for this particular sequence."),
  type: one(oneOf("aa", "dna", "rna"), "Amino Acid Sequence/ DNA Sequence / RNA Sequence."),
  coordinateSystem: one(integer, "Base number of coordinate system (0 for 0-based numbering or coordinates, inclusive start, exclusive end, 1 for 1-based numbering, inclusive start, inclusive end)."),
  patient: one(Reference, "Who and/or what this is about. Refers to: Patient."),
  specimen: one(Reference, "Specimen used for sequencing. Refers to: Specimen."),
  device: one(Reference, "The method for sequencing. Refers to: Device."),
  performer: one(Reference, "Who should be responsible for test result. Refers to: Organization."),
  quantity: one(Quantity, "The number of copies of the sequence of interest."),
  referenceSeq: one(MolecularSequenceReferenceSeq, "A sequence used as reference."),
  variant: many(MolecularSequenceVariant, "Variant in sequence."),
  observedSeq: one(string, "Sequence that was observed."),
  quality: many(MolecularSequenceQuality, "An set of value as quality of sequence."),
  readCoverage: one(integer, "Average number of reads representing a given nucleotide in the reconstructed sequence."),
  repository: many(MolecularSequenceRepository, "External repository which contains detailed report related with observedSeq in this resource."),
  pointer: many(Reference, "Pointer to next atomic sequence. Refers to: MolecularSequence."),
  structureVariant: many(MolecularSequenceStructureVariant, "Structural variant."),
}), { required: ["coordinateSystem"] });

