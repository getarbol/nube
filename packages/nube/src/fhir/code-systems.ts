/**
 * The code systems of health data, by the address each has in a coding's `system`. HL7 fixes them, and two systems that name one
 * list alike understand each other's codes. The lists themselves live in the service's database.
 */

/** ICD-10 (CIE-10): the diagnoses of WHO, and of Colombia. */
export const ICD_10 = 'http://hl7.org/fhir/sid/icd-10';
/** ICD-10-CM: the diagnoses of the United States. */
export const ICD_10_CM = 'http://hl7.org/fhir/sid/icd-10-cm';
/** ICD-11 (CIE-11) for mortality and morbidity statistics, as WHO and HL7's registry name it. */
export const ICD_11 = 'http://id.who.int/icd/release/11/mms';
/** SNOMED CT: clinical terms of every kind. */
export const SNOMED_CT = 'http://snomed.info/sct';
/** LOINC: laboratory tests, measurements and kinds of document. */
export const LOINC = 'http://loinc.org';
/** UCUM: the units of a `Quantity`, such as `mg/dL` or `mm[Hg]`. */
export const UCUM = 'http://unitsofmeasure.org';

/** CUPS: the procedures and services of Colombia. */
export const CUPS = 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS';
/** CUM: the medicines of Colombia. */
export const CUMS = 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS';

/** CPT: the procedures and services of the United States. */
export const CPT = 'http://www.ama-assn.org/go/cpt';
/** ICD-10-PCS: the procedures of a hospital stay in the United States. */
export const ICD_10_PCS = 'http://www.cms.gov/Medicare/Coding/ICD10';
/** RxNorm: the medicines of the United States, by what they contain. */
export const RXNORM = 'http://www.nlm.nih.gov/research/umls/rxnorm';
/** NDC: the medicines of the United States, by package. */
export const NDC = 'http://hl7.org/fhir/sid/ndc';
/** CVX: the vaccines of the United States. */
export const CVX = 'http://hl7.org/fhir/sid/cvx';

/** HL7's kinds of identifier, such as `SS` or `DL`. */
export const IDENTIFIER_TYPES = 'http://terminology.hl7.org/CodeSystem/v2-0203';
