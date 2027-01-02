/** Writes a resource as a guide asks for it. Nothing is made up: what nobody said is noted as missing. */
import type { FhirResource } from 'fhir/r4';

import type { GuideNote, Written } from '../../core/schemas/writer';
import type { FhirSchema } from '../fhir-object';
import type { ResourceType } from '../resource';
import { agreement, DISAGREES, findSlice } from './agreement';
import { findResourceDateIssues } from './dates';
import { fixedList, fixedValue, withFixed, withNames } from './fixed';
import { findSchemaIssues, leftOut, missing, refused } from './issues';
import { fieldRules, isObject, requiredRule, sliceRules, withoutSlices, WORDING } from './rules';
import type { ElementRule, Fields, ProfileGuide, ProfileRules } from './rules';
import { guideSchema } from './schema';

/** The object a field is of, its rule and its place, as an RFC 6901 pointer. */
interface Owner {
  readonly rule: ElementRule;
  readonly said: Fields;
  readonly path: string;
}

const HL7 = 'http://hl7.org/fhir/';
const ABSENT = `${HL7}StructureDefinition/data-absent-reason`;
const NOTHING: Written<Fields> = { json: {}, notes: [] };

const isBlank = (said: unknown): boolean =>
  said === undefined || (typeof said === 'object' && said !== null && Object.keys(said).length === 0);
const withoutBlanks = (said: Fields): Fields =>
  Object.values(said).some(isBlank)
    ? Object.fromEntries(Object.entries(said).filter(([, held]) => !isBlank(held)))
    : said;
/** Whether nothing is said, or only why it is not known, as `readResource` marks what a source left blank. */
const isUnsaid = (said: unknown): boolean => {
  if (Array.isArray(said)) {
    return said.every(isUnsaid);
  }
  if (!isObject(said)) {
    return said === undefined;
  }
  const { extension = [] } = said;
  return (
    Object.keys(said).every((name) => name === 'extension') &&
    [extension].flat().every((one) => isObject(one) && one.url === ABSENT)
  );
};
/**
 * Whether a value goes whole or not at all: a code without its system, or an extension without its address,
 * says nothing.
 */
const isWhole = ({ only, codes, parts }: ElementRule): boolean =>
  [only, codes, parts?.system?.only, parts?.url?.only].some((fixed) => fixed !== undefined);

/** An object with each field as its rule asks. */
const writeFields = (rule: ElementRule, said: Fields, path: string): Written<Fields> => {
  const fields = fieldRules(rule).map(([name, part]) => writeField(name, part, { rule, said, path }));
  return {
    json: withoutBlanks(
      Object.fromEntries([said, ...fields.map(({ json }) => json)].flatMap(Object.entries<unknown>)),
    ),
    notes: fields.flatMap(({ notes }) => notes),
  };
};

/** What a rule makes of a field: the fields it changes, by name. */
const writeField = (name: string, part: ElementRule, owner: Owner): Written<Fields> => {
  if (name.endsWith('[x]')) {
    return writeChoice(name.replace('[x]', ''), part, owner);
  }
  if (part.max === 0) {
    return leaveOut([name, `_${name}`], part, owner);
  }
  if (name.startsWith('_')) {
    return writeExtensions(name, part, owner);
  }
  if (WORDING.has(name) && part.only !== undefined) {
    // An id is only for a guide that asks for one, or a resource that has it.
    const isAsked = name !== 'id' || part.min !== undefined || owner.said[name] !== undefined;
    return isAsked ? { json: { [name]: part.only }, notes: [] } : NOTHING;
  }
  const rule = name === 'system' ? requiredRule(part) : part;
  const { json, notes } = writeElement(rule, owner.said[name], `${owner.path}/${name}`);
  return { json: { [name]: json }, notes };
};

/** Fields the guide has no place for. */
const leaveOut = (
  names: readonly string[],
  { modifies }: ElementRule,
  { said, path }: Owner,
): Written<Fields> => {
  const held = names.filter((name) => Object.hasOwn(said, name));
  const changes = (name: string): boolean =>
    modifies === true && !name.startsWith('_') && !isUnsaid(said[name]) && said[name] !== false;
  return {
    json: Object.fromEntries(held.map((name) => [name, undefined])),
    notes: held.flatMap((name) => {
      const place = `${path}/${name}`;
      return changes(name) ? [refused(place), leftOut(place)] : [leftOut(place)];
    }),
  };
};

/**
 * The extensions of a primitive value: those of `gender` are in `_gender`, and only a value that is there
 * needs them.
 */
const writeExtensions = (name: string, part: ElementRule, owner: Owner): Written<Fields> => {
  const beside = name.slice(1);
  const rule = owner.rule.parts?.[beside];
  const written = rule ? writeField(beside, rule, owner).json : {};
  const held = owner.said[name];
  if (isBlank({ ...owner.said, ...written }[beside]) && isBlank(held)) {
    return NOTHING;
  }
  const { json, notes } = writeFields(part, isObject(held) ? held : {}, `${owner.path}/${name}`);
  return { json: { [name]: json }, notes };
};

/** The type a field of a choice has, `DateTime` of `onsetDateTime`, or `undefined` for any other field. */
const choiceType = (field: string, start: string): string | undefined => {
  const from = start.length + (field.startsWith('_') ? 1 : 0);
  return field.startsWith(start, from - start.length) && /^[A-Z]/v.test(field.slice(from))
    ? field.slice(from)
    : undefined;
};
/** A choice, whose field has the name of its type: `onsetDateTime` is of `onset[x]`. */
const writeChoice = (start: string, rule: ElementRule, owner: Owner): Written<Fields> => {
  const { min = 0, max, types } = rule;
  const said = Object.keys(owner.said).filter((field) => choiceType(field, start) !== undefined);
  const isTaken = (field: string): boolean =>
    max !== 0 && types?.includes(choiceType(field, start) ?? '') !== false;
  const { json, notes } = leaveOut(
    said.filter((field) => !isTaken(field)),
    rule,
    owner,
  );
  const isMissing = min > 0 && !said.some((field) => !field.startsWith('_') && isTaken(field));
  const [type = '[x]', another] = types ?? [];
  const place = `${owner.path}/${start}${another ? '[x]' : type}`;
  return { json, notes: isMissing ? [...notes, missing(place)] : notes };
};

/** The value of a field, or its list. */
const writeElement = (rule: ElementRule, said: unknown, path: string): Written => {
  const { list, min = 0, modifies } = rule;
  if (isUnsaid(said)) {
    const unsaid = list && min > 0 ? writeList(rule, [], path) : writeUnsaid(rule, path);
    return isBlank(unsaid.json) ? { ...unsaid, json: said } : unsaid;
  }
  const written = list ? writeList(rule, [said].flat(), path) : writeOne(rule, said, path);
  if (!isBlank(written.json) || (!modifies && (list || min === 0))) {
    return written;
  }
  // It says another thing than the guide takes, and the guide's own value would be a lie.
  return { ...written, notes: [...written.notes, modifies ? refused(path) : missing(path)] };
};

/** An element that nobody said: what the guide fixes for it, unless it changes the meaning of the rest. */
const writeUnsaid = (rule: ElementRule, path: string): Written => {
  if (!rule.min || rule.list) {
    return { json: undefined, notes: [] };
  }
  const only = rule.modifies ? undefined : fixedValue(rule);
  return { json: only, notes: only === undefined ? [missing(path)] : [] };
};

/** One value, or nothing when the guide has no place for it. */
const writeOne = (rule: ElementRule, said: unknown, path: string): Written => {
  if (isWhole(rule) && agreement(rule, said) === DISAGREES) {
    return { json: undefined, notes: [leftOut(path)] };
  }
  const fixed = rule.only === undefined ? said : withFixed(said, rule.only);
  const named = rule.codes ? withNames(rule.codes, fixed) : fixed;
  return isObject(named) && rule.parts ? writeFields(rule, named, path) : { json: named, notes: [] };
};

/** A value of a list, and the kind it is of. */
interface WrittenValue extends Written {
  readonly kind: string;
}
const countKind = (kept: readonly WrittenValue[], kind: string): number =>
  kept.filter((one) => one.kind === kind && !isBlank(one.json)).length;

/** The values of a list, each as the kind it is of. A kind takes as many as the guide says. */
const writeValues = (rule: ElementRule, said: readonly unknown[], path: string): WrittenValue[] => {
  const slices = sliceRules(rule);
  const kept: WrittenValue[] = [];
  for (const [index, one] of said.entries()) {
    const free = slices.filter(([kind, { max = Infinity }]) => countKind(kept, kind) < max);
    const [kind = '', slice] = findSlice(free, one) ?? [];
    const place = `${path}/${index}`;
    const isRefused = !slice && slices.length > 0 && rule.closed;
    const written = isRefused
      ? { json: undefined, notes: [leftOut(place)] }
      : writeOne(slice ?? withoutSlices(rule), one, place);
    kept.push({ kind, ...written });
  }
  return kept;
};

/** What a list still lacks: the value that the guide leaves alone for it, or the note that asks for it. */
const fillRequired = (rule: ElementRule, kept: readonly WrittenValue[], path: string): Written[] => {
  const orAsk = (only: unknown, kind?: string): Written => ({
    json: only,
    notes: only === undefined ? [missing(path, kind && `must have ${kind}`)] : [],
  });
  const slices = sliceRules(rule).filter(([kind, { min = 0 }]) => countKind(kept, kind) < min);
  if (slices.length > 0) {
    return slices.map(([kind, slice]) => orAsk(fixedValue(slice), kind));
  }
  if (kept.filter(({ json }) => !isBlank(json)).length >= (rule.min ?? 0)) {
    return [];
  }
  const only = kept.length > 0 ? undefined : fixedList(rule);
  return (only ?? [undefined]).map((one) => orAsk(one));
};

const writeList = (rule: ElementRule, said: readonly unknown[], path: string): Written<unknown[]> => {
  const { max = Infinity } = rule;
  const kept = writeValues(rule, said, path);
  const written = kept.map(({ json }) => json).filter((one) => !isBlank(one));
  const lacked = fillRequired(rule, kept, path);
  return {
    json: [...written.slice(0, max), ...lacked.flatMap(({ json }) => (json === undefined ? [] : [json]))],
    notes: [
      ...[...kept, ...lacked].flatMap(({ notes }) => notes),
      ...written.slice(max).map((_one, index) => leftOut(`${path}/${max + index}`)),
    ],
  };
};

/** Says a value in the names of a guide, without the extensions that only its own service knows. */
export const translateToGuide = (
  { renames = {}, url }: Pick<ProfileRules, 'renames' | 'url'>,
  resource: FhirResource,
  at: string,
): Written => {
  const guide = url.slice(0, url.lastIndexOf('/') + 1);
  const guideName = (address: string): string => renames[address] ?? address;
  /** Whether a receiver knows an extension: HL7's, the guide's, and those inside another. */
  const isKnown = (extension: unknown): boolean => {
    const address = isObject(extension) ? extension.url : undefined;
    return (
      typeof address === 'string' &&
      (!address.includes(':') || [HL7, guide].some((start) => guideName(address).startsWith(start)))
    );
  };
  const translate = (said: unknown, path: string, name = ''): Written => {
    if (typeof said !== 'object' || said === null) {
      const isAddress = typeof said === 'string' && (name === 'system' || name === 'url');
      return { json: isAddress ? guideName(said) : said, notes: [] };
    }
    const parts = Object.entries(said).map(([field, held]: [string, unknown]): [string, Written] => {
      const place = `${path}/${field}`;
      const isRefused = name === 'extension' && Array.isArray(said) && !isKnown(held);
      return [
        field,
        isRefused
          ? { json: undefined, notes: [leftOut(place)] }
          : translate(held, place, Array.isArray(said) ? '' : field),
      ];
    });
    const fields = parts.map(([field, { json }]) => [field, json] as const);
    return {
      json: Array.isArray(said)
        ? fields.flatMap(([, json]) => (json === undefined ? [] : [json]))
        : withoutBlanks(Object.fromEntries(fields)),
      notes: parts.flatMap(([, { notes }]) => notes),
    };
  };
  return translate(resource, at);
};

/**
 * A resource by the rules of a profile, with the notes of all that did not go as it was said. `now` is the
 * moment of the document that it goes in. One alone has none, so it reads the same however old it is.
 */
export const applyProfile = <R extends FhirResource>(
  profile: ProfileGuide,
  resource: R,
  at = '',
  now?: Temporal.Instant,
): Written<R> => {
  const { resourceType, url } = profile;
  const words = translateToGuide(profile, resource, at);
  const { json, notes } = writeFields(profile, words.json as Fields, at);
  const { id, ...fields } = json;
  return {
    json: {
      resourceType,
      ...(id === undefined ? {} : { id }),
      ...fields,
      meta: { profile: [url] },
    } as unknown as R,
    notes: [...words.notes, ...notes, ...findResourceDateIssues(profile, resource, at, now)],
  };
};
/** The same, with what FHIR itself does not take of it. */
export const writeChecked = (
  profile: ProfileGuide,
  resource: FhirResource,
  at = '',
  now?: Temporal.Instant,
): Written<FhirResource> => {
  const { json, notes } = applyProfile(profile, resource, at, now);
  const issues: GuideNote[] = findSchemaIssues(profile.schema, resource, at);
  return { json, notes: [...issues, ...notes] };
};

/**
 * A resource as a guide asks for it, out of its rules: a schema as `Patient` is, whose JSON has what the
 * guide fixes. The guides that Nube has are made of it, and so is one of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const defineProfile = <R extends FhirResource>(
  /** The resource it is about, such as `Patient`. */
  resource: FhirSchema<R>,
  /** What the guide asks of it. */
  rules: ProfileRules,
): FhirSchema<R> => {
  const { $id: resourceType } = resource as unknown as { $id: ResourceType };
  const guide: ProfileGuide = { ...rules, resourceType, schema: resource };
  return guideSchema(resource, rules, (said: R) => writeChecked(guide, said), guide);
};
