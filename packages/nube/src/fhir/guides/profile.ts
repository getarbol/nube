/** Writes a resource as a guide asks for it. Nothing is made up: what nobody said is in `missing`. */
import type { FhirResource, Observation } from 'fhir/r4';

import { agreement, DISAGREES, sliceFor } from './agreement';
import { fixedList, fixedValue, withFixed, withNames } from './fixed';
import { anyKindOf, isObject, partsOf, requiredRule, slicesOf, WORDING } from './rules';
import type { ElementRule, Fields, ProfileRules } from './rules';
import { pathsOf, when } from './step';
import type { Step } from './step';

/** A resource, or a whole document, as `write` gives it. */
export interface Written<R extends FhirResource> {
  /**
   * The resource as the guide asks for it, but for what is missing. A document is a `Bundle`: send it when
   * `missing` is empty.
   */
  resource: R;
  /**
   * What the guide asks for and nobody said, or said in a way it does not take: `Patient.birthDate`,
   * `Composition.section:sectionAllergies`.
   */
  missing: string[];
  /**
   * What was said and the guide has no place for: `Patient.telecom`, or a whole resource of a document. It is
   * not in the answer.
   */
  leftOut: string[];
}

/**
 * A resource as a guide asks for it, such as `PatientRDA`. Each guide has its own entry:
 * `@arbol-ai/nube/fhir/colombia`.
 */
export interface Profile<R extends FhirResource = FhirResource> extends ProfileRules<R> {
  /** The resource as the guide asks for it: `PatientRDA.write(patient)`. The one given is not changed. */
  readonly write: (resource: R) => Written<R>;
}

/** The object a field is of, its rule and its place. */
interface Owner {
  readonly rule: ElementRule;
  readonly said: Fields;
  readonly path: string;
}

const HL7 = 'http://hl7.org/fhir/';
const ABSENT = `${HL7}StructureDefinition/data-absent-reason`;
const NOTHING: Step<Fields> = { said: {}, notes: [] };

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
const writeFields = (rule: ElementRule, said: Fields, path: string): Step<Fields> => {
  const fields = partsOf(rule).map(([name, part]) => writeField(name, part, { rule, said, path }));
  return {
    said: withoutBlanks(
      Object.fromEntries([said, ...fields.map((field) => field.said)].flatMap(Object.entries<unknown>)),
    ),
    notes: fields.flatMap(({ notes }) => notes),
  };
};

/** What a rule makes of a field: the fields it changes, by name. */
const writeField = (name: string, part: ElementRule, owner: Owner): Step<Fields> => {
  if (name.endsWith('[x]')) {
    return writeChoice(name.replace('[x]', ''), part, owner);
  }
  if (part.max === 0) {
    return leaveOut([name, `_${name}`], part, owner);
  }
  if (name.startsWith('_')) {
    return writeBeside(name, part, owner);
  }
  if (WORDING.has(name) && part.only !== undefined) {
    // An id is only for a guide that asks for one, or a resource that has it.
    const isAsked = name !== 'id' || part.min !== undefined || owner.said[name] !== undefined;
    return isAsked ? { said: { [name]: part.only }, notes: [] } : NOTHING;
  }
  const rule = name === 'system' ? requiredRule(part) : part;
  const { said, notes } = writeElement(rule, owner.said[name], `${owner.path}.${name}`);
  return { said: { [name]: said }, notes };
};

/** Fields the guide has no place for. */
const leaveOut = (
  names: readonly string[],
  { modifies }: ElementRule,
  { said, path }: Owner,
): Step<Fields> => {
  const held = names.filter((name) => Object.hasOwn(said, name));
  const changes = (name: string): boolean =>
    modifies === true && !name.startsWith('_') && !isUnsaid(said[name]) && said[name] !== false;
  return {
    said: Object.fromEntries(held.map((name) => [name, undefined])),
    notes: held.flatMap((name) => [
      ...when(changes(name), ['changed', `${path}.${name}`]),
      ['leftOut', `${path}.${name}`] as const,
    ]),
  };
};

/**
 * The extensions of a primitive value: those of `gender` are in `_gender`, and only a value that is there
 * needs them.
 */
const writeBeside = (name: string, part: ElementRule, owner: Owner): Step<Fields> => {
  const beside = name.slice(1);
  const rule = owner.rule.parts?.[beside];
  const written = rule ? writeField(beside, rule, owner).said : {};
  const held = owner.said[name];
  if (isBlank({ ...owner.said, ...written }[beside]) && isBlank(held)) {
    return NOTHING;
  }
  const { said, notes } = writeFields(part, isObject(held) ? held : {}, `${owner.path}.${beside}`);
  return { said: { [name]: said }, notes };
};

/** The type a field of a choice has, `DateTime` of `onsetDateTime`, or `undefined` for any other field. */
const typeOf = (field: string, start: string): string | undefined => {
  const from = start.length + (field.startsWith('_') ? 1 : 0);
  return field.startsWith(start, from - start.length) && /^[A-Z]/v.test(field.slice(from))
    ? field.slice(from)
    : undefined;
};
/** A choice, whose field has the name of its type: `onsetDateTime` is of `onset[x]`. */
const writeChoice = (start: string, rule: ElementRule, owner: Owner): Step<Fields> => {
  const { min = 0, max, types } = rule;
  const said = Object.keys(owner.said).filter((field) => typeOf(field, start) !== undefined);
  const isTaken = (field: string): boolean =>
    max !== 0 && types?.includes(typeOf(field, start) ?? '') !== false;
  const refused = leaveOut(
    said.filter((field) => !isTaken(field)),
    rule,
    owner,
  );
  const isMissing = min > 0 && !said.some((field) => !field.startsWith('_') && isTaken(field));
  return {
    ...refused,
    notes: [...refused.notes, ...when(isMissing, ['missing', `${owner.path}.${start}[x]`])],
  };
};

/** The value of a field, or its list. */
const writeElement = (rule: ElementRule, said: unknown, path: string): Step => {
  const { list, min = 0, modifies } = rule;
  if (isUnsaid(said)) {
    const unsaid = list && min > 0 ? writeList(rule, [], path) : writeUnsaid(rule, path);
    return isBlank(unsaid.said) ? { ...unsaid, said } : unsaid;
  }
  const written = list ? writeList(rule, [said].flat(), path) : writeOne(rule, said, path);
  if (!isBlank(written.said)) {
    return written;
  }
  // It says another thing than the guide takes, and the guide's own value would be a lie.
  const lost = modifies ? when(true, ['changed', path]) : when(min > 0 && !list, ['missing', path]);
  return { ...written, notes: [...written.notes, ...lost] };
};

/** An element that nobody said: what the guide fixes for it, unless it changes the meaning of the rest. */
const writeUnsaid = (rule: ElementRule, path: string): Step => {
  if (!rule.min || rule.list) {
    return { said: undefined, notes: [] };
  }
  const only = rule.modifies ? undefined : fixedValue(rule);
  return { said: only, notes: when(only === undefined, ['missing', path]) };
};

/** One value, or nothing when the guide has no place for it. */
const writeOne = (rule: ElementRule, said: unknown, path: string): Step => {
  if (isWhole(rule) && agreement(rule, said) === DISAGREES) {
    return { said: undefined, notes: [['leftOut', path]] };
  }
  const fixed = rule.only === undefined ? said : withFixed(said, rule.only);
  const named = rule.codes ? withNames(rule.codes, fixed) : fixed;
  return isObject(named) && rule.parts ? writeFields(rule, named, path) : { said: named, notes: [] };
};

/** A value of a list, and the kind it is of. */
interface Kept extends Step {
  readonly kind: string;
}
const countOf = (kept: readonly Kept[], kind: string): number =>
  kept.filter((one) => one.kind === kind && !isBlank(one.said)).length;

/** The values of a list, each as the kind it is of. A kind takes as many as the guide says. */
const keptOf = (rule: ElementRule, said: readonly unknown[], path: string): Kept[] => {
  const slices = slicesOf(rule);
  const kept: Kept[] = [];
  for (const [index, one] of said.entries()) {
    const free = slices.filter(([kind, { max = Infinity }]) => countOf(kept, kind) < max);
    const [kind = '', slice] = sliceFor(free, one) ?? [];
    const place = slice ? `${path}:${kind}` : `${path}[${index}]`;
    const isRefused = !slice && slices.length > 0 && rule.closed;
    const written: Step = isRefused
      ? { said: undefined, notes: [['leftOut', place]] }
      : writeOne(slice ?? anyKindOf(rule), one, place);
    kept.push({ kind, ...written });
  }
  return kept;
};

/** What a list still lacks, by its place: with its value when the guide leaves one alone. */
const lackedBy = (
  rule: ElementRule,
  kept: readonly Kept[],
  path: string,
): [path: string, only: unknown][] => {
  const slices = slicesOf(rule).filter(([kind, { min = 0 }]) => countOf(kept, kind) < min);
  if (slices.length > 0) {
    return slices.map(([kind, slice]) => [`${path}:${kind}`, fixedValue(slice)]);
  }
  if (kept.filter(({ said }) => !isBlank(said)).length >= (rule.min ?? 0)) {
    return [];
  }
  const only = kept.length > 0 ? undefined : fixedList(rule);
  return (only ?? [undefined]).map((one) => [path, one]);
};

const writeList = (rule: ElementRule, said: readonly unknown[], path: string): Step<unknown[]> => {
  const { max = Infinity } = rule;
  const kept = keptOf(rule, said, path);
  const written = kept.map((one) => one.said).filter((one) => !isBlank(one));
  const lacked = lackedBy(rule, kept, path);
  return {
    said: [...written.slice(0, max), ...lacked.map(([, only]) => only).filter((only) => only !== undefined)],
    notes: [
      ...kept.flatMap(({ notes }) => notes),
      ...lacked.flatMap(([place, only]) => when(only === undefined, ['missing', place])),
      ...written.slice(max).map((_one, index) => ['leftOut', `${path}[${max + index}]`] as const),
    ],
  };
};

/** Says a resource in the names of a guide, without the extensions that only its own service knows. */
export const inWordsOf = (
  { renames = {}, url }: ProfileRules,
  resource: FhirResource,
  path: string,
): Step => {
  const guide = url.slice(0, url.lastIndexOf('/') + 1);
  const nameOf = (address: string): string => renames[address] ?? address;
  /** Whether a receiver knows an extension: HL7's, the guide's, and those inside another. */
  const isKnown = (extension: unknown): boolean => {
    const address = isObject(extension) ? extension.url : undefined;
    return (
      typeof address === 'string' &&
      (!address.includes(':') || [HL7, guide].some((start) => nameOf(address).startsWith(start)))
    );
  };
  const translate = (said: unknown, name = ''): unknown => {
    if (Array.isArray(said)) {
      return said.filter((one) => name !== 'extension' || isKnown(one)).map((one) => translate(one));
    }
    if (isObject(said)) {
      const fields = Object.keys(said).map((field) => [field, translate(said[field], field)] as const);
      return Object.fromEntries(fields.filter(([, held]) => !isBlank(held)));
    }
    return typeof said === 'string' && (name === 'system' || name === 'url') ? nameOf(said) : said;
  };
  /** Where the extensions are that only the service knows, from the value on. */
  const unknownIn = (said: unknown, name = ''): string[] => {
    if (Array.isArray(said)) {
      const unknown = said.flatMap((one, index) =>
        name === 'extension' && !isKnown(one) ? [`[${index}]`] : [],
      );
      const inside = said.flatMap((one, index) => unknownIn(one).map((place) => `[${index}]${place}`));
      return [...inside, ...unknown];
    }
    return isObject(said)
      ? Object.keys(said).flatMap((field) =>
          typeof said[field] === 'object'
            ? unknownIn(said[field], field).map((place) => `.${field}${place}`)
            : [],
        )
      : [];
  };
  return {
    said: translate(resource),
    notes: unknownIn(resource).map((place) => ['leftOut', `${path}${place}`]),
  };
};

/** A resource by the rules of a profile, with the notes of all that did not go as it was said. */
export const writeWith = <R extends FhirResource>(profile: ProfileRules<R>, resource: R): Step<R> => {
  const { resourceType, url } = profile;
  const words = inWordsOf(profile, resource, resourceType);
  const { said, notes } = writeFields(profile, words.said as Fields, resourceType);
  const { id, ...fields } = said;
  return {
    said: {
      resourceType,
      ...(id === undefined ? {} : { id }),
      ...fields,
      meta: { profile: [url] },
    } as unknown as R,
    notes: [...words.notes, ...notes],
  };
};

/**
 * A resource as a guide asks for it, out of its rules. The guides that Nube has are made of it, and so is one
 * of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const defineProfile = <R extends FhirResource>(
  /** What the guide asks for. */
  rules: ProfileRules<R>,
): Profile<R> => ({
  ...rules,
  write: (resource) => {
    const { said, notes } = writeWith(rules, resource);
    return {
      resource: said,
      missing: [...pathsOf(notes, 'missing'), ...pathsOf(notes, 'changed')],
      leftOut: pathsOf(notes, 'leftOut'),
    };
  },
});

/** A vital sign, as FHIR itself asks for it: a guide takes it as it is. */
export const VitalSigns: Profile<Observation> = defineProfile({
  name: 'VitalSigns',
  resourceType: 'Observation',
  url: 'http://hl7.org/fhir/StructureDefinition/vitalsigns',
  parts: {
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          only: {
            coding: [
              { system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' },
            ],
          },
        },
      },
    },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
  },
});
