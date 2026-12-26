/** An extension of a guide: what only one country asks for, written from what the clinic knows, a code or a text. */
import type { Extension } from '../extension';
import type { ElementRule } from './profile';

/** An extension as a guide asks for it, such as `ExtensionPatientNationality`. */
export interface ExtensionProfile extends ElementRule {
  /**
   * The extension with its value: `ExtensionPatientNationality.write('170', 'Colombia')`. A code takes the system the guide gives it,
   * and its name when the guide lists it. The second is the name of a code of a long list, such as the municipalities.
   */
  readonly write: (said: string, display?: string) => Extension;
}

const writeExtension = (rule: ElementRule, said: string, display?: string): Extension => {
  const { url, ...parts } = rule.parts ?? {};
  const [field = 'valueString', held] =
    Object.entries(parts).find(([name]) => /^value[A-Z]/u.test(name)) ?? [];
  const inner = field === 'valueCodeableConcept' ? held?.parts?.['coding'] : held;
  const codes = held?.codes ?? inner?.codes ?? [];
  const name = codes.find(([code]) => code === said)?.[1] ?? display;
  const coding = {
    system: inner?.parts?.['system']?.only,
    code: said,
    ...(name === undefined ? {} : { display: name }),
  };
  const shapes: Record<string, unknown> = { valueCoding: coding, valueCodeableConcept: { coding: [coding] } };
  return { url: url?.only as string, [field]: shapes[field] ?? said };
};

/**
 * An extension as a guide asks for it, out of its rule. The guides that Nube has are made of it, and so is one of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md#what-only-one-country-asks-for)
 */
export const defineExtension = (
  /** What the guide asks for. */
  rule: ElementRule
): ExtensionProfile => ({ ...rule, write: (said, display) => writeExtension(rule, said, display) });
