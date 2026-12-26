/** An extension of a guide, written from what the clinic knows: a code or a text. */
import type { Extension } from '../extension';
import type { ElementRule } from './profile';

/**
 * An extension of a guide with its value: `extensionOf(ExtensionPatientNationality, '170', 'Colombia')`, with
 * `ExtensionPatientNationality` of `@arbol-ai/nube/fhir/colombia`. A code takes the system the guide gives it, and its name when the
 * guide lists it.
 */
export const extensionOf = (
  /** The extension of the guide. */
  extension: ElementRule,
  /** Its code, or its text. */
  said: string,
  /** The name of the code, for one of a long list, such as the municipalities. */
  display?: string
): Extension => {
  const { url, ...parts } = extension.parts ?? {};
  const [field = 'valueString', rule] =
    Object.entries(parts).find(([name]) => /^value[A-Z]/u.test(name)) ?? [];
  const inner = field === 'valueCodeableConcept' ? rule?.parts?.['coding'] : rule;
  const codes = rule?.codes ?? inner?.codes ?? [];
  const name = codes.find(([code]) => code === said)?.[1] ?? display;
  const coding = {
    system: inner?.parts?.['system']?.only,
    code: said,
    ...(name === undefined ? {} : { display: name }),
  };
  const shapes: Record<string, unknown> = { valueCoding: coding, valueCodeableConcept: { coding: [coding] } };
  return { url: url?.only as string, [field]: shapes[field] ?? said };
};
