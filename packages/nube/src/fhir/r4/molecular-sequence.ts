// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { boolean, decimal, integer, many, one, oneOf, string, uri } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** A sequence used as reference. */
export interface MolecularSequenceReferenceSeq extends BackboneElement {
  /** Chromosome containing genetic finding. */
  chromosome?: CodeableConcept;
  /** The Genome Build used for reference, following GRCh build versions e.g. 'GRCh 37'. */
  genomeBuild?: string;
  /** The id and the extensions of genomeBuild. */
  _genomeBuild?: Element;
  /** A relative reference to a DNA strand based on gene orientation. */
  orientation?: 'sense' | 'antisense';
  /** The id and the extensions of orientation. */
  _orientation?: Element;
  /** Reference identifier. */
  referenceSeqId?: CodeableConcept;
  /** A pointer to another MolecularSequence entity as reference sequence. Refers to: MolecularSequence. */
  referenceSeqPointer?: Reference;
  /** A string to represent reference sequence. */
  referenceSeqString?: string;
  /** The id and the extensions of referenceSeqString. */
  _referenceSeqString?: Element;
  /** An absolute reference to a strand. */
  strand?: 'watson' | 'crick';
  /** The id and the extensions of strand. */
  _strand?: Element;
  /** Start position of the window on the reference sequence. */
  windowStart?: number;
  /** The id and the extensions of windowStart. */
  _windowStart?: Element;
  /** End position of the window on the reference sequence. */
  windowEnd?: number;
  /** The id and the extensions of windowEnd. */
  _windowEnd?: Element;
}
/** A sequence used as reference. */
export const MolecularSequenceReferenceSeq: FhirSchema<MolecularSequenceReferenceSeq> = backbone(
  'MolecularSequenceReferenceSeq',
  'A sequence used as reference.',
  () => ({
    chromosome: one(CodeableConcept, 'Chromosome containing genetic finding.'),
    genomeBuild: one(
      string,
      "The Genome Build used for reference, following GRCh build versions e.g. 'GRCh 37'."
    ),
    orientation: one(
      oneOf('sense', 'antisense'),
      'A relative reference to a DNA strand based on gene orientation.'
    ),
    referenceSeqId: one(CodeableConcept, 'Reference identifier.'),
    referenceSeqPointer: one(
      Reference,
      'A pointer to another MolecularSequence entity as reference sequence. Refers to: MolecularSequence.'
    ),
    referenceSeqString: one(string, 'A string to represent reference sequence.'),
    strand: one(oneOf('watson', 'crick'), 'An absolute reference to a strand.'),
    windowStart: one(integer, 'Start position of the window on the reference sequence.'),
    windowEnd: one(integer, 'End position of the window on the reference sequence.'),
  })
);

/** Variant in sequence. */
export interface MolecularSequenceVariant extends BackboneElement {
  /** Start position of the variant on the reference sequence. */
  start?: number;
  /** The id and the extensions of start. */
  _start?: Element;
  /** End position of the variant on the reference sequence. */
  end?: number;
  /** The id and the extensions of end. */
  _end?: Element;
  /** Allele that was observed. */
  observedAllele?: string;
  /** The id and the extensions of observedAllele. */
  _observedAllele?: Element;
  /** Allele in the reference sequence. */
  referenceAllele?: string;
  /** The id and the extensions of referenceAllele. */
  _referenceAllele?: Element;
  /** Extended CIGAR string for aligning the sequence with reference bases. */
  cigar?: string;
  /** The id and the extensions of cigar. */
  _cigar?: Element;
  /** Pointer to observed variant information. Refers to: Observation. */
  variantPointer?: Reference;
}
/** Variant in sequence. */
export const MolecularSequenceVariant: FhirSchema<MolecularSequenceVariant> = backbone(
  'MolecularSequenceVariant',
  'Variant in sequence.',
  () => ({
    start: one(integer, 'Start position of the variant on the reference sequence.'),
    end: one(integer, 'End position of the variant on the reference sequence.'),
    observedAllele: one(string, 'Allele that was observed.'),
    referenceAllele: one(string, 'Allele in the reference sequence.'),
    cigar: one(string, 'Extended CIGAR string for aligning the sequence with reference bases.'),
    variantPointer: one(Reference, 'Pointer to observed variant information. Refers to: Observation.'),
  })
);

/** Receiver Operator Characteristic (ROC) Curve. */
export interface MolecularSequenceQualityRoc extends BackboneElement {
  /** Genotype quality score. */
  score?: number[];
  /** The id and the extensions of score. */
  _score?: (Element | null)[];
  /** Roc score true positive numbers. */
  numTP?: number[];
  /** The id and the extensions of numTP. */
  _numTP?: (Element | null)[];
  /** Roc score false positive numbers. */
  numFP?: number[];
  /** The id and the extensions of numFP. */
  _numFP?: (Element | null)[];
  /** Roc score false negative numbers. */
  numFN?: number[];
  /** The id and the extensions of numFN. */
  _numFN?: (Element | null)[];
  /** Precision of the GQ score. */
  precision?: number[];
  /** The id and the extensions of precision. */
  _precision?: (Element | null)[];
  /** Sensitivity of the GQ score. */
  sensitivity?: number[];
  /** The id and the extensions of sensitivity. */
  _sensitivity?: (Element | null)[];
  /** FScore of the GQ score. */
  fMeasure?: number[];
  /** The id and the extensions of fMeasure. */
  _fMeasure?: (Element | null)[];
}
/** Receiver Operator Characteristic (ROC) Curve. */
export const MolecularSequenceQualityRoc: FhirSchema<MolecularSequenceQualityRoc> = backbone(
  'MolecularSequenceQualityRoc',
  'Receiver Operator Characteristic (ROC) Curve.',
  () => ({
    score: many(integer, 'Genotype quality score.'),
    numTP: many(integer, 'Roc score true positive numbers.'),
    numFP: many(integer, 'Roc score false positive numbers.'),
    numFN: many(integer, 'Roc score false negative numbers.'),
    precision: many(decimal, 'Precision of the GQ score.'),
    sensitivity: many(decimal, 'Sensitivity of the GQ score.'),
    fMeasure: many(decimal, 'FScore of the GQ score.'),
  })
);

/** An set of value as quality of sequence. */
export interface MolecularSequenceQuality extends BackboneElement {
  /** INDEL / SNP / Undefined variant. */
  type: 'indel' | 'snp' | 'unknown';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Standard sequence for comparison. */
  standardSequence?: CodeableConcept;
  /** Start position of the sequence. */
  start?: number;
  /** The id and the extensions of start. */
  _start?: Element;
  /** End position of the sequence. */
  end?: number;
  /** The id and the extensions of end. */
  _end?: Element;
  /** Quality score for the comparison. */
  score?: Quantity;
  /** Method to get quality. */
  method?: CodeableConcept;
  /** True positives from the perspective of the truth data. */
  truthTP?: number;
  /** The id and the extensions of truthTP. */
  _truthTP?: Element;
  /** True positives from the perspective of the query data. */
  queryTP?: number;
  /** The id and the extensions of queryTP. */
  _queryTP?: Element;
  /** False negatives. */
  truthFN?: number;
  /** The id and the extensions of truthFN. */
  _truthFN?: Element;
  /** False positives. */
  queryFP?: number;
  /** The id and the extensions of queryFP. */
  _queryFP?: Element;
  /** False positives where the non-REF alleles in the Truth and Query Call Sets match. */
  gtFP?: number;
  /** The id and the extensions of gtFP. */
  _gtFP?: Element;
  /** Precision of comparison. */
  precision?: number;
  /** The id and the extensions of precision. */
  _precision?: Element;
  /** Recall of comparison. */
  recall?: number;
  /** The id and the extensions of recall. */
  _recall?: Element;
  /** F-score. */
  fScore?: number;
  /** The id and the extensions of fScore. */
  _fScore?: Element;
  /** Receiver Operator Characteristic (ROC) Curve. */
  roc?: MolecularSequenceQualityRoc;
}
/** An set of value as quality of sequence. */
export const MolecularSequenceQuality: FhirSchema<MolecularSequenceQuality> = backbone(
  'MolecularSequenceQuality',
  'An set of value as quality of sequence.',
  () => ({
    type: one(oneOf('indel', 'snp', 'unknown'), 'INDEL / SNP / Undefined variant.'),
    standardSequence: one(CodeableConcept, 'Standard sequence for comparison.'),
    start: one(integer, 'Start position of the sequence.'),
    end: one(integer, 'End position of the sequence.'),
    score: one(Quantity, 'Quality score for the comparison.'),
    method: one(CodeableConcept, 'Method to get quality.'),
    truthTP: one(decimal, 'True positives from the perspective of the truth data.'),
    queryTP: one(decimal, 'True positives from the perspective of the query data.'),
    truthFN: one(decimal, 'False negatives.'),
    queryFP: one(decimal, 'False positives.'),
    gtFP: one(decimal, 'False positives where the non-REF alleles in the Truth and Query Call Sets match.'),
    precision: one(decimal, 'Precision of comparison.'),
    recall: one(decimal, 'Recall of comparison.'),
    fScore: one(decimal, 'F-score.'),
    roc: one(MolecularSequenceQualityRoc, 'Receiver Operator Characteristic (ROC) Curve.'),
  }),
  { required: ['type'] }
);

/** External repository which contains detailed report related with observedSeq in this resource. */
export interface MolecularSequenceRepository extends BackboneElement {
  /** Click and see / RESTful API / Need login to see / RESTful API with authentication / Other ways to see resource. */
  type: 'directlink' | 'openapi' | 'login' | 'oauth' | 'other';
  /** The id and the extensions of type. */
  _type?: Element;
  /** URI of the repository. */
  url?: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** Repository's name. */
  name?: string;
  /** The id and the extensions of name. */
  _name?: Element;
  /** Id of the dataset that used to call for dataset in repository. */
  datasetId?: string;
  /** The id and the extensions of datasetId. */
  _datasetId?: Element;
  /** Id of the variantset that used to call for variantset in repository. */
  variantsetId?: string;
  /** The id and the extensions of variantsetId. */
  _variantsetId?: Element;
  /** Id of the read. */
  readsetId?: string;
  /** The id and the extensions of readsetId. */
  _readsetId?: Element;
}
/** External repository which contains detailed report related with observedSeq in this resource. */
export const MolecularSequenceRepository: FhirSchema<MolecularSequenceRepository> = backbone(
  'MolecularSequenceRepository',
  'External repository which contains detailed report related with observedSeq in this resource.',
  () => ({
    type: one(
      oneOf('directlink', 'openapi', 'login', 'oauth', 'other'),
      'Click and see / RESTful API / Need login to see / RESTful API with authentication / Other ways to see resource.'
    ),
    url: one(uri, 'URI of the repository.'),
    name: one(string, "Repository's name."),
    datasetId: one(string, 'Id of the dataset that used to call for dataset in repository.'),
    variantsetId: one(string, 'Id of the variantset that used to call for variantset in repository.'),
    readsetId: one(string, 'Id of the read.'),
  }),
  { required: ['type'] }
);

/** Structural variant outer. */
export interface MolecularSequenceStructureVariantOuter extends BackboneElement {
  /** Structural variant outer start. */
  start?: number;
  /** The id and the extensions of start. */
  _start?: Element;
  /** Structural variant outer end. */
  end?: number;
  /** The id and the extensions of end. */
  _end?: Element;
}
/** Structural variant outer. */
export const MolecularSequenceStructureVariantOuter: FhirSchema<MolecularSequenceStructureVariantOuter> =
  backbone('MolecularSequenceStructureVariantOuter', 'Structural variant outer.', () => ({
    start: one(integer, 'Structural variant outer start.'),
    end: one(integer, 'Structural variant outer end.'),
  }));

/** Structural variant inner. */
export interface MolecularSequenceStructureVariantInner extends BackboneElement {
  /** Structural variant inner start. */
  start?: number;
  /** The id and the extensions of start. */
  _start?: Element;
  /** Structural variant inner end. */
  end?: number;
  /** The id and the extensions of end. */
  _end?: Element;
}
/** Structural variant inner. */
export const MolecularSequenceStructureVariantInner: FhirSchema<MolecularSequenceStructureVariantInner> =
  backbone('MolecularSequenceStructureVariantInner', 'Structural variant inner.', () => ({
    start: one(integer, 'Structural variant inner start.'),
    end: one(integer, 'Structural variant inner end.'),
  }));

/** Structural variant. */
export interface MolecularSequenceStructureVariant extends BackboneElement {
  /** Structural variant change type. */
  variantType?: CodeableConcept;
  /** Does the structural variant have base pair resolution breakpoints? */
  exact?: boolean;
  /** The id and the extensions of exact. */
  _exact?: Element;
  /** Structural variant length. */
  length?: number;
  /** The id and the extensions of length. */
  _length?: Element;
  /** Structural variant outer. */
  outer?: MolecularSequenceStructureVariantOuter;
  /** Structural variant inner. */
  inner?: MolecularSequenceStructureVariantInner;
}
/** Structural variant. */
export const MolecularSequenceStructureVariant: FhirSchema<MolecularSequenceStructureVariant> = backbone(
  'MolecularSequenceStructureVariant',
  'Structural variant.',
  () => ({
    variantType: one(CodeableConcept, 'Structural variant change type.'),
    exact: one(boolean, 'Does the structural variant have base pair resolution breakpoints?'),
    length: one(integer, 'Structural variant length.'),
    outer: one(MolecularSequenceStructureVariantOuter, 'Structural variant outer.'),
    inner: one(MolecularSequenceStructureVariantInner, 'Structural variant inner.'),
  })
);

/** Raw data describing a biological sequence. */
export interface MolecularSequence extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MolecularSequence';
  /** Unique ID for this particular sequence. */
  identifier?: Identifier[];
  /** Amino Acid Sequence/ DNA Sequence / RNA Sequence. */
  type?: 'aa' | 'dna' | 'rna';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Base number of coordinate system (0 for 0-based numbering or coordinates, inclusive start, exclusive end, 1 for 1-based numbering, inclusive start, inclusive end). */
  coordinateSystem: number;
  /** The id and the extensions of coordinateSystem. */
  _coordinateSystem?: Element;
  /** Who and/or what this is about. Refers to: Patient. */
  patient?: Reference;
  /** Specimen used for sequencing. Refers to: Specimen. */
  specimen?: Reference;
  /** The method for sequencing. Refers to: Device. */
  device?: Reference;
  /** Who should be responsible for test result. Refers to: Organization. */
  performer?: Reference;
  /** The number of copies of the sequence of interest. */
  quantity?: Quantity;
  /** A sequence used as reference. */
  referenceSeq?: MolecularSequenceReferenceSeq;
  /** Variant in sequence. */
  variant?: MolecularSequenceVariant[];
  /** Sequence that was observed. */
  observedSeq?: string;
  /** The id and the extensions of observedSeq. */
  _observedSeq?: Element;
  /** An set of value as quality of sequence. */
  quality?: MolecularSequenceQuality[];
  /** Average number of reads representing a given nucleotide in the reconstructed sequence. */
  readCoverage?: number;
  /** The id and the extensions of readCoverage. */
  _readCoverage?: Element;
  /** External repository which contains detailed report related with observedSeq in this resource. */
  repository?: MolecularSequenceRepository[];
  /** Pointer to next atomic sequence. Refers to: MolecularSequence. */
  pointer?: Reference[];
  /** Structural variant. */
  structureVariant?: MolecularSequenceStructureVariant[];
}
/** Raw data describing a biological sequence. */
export const MolecularSequence: FhirSchema<MolecularSequence> = domainResource(
  'MolecularSequence',
  'Raw data describing a biological sequence.',
  () => ({
    identifier: many(Identifier, 'Unique ID for this particular sequence.'),
    type: one(oneOf('aa', 'dna', 'rna'), 'Amino Acid Sequence/ DNA Sequence / RNA Sequence.'),
    coordinateSystem: one(
      integer,
      'Base number of coordinate system (0 for 0-based numbering or coordinates, inclusive start, exclusive end, 1 for 1-based numbering, inclusive start, inclusive end).'
    ),
    patient: one(Reference, 'Who and/or what this is about. Refers to: Patient.'),
    specimen: one(Reference, 'Specimen used for sequencing. Refers to: Specimen.'),
    device: one(Reference, 'The method for sequencing. Refers to: Device.'),
    performer: one(Reference, 'Who should be responsible for test result. Refers to: Organization.'),
    quantity: one(Quantity, 'The number of copies of the sequence of interest.'),
    referenceSeq: one(MolecularSequenceReferenceSeq, 'A sequence used as reference.'),
    variant: many(MolecularSequenceVariant, 'Variant in sequence.'),
    observedSeq: one(string, 'Sequence that was observed.'),
    quality: many(MolecularSequenceQuality, 'An set of value as quality of sequence.'),
    readCoverage: one(
      integer,
      'Average number of reads representing a given nucleotide in the reconstructed sequence.'
    ),
    repository: many(
      MolecularSequenceRepository,
      'External repository which contains detailed report related with observedSeq in this resource.'
    ),
    pointer: many(Reference, 'Pointer to next atomic sequence. Refers to: MolecularSequence.'),
    structureVariant: many(MolecularSequenceStructureVariant, 'Structural variant.'),
  }),
  { required: ['coordinateSystem'] }
);
