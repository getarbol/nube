/** How well what was said agrees with what a guide asks for: which of its rules a value is of. */
import { fieldRules, isObject, listKinds, WORDING } from './rules';
import type { Codes, ElementRule, Fields, Named } from './rules';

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
const listCodes = (said: unknown): unknown[] => {
  if (!isObject(said)) {
    return [said];
  }
  return Array.isArray(said.coding) ? said.coding.flatMap(listCodes) : [said.code];
};
const hasCode = (codes: Codes, said: unknown): boolean =>
  listCodes(said).some((code) => codes.some(([known]) => known === code));

/** What a value that says another thing agrees with a rule. */
export const DISAGREES = -1;

/** How much of what a rule fixes a value says too, or -1 when it says another thing. */
export const agreement = (rule: ElementRule, said: unknown): number => {
  const { only, codes } = rule;
  if ((only !== undefined && !holds(said, only)) || (codes && !hasCode(codes, said))) {
    return DISAGREES;
  }
  const fields = isObject(said)
    ? fieldRules(rule).map(([name, part]) => fieldAgreement(name, part, said))
    : [];
  const agreed = [only === undefined ? 0 : 1, codes ? 1 : 0, ...fields];
  return fields.includes(DISAGREES) ? DISAGREES : agreed.reduce((sum, one) => sum + one, 0);
};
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
  const kinds = listKinds(rule);
  const agreed = [said].flat().map((one) => Math.max(...kinds.map((kind) => agreement(kind, one))));
  const takesOthers = agreed.length === 0 || (rule.slices !== undefined && !rule.closed);
  return Math.max(...agreed, takesOthers ? 0 : DISAGREES);
};
/** The kinds a value says most of, none that it contradicts, and how much it says. */
export const findClosest = <Kind extends ElementRule>(
  kinds: readonly Kind[],
  said: unknown,
): { readonly best: readonly Kind[]; readonly most: number } => {
  const scores = kinds.map((kind) => agreement(kind, said));
  const most = Math.max(DISAGREES, ...scores);
  return { most, best: most === DISAGREES ? [] : kinds.filter((_, index) => scores[index] === most) };
};
/** The kind of a list that a value is of. */
export const findSlice = (slices: readonly Named[], said: unknown): Named | undefined => {
  const [slice] = findClosest(
    slices.map(([, rule]) => rule),
    said,
  ).best;
  return slices.find(([, rule]) => rule === slice);
};
