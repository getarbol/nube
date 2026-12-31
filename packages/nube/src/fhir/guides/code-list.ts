/** A short list of codes that a guide has whole, such as Colombia's `EntornoAtencion`. */
import { Type } from 'typebox';
import type { TEnum } from 'typebox';

import { named } from '../../core/schemas/named';
import type { Codes } from './rules';

/** A code of a list, as FHIR writes it. */
export interface ListedCoding<Code extends string> {
  /** The address of its list. */
  system: string;
  /** The code. */
  code: Code;
  /** The name that the guide gives it. */
  display: string;
}

/** One list of codes, each with the name that its guide gives it. */
export interface CodeList<Code extends string> {
  /** Its address, which a coding has in `system`. */
  readonly system: string;
  /** The schema of one of its codes, for an input, an answer or a column. */
  readonly Code: TEnum<Code[]>;
  /** The name of each code, for a list that a person chooses from. */
  readonly names: ReadonlyMap<Code, string>;
  /** A code as FHIR writes it: `EntornoAtencion.coding('05')`. */
  readonly coding: (code: Code) => ListedCoding<Code>;
}

/** A list of a guide, by the name that the guide gives it. */
export const defineCodeList = <Code extends string>(
  $id: string,
  system: string,
  codes: Codes,
): CodeList<Code> => {
  const names = new Map(codes as readonly (readonly [Code, string])[]);
  const description = `A code of ${$id}: ${codes.map(([code, name]) => `\`${code}\` ${name}`).join(', ')}.`;
  return {
    system,
    Code: named(Type.Enum([...names.keys()], { $id: `${$id}Code`, description })),
    names,
    coding: (code) => ({ system, code, display: names.get(code) ?? '' }),
  };
};
