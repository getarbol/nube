/** A diagnosis: the `code` of a FHIR `Condition`, in ICD-10 (CIE-10), ICD-10-CM and ICD-11 (CIE-11). */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { named } from '../core/schemas/named';
import { Icd10, Icd10Cm, Icd11 } from './code-systems';

/** Whether no two codes are of the same classification. */
const isOneOfEach = (coding: readonly { readonly system: string }[]): boolean =>
  new Set(coding.map(({ system }) => system)).size === coding.length;

/** Apart, so a bundler leaves out the three systems where nobody uses `Diagnosis`. */
const diagnosisCoding = () => Type.Union([Icd10.Coding, Icd10Cm.Coding, Icd11.Coding]);

/**
 * A diagnosis, with one code of each classification at most: `{ coding: [Icd10.coding('A09.0'),
 * Icd11.coding('1A03.0')], text: 'Acute diarrhea' }`.
 */
export const Diagnosis = named(
  Type.Object(
    {
      coding: Type.Refine(
        Type.Array(diagnosisCoding(), {
          minItems: 1,
          maxItems: 3,
          description: 'Its code in one classification or in several, one of each at most.',
        }),
        isOneOfEach,
        () => 'must have one code of each classification at most',
      ),
      text: Type.Optional(
        Type.String({
          minLength: 1,
          maxLength: 4000,
          description: 'What it means, as a person wrote or read it.',
        }),
      ),
    },
    {
      $id: 'Diagnosis',
      additionalProperties: false,
      description: 'A diagnosis in ICD-10 (CIE-10), in ICD-10-CM, in ICD-11 (CIE-11) or in several of them.',
    },
  ),
);
/** A diagnosis in ICD-10 (CIE-10), in ICD-10-CM, in ICD-11 (CIE-11) or in several of them. */
export type Diagnosis = Static<typeof Diagnosis>;
