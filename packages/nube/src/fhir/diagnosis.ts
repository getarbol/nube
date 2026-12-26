/**
 * The rules of a diagnosis in ICD-10 (CIE-10), in the ICD-10-CM of the United States and in ICD-11 (CIE-11), in the shape a FHIR
 * `Condition` has in `code`. They say how a code is written, never the lists of codes: those belong to WHO and to each country,
 * change on their own dates and live in the service's database.
 */
import { Type } from 'typebox';
import type { Static, TString } from 'typebox';

import { ICD_10, ICD_10_CM, ICD_11 } from './code-systems';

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
 * An ICD-10-CM code, of the United States, named `Icd10CmCode`: three to seven characters with the point after the third, `E11.9`
 * or `S52.501A`. It says that the code is well written, not that it exists.
 */
export const Icd10CmCode = Type.String({
  $id: 'Icd10CmCode',
  pattern: '^[A-Z][0-9][0-9A-Z](?:\\.[0-9A-Z]{1,4})?$',
  description: 'An ICD-10-CM code, of the United States, with the point after its third character.',
  examples: ['E11.9', 'S52.501A'],
});
/** An ICD-10-CM code, of the United States. */
export type Icd10CmCode = Static<typeof Icd10CmCode>;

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

/** A code of one classification, as FHIR `Coding`: `name` is what people call the classification. */
const codingOf = <System extends string>($id: string, name: string, system: System, code: TString) =>
  Type.Object(
    {
      system: Type.Literal(system, { description: 'The classification it is of.' }),
      code,
      version: Type.Optional(
        Type.String({
          minLength: 1,
          maxLength: 100,
          description: 'The edition of the code system, as `2019` or `CO`.',
        })
      ),
      display: Type.Optional(
        Type.String({
          minLength: 1,
          maxLength: 1500,
          description: 'The name the code system gives the code.',
        })
      ),
      userSelected: Type.Optional(Type.Boolean({ description: 'Whether a person chose this very code.' })),
    },
    { $id, additionalProperties: false, description: `A code of ${name}, as FHIR \`Coding\`.` }
  );

/** A code of ICD-10 (CIE-10), shaped as FHIR `Coding` and named `Icd10Coding`. */
export const Icd10Coding = codingOf('Icd10Coding', 'ICD-10 (CIE-10)', ICD_10, Icd10Code);
/** A code of ICD-10 (CIE-10), shaped as FHIR `Coding`. */
export type Icd10Coding = Static<typeof Icd10Coding>;

/** A code of ICD-10-CM, of the United States, shaped as FHIR `Coding` and named `Icd10CmCoding`. */
export const Icd10CmCoding = codingOf(
  'Icd10CmCoding',
  'ICD-10-CM, of the United States',
  ICD_10_CM,
  Icd10CmCode
);
/** A code of ICD-10-CM, of the United States, shaped as FHIR `Coding`. */
export type Icd10CmCoding = Static<typeof Icd10CmCoding>;

/** A code of ICD-11 (CIE-11), shaped as FHIR `Coding` and named `Icd11Coding`. */
export const Icd11Coding = codingOf('Icd11Coding', 'ICD-11 (CIE-11)', ICD_11, Icd11Code);
/** A code of ICD-11 (CIE-11), shaped as FHIR `Coding`. */
export type Icd11Coding = Static<typeof Icd11Coding>;

/** What a person wrote, beside the codes that say it. */
const text = Type.Optional(
  Type.String({
    minLength: 1,
    maxLength: 4000,
    description: 'What it means, as a person wrote or read it.',
  })
);

/** Whether no two codes are of the same classification. */
const isOneOfEach = (coding: readonly { readonly system: string }[]): boolean =>
  new Set(coding.map(({ system }) => system)).size === coding.length;

/**
 * A diagnosis in ICD-10 (CIE-10), in ICD-10-CM, in ICD-11 (CIE-11) or in several of them, one code of each at most, shaped as the
 * FHIR `CodeableConcept` that a `Condition` has in `code`, and named `Diagnosis`.
 */
export const Diagnosis = Type.Object(
  {
    coding: Type.Refine(
      Type.Array(Type.Union([Icd10Coding, Icd10CmCoding, Icd11Coding]), {
        minItems: 1,
        maxItems: 3,
        description:
          'Its code in ICD-10, in ICD-10-CM, in ICD-11 or in several of them, one of each at most.',
      }),
      isOneOfEach,
      () => 'must have one code of each classification at most'
    ),
    text,
  },
  {
    $id: 'Diagnosis',
    additionalProperties: false,
    description: 'A diagnosis in ICD-10 (CIE-10), in ICD-10-CM, in ICD-11 (CIE-11) or in several of them.',
  }
);
/** A diagnosis in ICD-10 (CIE-10), in ICD-10-CM, in ICD-11 (CIE-11) or in several of them. */
export type Diagnosis = Static<typeof Diagnosis>;
