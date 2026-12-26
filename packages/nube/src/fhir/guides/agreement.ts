/** How well what was said agrees with what a guide asks for: which of its rules a value is of. */
import type { Resource as AnyResource } from '../r4/index';
import { isObject, kindsOf, partsOf, WORDING } from './rules';
import type { Codes, ElementRule, Fields, Named, ProfileRules } from './rules';

/** Whether a value has all that a guide fixes for it, but for how it words it. */
export const holds = (said: unknown, only: unknown): boolean => {
  if (Array.isArray(only)) {
    return Array.isArray(said) && only.every((one) => said.some((other) => holds(other, one)));
  }
  return isObject(only)
    ? isObject(said) &&
        Object.entries(only).every(([name, one]) => WORDING.has(name) || holds(said[name], one))
    : said === only;
};
/** The codes a value says: its own, that of a `Coding`, or those of a `CodeableConcept`. */
const codesIn = (said: unknown): unknown[] => {
  if (!isObject(said)) {
    return [said];
  }
  return Array.isArray(said['coding']) ? said['coding'].flatMap(codesIn) : [said['code']];
};
const hasCode = (codes: Codes, said: unknown): boolean =>
  codesIn(said).some((code) => codes.some(([known]) => known === code));

/** What a value that says another thing agrees with a rule. */
export const DISAGREES = -1;
/** The sum of how much some values agree, or -1 when one disagrees. */
const together = (agreed: readonly number[]): number =>
  agreed.includes(DISAGREES) ? DISAGREES : agreed.reduce((sum, one) => sum + one, 0);

const agreedWhen = (isSaid: boolean): number => (isSaid ? 1 : DISAGREES);

/** How much of what a rule fixes a value says too, or -1 when it says another thing. */
export const agreement = (rule: ElementRule, said: unknown): number =>
  together([
    rule.only === undefined ? 0 : agreedWhen(holds(said, rule.only)),
    rule.codes ? agreedWhen(hasCode(rule.codes, said)) : 0,
    ...(isObject(said) ? partsOf(rule).map(([name, part]) => fieldAgreement(name, part, said)) : []),
  ]);
/** The same of a field of a value. */
const fieldAgreement = (name: string, part: ElementRule, said: Fields): number => {
  const held = said[name];
  if (held === undefined) {
    // Nobody knows whose a code without its system is, and an extension is known by its address.
    const isUnknown = part.only !== undefined && part.min !== undefined;
    return isUnknown && (name === 'url' || (name === 'system' && 'code' in said)) ? DISAGREES : 0;
  }
  if (part.max === 0 || WORDING.has(name)) {
    return 0;
  }
  return part.list ? listAgreement(part, held) : agreement(part, held);
};
/** The same of a list, which agrees when one of its values does. */
const listAgreement = (rule: ElementRule, said: unknown): number => {
  const kinds = kindsOf(rule);
  const agreed = [said].flat().map((one) => Math.max(...kinds.map((kind) => agreement(kind, one))));
  const takesOthers = agreed.length === 0 || (rule.slices !== undefined && !rule.closed);
  return Math.max(...agreed, takesOthers ? 0 : DISAGREES);
};
/** How much of what a profile fixes a resource says too, or -1 when it says another thing. */
export const agreementWith = ({ parts }: ProfileRules, resource: AnyResource): number =>
  agreement({ parts }, resource);

/** Those a value says most of, and none that it contradicts. */
export const bestOf = <Kind>(kinds: readonly Kind[], agreed: (kind: Kind) => number): Kind[] => {
  const scores = kinds.map(agreed);
  const most = Math.max(...scores);
  return most === DISAGREES ? [] : kinds.filter((_, index) => scores[index] === most);
};
/** The kind of a list that a value is of. */
export const sliceFor = (slices: readonly Named[], said: unknown): Named | undefined =>
  bestOf(slices, ([, slice]) => agreement(slice, said))[0];
