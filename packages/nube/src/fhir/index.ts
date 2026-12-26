/**
 * `@arbol-ai/nube/fhir`: what services that keep health data publish alike, shaped as HL7 FHIR R4 writes it, so a value
 * goes into a FHIR resource and comes out of one as it is. It holds the forms of a coded value and the rules of a
 * diagnosis in ICD-10 (CIE-10) and ICD-11 (CIE-11), never the lists of codes: those belong to WHO and to each country, change
 * on their own dates and live in the service's database. Like `/schemas`, it needs no Worker runtime.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md)
 */
import { Type } from 'typebox';
import type { Static } from 'typebox';

/** ICD-10 (CIE-10) in a coding's `system`, for WHO's edition and for Colombia's. */
export const ICD_10 = 'http://hl7.org/fhir/sid/icd-10';
/** ICD-11 (CIE-11) for mortality and morbidity statistics in a coding's `system`, as WHO and HL7's registry name it. */
export const ICD_11 = 'http://id.who.int/icd/release/11/mms';
/** The same ICD-11 as Colombia's FHIR guide names it, which a document sent to the Ministry of Health carries. */
export const ICD_11_COLOMBIA = 'http://hl7.org/fhir/sid/icd-11';

/**
 * How WHO writes an ICD-11 code: a letter second, a number third, and never `O` or `I`, which read as `0` and `1`. A code that
 * stands alone never starts with `X`, the letter of the extensions that add a detail to one.
 */
const STEM = '[1-9A-HJ-NP-WYZ][A-HJ-NP-Z][0-9][0-9A-HJ-NP-Z](?:\\.[0-9A-HJ-NP-Z]{1,2})?';
const WITH_EXTENSIONS = `${STEM}(?:&X[A-HJ-NP-Z][0-9][0-9A-HJ-NP-Z]{1,3})*`;

/**
 * An ICD-10 (CIE-10) code, named `Icd10Code`: with WHO's point, `A09.0`, or as Colombia writes it, `A090` and `I10X`. It says
 * that the code is well written, not that it exists.
 */
export const Icd10Code = Type.String({
  $id: 'Icd10Code',
  pattern: '^[A-Z][0-9]{2}(?:\\.?[0-9]{1,2}|X)?$',
  description: 'An ICD-10 (CIE-10) code, with the point or as Colombia writes it, without one.',
  examples: ['A09.0', 'I10X'],
});
/** An ICD-10 (CIE-10) code. */
export type Icd10Code = Static<typeof Icd10Code>;

/**
 * An ICD-11 (CIE-11) code, named `Icd11Code`: one alone, `1A03.0`, or several that say one condition together, where `/` joins
 * codes and `&` adds an extension to the code before it, `DA63.Z/ME24.90`. It says that the code is well written, not that
 * it exists.
 */
export const Icd11Code = Type.String({
  $id: 'Icd11Code',
  maxLength: 256,
  pattern: `^${WITH_EXTENSIONS}(?:/${WITH_EXTENSIONS})*$`,
  description:
    'An ICD-11 (CIE-11) code, alone or combined with others: `/` joins codes and `&` adds an extension.',
  examples: ['1A03.0', 'DA63.Z/ME24.90'],
});
/** An ICD-11 (CIE-11) code, alone or combined with others. */
export type Icd11Code = Static<typeof Icd11Code>;

/** The fields every coding has beside its system and its code. */
const CodingDetails = {
  version: Type.Optional(
    Type.String({
      minLength: 1,
      maxLength: 100,
      description: 'The edition of the code system, as `2019` or `CO`.',
    })
  ),
  display: Type.Optional(
    Type.String({ minLength: 1, maxLength: 1500, description: 'The name the code system gives the code.' })
  ),
  userSelected: Type.Optional(Type.Boolean({ description: 'Whether a person chose this very code.' })),
};

/**
 * A code of any system, such as a procedure or a medicine, shaped as FHIR `Coding` and named `Coding`. Its `system` and its
 * `code` are required, where FHIR lets both out: a code says nothing without the system it belongs to.
 */
export const Coding = Type.Object(
  {
    system: Type.String({
      maxLength: 2048,
      pattern: '^\\S+$',
      description: 'The URI that names the code system.',
      examples: [ICD_10],
    }),
    code: Type.String({
      maxLength: 256,
      pattern: '^\\S+(?:\\s\\S+)*$',
      description: 'The code, as its system writes it.',
    }),
    ...CodingDetails,
  },
  {
    $id: 'Coding',
    additionalProperties: false,
    description: 'A code and the system it belongs to, as FHIR `Coding`.',
  }
);
/** A code of any system, shaped as FHIR `Coding`. */
export type Coding = Static<typeof Coding>;

/** A code of ICD-10 (CIE-10), shaped as FHIR `Coding` and named `Icd10Coding`. */
export const Icd10Coding = Type.Object(
  {
    system: Type.Literal(ICD_10, { description: 'ICD-10.' }),
    code: Icd10Code,
    ...CodingDetails,
  },
  {
    $id: 'Icd10Coding',
    additionalProperties: false,
    description: 'A code of ICD-10 (CIE-10), as FHIR `Coding`.',
  }
);
/** A code of ICD-10 (CIE-10), shaped as FHIR `Coding`. */
export type Icd10Coding = Static<typeof Icd10Coding>;

/** A code of ICD-11 (CIE-11), by either name of its system, shaped as FHIR `Coding` and named `Icd11Coding`. */
export const Icd11Coding = Type.Object(
  {
    system: Type.Union([Type.Literal(ICD_11), Type.Literal(ICD_11_COLOMBIA)], {
      description: 'ICD-11, as WHO names it or as Colombia’s guide does.',
    }),
    code: Icd11Code,
    ...CodingDetails,
  },
  {
    $id: 'Icd11Coding',
    additionalProperties: false,
    description: 'A code of ICD-11 (CIE-11), as FHIR `Coding`.',
  }
);
/** A code of ICD-11 (CIE-11), shaped as FHIR `Coding`. */
export type Icd11Coding = Static<typeof Icd11Coding>;

/** What a person wrote, beside the codes that say it. */
const text = Type.Optional(
  Type.String({ minLength: 1, maxLength: 4000, description: 'What it means, as a person wrote or read it.' })
);

/**
 * One meaning, by its codes in one system or several and by its text, shaped as FHIR `CodeableConcept` and named
 * `CodeableConcept`.
 */
export const CodeableConcept = Type.Object(
  {
    coding: Type.Optional(
      Type.Array(Coding, { maxItems: 20, description: 'The same meaning in each code system.' })
    ),
    text,
  },
  {
    $id: 'CodeableConcept',
    additionalProperties: false,
    description: 'One meaning, by its codes and in words, as FHIR `CodeableConcept`.',
  }
);
/** One meaning, by its codes and by its text, shaped as FHIR `CodeableConcept`. */
export type CodeableConcept = Static<typeof CodeableConcept>;

/** Whether no two codes are of the same classification, by whichever name. */
const isOneOfEach = (coding: readonly { readonly system: string }[]): boolean =>
  new Set(coding.map(({ system }) => system === ICD_10)).size === coding.length;

/**
 * A diagnosis in ICD-10 (CIE-10), in ICD-11 (CIE-11) or in both, one code of each at most, shaped as the FHIR
 * `CodeableConcept` that a `Condition` has in `code`, and named `Diagnosis`.
 */
export const Diagnosis = Type.Object(
  {
    coding: Type.Refine(
      Type.Array(Type.Union([Icd10Coding, Icd11Coding]), {
        minItems: 1,
        maxItems: 2,
        description: 'Its code in ICD-10, in ICD-11 or in both, one of each at most.',
      }),
      isOneOfEach,
      () => 'must have one code of each classification at most'
    ),
    text,
  },
  {
    $id: 'Diagnosis',
    additionalProperties: false,
    description: 'A diagnosis in ICD-10 (CIE-10), in ICD-11 (CIE-11) or in both.',
  }
);
/** A diagnosis in ICD-10 (CIE-10), in ICD-11 (CIE-11) or in both. */
export type Diagnosis = Static<typeof Diagnosis>;
