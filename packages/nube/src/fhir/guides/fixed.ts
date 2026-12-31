/** What a guide fixes: the one value it leaves for an element, and the names it gives its codes. */
import { holds } from './agreement';
import { isObject, partsOf, slicesOf } from './rules';
import type { Codes, ElementRule } from './rules';

/** The fields that say whose a code is, what it is called and what is pointed to. */
const NAMING = new Set(['system', 'display', 'reference']);
/** Those that are the whole of what holds them. */
const HOLDERS = new Set(['coding', 'reference']);

/**
 * The value of an element for which a guide leaves one alone, such as the type of a document, and `undefined`
 * otherwise.
 */
export const fixedValue = (rule: ElementRule): unknown => {
  const { only, parts } = rule;
  if (only !== undefined) {
    return only;
  }
  // A code goes with its system and its name, also when the guide only says which they are.
  const asked = partsOf(rule).filter(
    ([name, { min, only: one }]) => min || name === 'coding' || (NAMING.has(name) && one !== undefined),
  );
  // A section is what it holds, and not its title.
  if (parts?.['entry'] || asked.every(([name, { min }]) => !min && !HOLDERS.has(name))) {
    return undefined;
  }
  const fields = asked.map(([name, part]) => [name, part.list ? fixedList(part) : fixedValue(part)] as const);
  return fields.some(([, fixed]) => fixed === undefined) ? undefined : Object.fromEntries(fields);
};
/** The same of a list: a value of each kind it must have. */
export const fixedList = (rule: ElementRule): unknown[] | undefined => {
  const asked = slicesOf(rule).flatMap(([, slice]) => (slice.min ? [slice] : []));
  const fixed = (asked.length > 0 ? asked : [rule]).map(fixedValue);
  return fixed.includes(undefined) ? undefined : fixed;
};

/** A value with what a guide fixes for it, in the guide's words. */
export const withFixed = (said: unknown, only: unknown): unknown => {
  if (Array.isArray(only) && Array.isArray(said)) {
    return said.map((one) => withFixed(one, only.find((other) => holds(one, other)) ?? {}));
  }
  if (!isObject(only) || !isObject(said)) {
    return only;
  }
  const fixed = Object.entries(only).map(([name, one]) => [name, withFixed(said[name], one)]);
  return { ...said, ...Object.fromEntries(fixed) };
};
/** A value with the names a guide gives its codes. */
export const withNames = (codes: Codes, said: unknown): unknown => {
  if (!isObject(said)) {
    return said;
  }
  if (Array.isArray(said['coding'])) {
    return { ...said, coding: said['coding'].map((one) => withNames(codes, one)) };
  }
  const known = codes.find(([code]) => code === said['code']);
  // A `Quantity` has a code too, that of its unit, and no name for it.
  return known && !('value' in said) ? { ...said, display: known[1] } : said;
};
