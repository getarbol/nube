/**
 * An extension of a guide: what only one country asks for, written from what the clinic knows, a code or a
 * text.
 */
import type { Coding } from 'fhir/r4';

import type { Extension } from '../extension';
import type { ElementRule } from './rules';

/**
 * Makes an extension of a guide with its value: one of the codes the guide lists, a value of FHIR, or the
 * parts of one that has several, each by its name.
 */
export type GuideExtension<Value> = (value: Value) => Extension;
/** Makes an extension of a guide with a code of a longer list, and the name that list gives it. */
export type CodeExtension = (code: string, display?: string) => Extension;

/** A code with the system and the name that the guide gives it. */
const completeCoding = (rule: ElementRule | undefined, said: unknown, display?: string): Coding => {
  const { code, ...own } = typeof said === 'string' ? { code: said, display } : (said as Coding);
  const name = rule?.codes?.find(([known]) => known === code)?.[1] ?? own.display;
  const system = (rule?.parts?.system?.only as string | undefined) ?? (own as Coding).system;
  return { ...own, ...(system && { system }), code, ...(name && { display: name }) } as Coding;
};
const writeExtension = (rule: ElementRule, said: unknown, display?: string): Extension => {
  const { url: { only: url } = {}, extension, 'value[x]': taken, ...parts } = rule.parts ?? {};
  const inner = Object.entries(extension?.slices ?? {});
  if (inner.length > 0) {
    const byName = said as Record<string, unknown>;
    const written = inner.flatMap(([name, part]) =>
      [byName[name] ?? []].flat().map((one) => writeExtension(part, one)),
    );
    return { url: url as string, extension: written };
  }
  const field = `value${taken?.types?.[0] ?? 'String'}`;
  const held = parts[field];
  if (field === 'valueCodeableConcept') {
    const rules = { ...held?.parts?.coding, ...(held?.codes && { codes: held.codes }) };
    return { url: url as string, valueCodeableConcept: { coding: [completeCoding(rules, said, display)] } };
  }
  return {
    url: url as string,
    [field]: field === 'valueCoding' ? completeCoding(held, said, display) : said,
  };
};

/**
 * An extension as a guide asks for it, out of its rule. The guides that Nube has are made of it, and so is
 * one of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md#what-only-one-country-asks-for)
 */
export const defineExtension =
  (
    /** What the guide asks for. */
    rule: ElementRule,
  ): ((value: unknown, display?: string) => Extension) =>
  (said, display) =>
    writeExtension(rule, said, display);
