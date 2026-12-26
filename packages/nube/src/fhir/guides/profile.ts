/**
 * A resource as an implementation guide asks for it: Colombia's RDA, US Core or the International Patient Summary. A guide is data,
 * written by scripts/generate-guides.ts, and this applies it. It writes what the guide fixes, leaves out what the guide has no place
 * for, and says what is still missing. It never makes up what nobody said.
 */
import type { Composition, Observation, Resource as AnyResource } from '../r4/index';
import type { ResourceType } from '../resource';

/** The codes a guide closes an element to, each with the name it gives it. */
export type Codes = readonly (readonly [code: string, display: string])[];

/** What a guide asks of an element, beyond what FHIR does. */
export interface ElementRule {
  /** The rule this one adds to: that of an extension, wherever it goes. */
  readonly from?: ElementRule;
  /** Whether it is a list. */
  readonly list?: true;
  /** How many it has at least. */
  readonly min?: number;
  /** How many it has at most. None, with 0. */
  readonly max?: number;
  /** The one value it takes, or what its value has at least. */
  readonly only?: unknown;
  /** The codes it takes. */
  readonly codes?: Codes;
  /** The profiles, or the types, of the resources it may point to. */
  readonly targets?: readonly string[];
  /** The types a choice takes, such as `DateTime` of `onset[x]`. */
  readonly types?: readonly string[];
  /** What it asks of its own fields. */
  readonly parts?: Readonly<Record<string, ElementRule>>;
  /** The kinds of value a list has, by the name the guide gives each. */
  readonly slices?: Readonly<Record<string, ElementRule>>;
  /** Whether the list takes no other kind. */
  readonly closed?: true;
  /** Whether it changes what the rest means, as HL7 says of `clinicalStatus` or `doNotPerform`: without it, a resource says another thing. */
  readonly modifies?: true;
}

/** What a guide asks of one type of resource. */
export interface ProfileRules<R extends AnyResource = AnyResource> {
  /** The name the guide gives it. */
  readonly name: string;
  /** The type of resource it is about. */
  readonly resourceType: R['resourceType'];
  /** Its address, which a resource says in `meta.profile`. */
  readonly url: string;
  /** What the guide names in another way than HL7 and WHO do. */
  readonly renames?: Readonly<Record<string, string>>;
  /** What it asks of each field. */
  readonly parts: Readonly<Record<string, ElementRule>>;
}

/** What a guide asks of a document. */
export interface DocumentRules {
  /** The name of the document. */
  readonly name: string;
  /** How it writes its first page: who, when, and its sections. */
  readonly composition: ProfileRules<Composition>;
  /** How it writes each resource, or the types it takes as they are. */
  readonly profiles: readonly (ProfileRules | ResourceType)[];
  /** The profiles of which it always has a resource. */
  readonly required: readonly string[];
  /** Whether it takes no other resource. */
  readonly closed?: true;
  /** The section of the conditions that are over, when it has one. */
  readonly past?: string;
  /** Where its number is from, in `Bundle.identifier.system`. */
  readonly identifierSystem?: string;
}

/** A resource, or a whole document, as `write` gives it. */
export interface Written<R extends AnyResource> {
  /** The resource as the guide asks for it, but for what is missing. A document is a `Bundle`: send it when `missing` is empty. */
  resource: R;
  /**
   * What the guide asks for and nobody said: `Patient.birthDate`, or `Patient.address:HomeAddress`. In a document it says which resource
   * too, `Patient/0198….birthDate`, or which section, `Composition.section:sectionAllergies`. Also a value that the guide does not
   * take and without which the resource means another thing, such as the `clinicalStatus` of a condition that is over.
   */
  missing: string[];
  /** What was said and the guide has no place for: `Patient.telecom`, or a whole resource of a document. It is not in the answer. */
  leftOut: string[];
}
/** A resource as a guide asks for it, such as `PatientRDA`. Each guide has its own entry: `@arbol-ai/nube/fhir/colombia`. */
export interface Profile<R extends AnyResource = AnyResource> extends ProfileRules<R> {
  /**
   * A resource as the guide asks for it: `PatientRDA.write(patient)`.
   *
   * - What the guide fixes is written: its address in `meta.profile`, and its codes, names and titles.
   * - What the guide has no place for is not in the answer, and `leftOut` says it. Neither is an extension of your own.
   * - What the guide asks for and the resource does not say is in `missing`. Nothing is made up.
   *
   * The resource given is not changed.
   */
  readonly write: (resource: R) => Written<R>;
}

type Fields = Record<string, unknown>;
type Named = readonly [name: string, rule: ElementRule];
interface Report {
  readonly missing: string[];
  readonly leftOut: string[];
  /** The values in `leftOut` without which the resource means another thing. */
  readonly changed: string[];
}

const HL7 = 'http://hl7.org/fhir/';
const ABSENT = `${HL7}StructureDefinition/data-absent-reason`;
/** The fields that say how a guide words a thing, and nothing of the patient: the guide's own words take their place. */
const WORDING = new Set(['id', 'display', 'title']);
/** The fields that say whose a code is, what it is called and what is pointed to. */
const NAMING = new Set(['system', 'display', 'reference']);
/** Those that are the whole of what holds them. */
const HOLDERS = new Set(['coding', 'reference']);

const isObject = (said: unknown): said is Fields =>
  typeof said === 'object' && said !== null && !Array.isArray(said);
const isBlank = (said: unknown): boolean =>
  said === undefined || (typeof said === 'object' && said !== null && Object.keys(said).length === 0);
/** Whether nothing is said, or only why it is not known, as `resourceFrom` marks what a source left blank. */
const isUnsaid = (said: unknown): boolean => {
  if (Array.isArray(said)) {
    return said.every(isUnsaid);
  }
  if (!isObject(said)) {
    return said === undefined;
  }
  const { extension = [], ...others } = said;
  return isBlank(others) && [extension].flat().every((one) => isObject(one) && one['url'] === ABSENT);
};

/** A rule with what the one it starts from asks for. */
const wholeRule = ({ from, ...rule }: ElementRule): ElementRule => {
  if (!from) {
    return rule;
  }
  const start = wholeRule(from);
  return { ...start, ...rule, parts: { ...start.parts, ...rule.parts } };
};
const partsOf = (rule: ElementRule): Named[] =>
  Object.entries(rule.parts ?? {}).map(([name, part]) => [name, wholeRule(part)]);
/** The kinds of value a list has, each with its whole rule. */
export const slicesOf = (rule: ElementRule): Named[] =>
  Object.entries(rule.slices ?? {}).map(([name, slice]) => [name, wholeRule(slice)]);

/** Whether a value has all that a guide fixes for it, but for how it words it. */
const holds = (said: unknown, only: unknown): boolean => {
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

const DISAGREES = -1;
/** The sum of how much some values agree, or -1 when one disagrees. */
const together = (agreed: readonly number[]): number =>
  agreed.includes(DISAGREES) ? DISAGREES : agreed.reduce((sum, one) => sum + one, 0);

const agreedWhen = (isSaid: boolean): number => (isSaid ? 1 : DISAGREES);

/** How much of what a rule fixes a value says too, or -1 when it says another thing. */
const agreement = (rule: ElementRule, said: unknown): number =>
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
  const slices = slicesOf(rule).map(([, slice]) => slice);
  const kinds = slices.length > 0 ? slices : [{ ...rule, slices: {} }];
  const agreed = [said].flat().map((one) => Math.max(...kinds.map((kind) => agreement(kind, one))));
  const takesOthers = agreed.length === 0 || (slices.length > 0 && !rule.closed);
  return Math.max(...agreed, takesOthers ? 0 : DISAGREES);
};
/** How much of what a profile fixes a resource says too, or -1 when it says another thing. */
export const agreementWith = ({ parts }: ProfileRules, resource: AnyResource): number =>
  agreement({ parts }, resource);

/** The kind of a list that a value is of: of those it does not contradict, the one it says most of. */
export const sliceFor = (slices: readonly Named[], said: unknown): Named | undefined => {
  let best: Named | undefined;
  let most = DISAGREES;
  for (const named of slices) {
    const agreed = agreement(named[1], said);
    if (agreed > most) {
      [best, most] = [named, agreed];
    }
  }
  return best;
};

/** The value of an element for which a guide leaves one alone, such as the type of a document, and `undefined` otherwise. */
const fixedValue = ({ only, parts }: ElementRule): unknown => {
  if (only !== undefined) {
    return only;
  }
  // A code goes with its system and its name, also when the guide only says which they are.
  const asked = partsOf({ parts: parts ?? {} }).filter(
    ([name, { min, only: one }]) => min || name === 'coding' || (NAMING.has(name) && one !== undefined)
  );
  // A section is what it holds, and not its title.
  if (parts?.['entry'] || asked.every(([name, { min }]) => !min && !HOLDERS.has(name))) {
    return undefined;
  }
  const fields = asked.map(([name, part]) => [name, part.list ? fixedList(part) : fixedValue(part)] as const);
  return fields.some(([, fixed]) => fixed === undefined) ? undefined : Object.fromEntries(fields);
};
const fixedList = (rule: ElementRule): unknown[] | undefined => {
  const slices = slicesOf(rule).flatMap(([, slice]) => (slice.min ? [slice] : []));
  const fixed = (slices.length > 0 ? slices : [{ ...rule, slices: {} }]).map(fixedValue);
  return fixed.includes(undefined) ? undefined : fixed;
};

/** A value with what a guide fixes for it, in the guide's words. */
const withFixed = (said: unknown, only: unknown): unknown => {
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
const withNames = (codes: Codes, said: unknown): unknown => {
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
/** Whether a value goes whole or not at all: a code without its system, or an extension without its address, says nothing. */
const isWhole = ({ only, codes, parts }: ElementRule): boolean =>
  [only, codes, parts?.['system']?.only, parts?.['url']?.only].some((fixed) => fixed !== undefined);

/** What a list still lacks, by its place: with its value when the guide leaves one alone. */
const lackedBy = (
  rule: ElementRule,
  counts: Map<string, number>,
  isSaid: boolean,
  path: string
): [string, unknown][] => {
  const slices = slicesOf(rule).filter(([name, { min = 0 }]) => (counts.get(name) ?? 0) < min);
  if (slices.length > 0) {
    return slices.map(([name, slice]) => [`${path}:${name}`, fixedValue(slice)]);
  }
  const count = [...counts.values()].reduce((sum, one) => sum + one, 0);
  if (count >= (rule.min ?? 0)) {
    return [];
  }
  const only = isSaid ? undefined : fixedList(rule);
  return (only ?? [undefined]).map((one) => [path, one]);
};

/** Writes the fields of a value as the rules of a profile ask, and reports what it lacks and what has no place. */
const writerOf = ({ missing, leftOut, changed }: Report) => {
  const writeParts = (rule: ElementRule, said: Fields, path: string): Fields => {
    const fields = new Map(Object.entries(said));
    for (const [name, part] of partsOf(rule)) {
      writePart(fields, name, part, path);
    }
    return Object.fromEntries([...fields].filter(([, held]) => !isBlank(held)));
  };

  /** Takes fields out of a value, and says which of them had something. */
  const leaveOut = (
    fields: Map<string, unknown>,
    names: readonly string[],
    { modifies }: ElementRule,
    path: string
  ): void => {
    for (const name of names) {
      const held = fields.get(name);
      const isSaid = !name.startsWith('_') && !isUnsaid(held) && held !== false;
      changed.push(...(modifies && isSaid ? [`${path}.${name}`] : []));
      leftOut.push(...(fields.delete(name) ? [`${path}.${name}`] : []));
    }
  };

  /** The extensions of a primitive value: those of `gender` are in `_gender`. */
  const writeBeside = (fields: Map<string, unknown>, name: string, part: ElementRule, path: string): void => {
    const owner = name.slice(1);
    const held = fields.get(name);
    if (!isBlank(fields.get(owner)) || !isBlank(held)) {
      fields.set(name, writeParts(part, isObject(held) ? held : {}, `${path}.${owner}`));
    }
  };

  const writePart = (fields: Map<string, unknown>, name: string, part: ElementRule, path: string): void => {
    if (name.endsWith('[x]')) {
      writeChoice(fields, name.replace('[x]', ''), part, path);
    } else if (part.max === 0) {
      leaveOut(fields, [name, `_${name}`], part, path);
    } else if (name.startsWith('_')) {
      writeBeside(fields, name, part, path);
    } else if (WORDING.has(name) && part.only !== undefined) {
      const isAsked = name !== 'id' || part.min !== undefined || fields.has(name);
      fields.set(name, isAsked ? part.only : undefined);
    } else {
      const rule = name === 'system' ? { ...part, min: 1 } : part;
      fields.set(name, writeElement(rule, fields.get(name), `${path}.${name}`));
    }
  };

  /** A choice, whose field has the name of its type: `onsetDateTime` is of `onset[x]`. */
  const writeChoice = (
    fields: Map<string, unknown>,
    start: string,
    rule: ElementRule,
    path: string
  ): void => {
    const { min = 0, max, types } = rule;
    const typeOf = (field: string): string | undefined =>
      new RegExp(`^_?${start}([A-Z].*)$`, 'u').exec(field)?.[1];
    const said = [...fields.keys()].filter((field) => typeOf(field) !== undefined);
    const refused = said.filter((field) => max === 0 || types?.includes(typeOf(field) ?? '') === false);
    leaveOut(fields, refused, rule, path);
    if (min > 0 && !said.some((field) => !field.startsWith('_') && fields.has(field))) {
      missing.push(`${path}.${start}[x]`);
    }
  };

  const writeElement = (rule: ElementRule, said: unknown, path: string): unknown => {
    if (isUnsaid(said)) {
      const only = rule.list && rule.min ? writeList(rule, [], path) : writeUnsaid(rule, path);
      return isBlank(only) ? said : only;
    }
    const written = rule.list ? writeList(rule, [said].flat(), path) : writeOne(rule, said, path);
    if (isBlank(written)) {
      // It says another thing than the guide takes, and the guide's own value would be a lie.
      changed.push(...(rule.modifies ? [path] : []));
      missing.push(...(rule.min && !rule.list && !rule.modifies ? [path] : []));
    }
    return written;
  };
  /**
   * An element that nobody said: what the guide fixes for it, when it leaves one value alone. What changes the meaning of the rest, such as
   * the status of a prescription, is for the service to say.
   */
  const writeUnsaid = (rule: ElementRule, path: string): unknown => {
    const only = rule.min && !rule.list && !rule.modifies ? fixedValue(rule) : undefined;
    if (rule.min && !rule.list && only === undefined) {
      missing.push(path);
    }
    return only;
  };

  /** One value, or `undefined` when the guide has no place for it. */
  const writeOne = (rule: ElementRule, said: unknown, path: string): unknown => {
    if (isWhole(rule) && agreement(rule, said) === DISAGREES) {
      leftOut.push(path);
      return undefined;
    }
    const fixed = rule.only === undefined ? said : withFixed(said, rule.only);
    const named = rule.codes ? withNames(rule.codes, fixed) : fixed;
    return isObject(named) && rule.parts ? writeParts(rule, named, path) : named;
  };

  const writeList = (rule: ElementRule, said: readonly unknown[], path: string): unknown[] => {
    const { slices: _, ...any } = rule;
    const slices = slicesOf(rule);
    const counts = new Map<string, number>();
    const written = said.flatMap((one, index) => {
      const free = slices.filter(([name, { max = Infinity }]) => (counts.get(name) ?? 0) < max);
      const [name = '', slice] = sliceFor(free, one) ?? [];
      const place = slice ? `${path}:${name}` : `${path}[${index}]`;
      if (!slice && slices.length > 0 && rule.closed) {
        leftOut.push(place);
        return [];
      }
      const asked = writeOne(slice ?? any, one, place);
      if (isBlank(asked)) {
        return [];
      }
      counts.set(name, (counts.get(name) ?? 0) + 1);
      return [asked];
    });
    const lacked = lackedBy(rule, counts, said.length > 0, path);
    const { max = Infinity } = rule;
    missing.push(...lacked.flatMap(([place, only]) => (only === undefined ? [place] : [])));
    leftOut.push(...written.slice(max).map((_one, index) => `${path}[${max + index}]`));
    return [...written.slice(0, max), ...lacked.flatMap(([, only]) => (only === undefined ? [] : [only]))];
  };
  return { writeParts };
};

/** Whether a receiver knows an extension: HL7's, the guide's, and those inside another. */
const isKnownTo = (guide: string, extension: unknown): boolean => {
  const url = isObject(extension) ? extension['url'] : undefined;
  return typeof url === 'string' && (!url.includes(':') || url.startsWith(HL7) || url.startsWith(guide));
};

/** Says a resource in the names of a guide, without the extensions that only its own service knows. */
export const translatorTo = (
  { renames = {}, url }: ProfileRules,
  leftOut: string[]
): ((said: unknown, path: string) => unknown) => {
  const guide = url.slice(0, url.lastIndexOf('/') + 1);
  const translateField = (name: string, held: unknown, path: string): unknown => {
    if ((name === 'system' || name === 'url') && typeof held === 'string') {
      return renames[held] ?? held;
    }
    const translated = translate(held, path);
    if (name !== 'extension' || !Array.isArray(translated)) {
      return translated;
    }
    const isKept = translated.map((one) => isKnownTo(guide, one));
    leftOut.push(...isKept.flatMap((kept, index) => (kept ? [] : [`${path}[${index}]`])));
    return translated.filter((_, index) => isKept[index]);
  };
  const translate = (said: unknown, path: string): unknown => {
    if (Array.isArray(said)) {
      return said.map((one, index) => translate(one, `${path}[${index}]`));
    }
    return isObject(said)
      ? Object.fromEntries(
          Object.entries(said)
            .map(([name, held]) => [name, translateField(name, held, `${path}.${name}`)] as const)
            .filter(([, held]) => !isBlank(held))
        )
      : said;
  };
  return translate;
};

/** What `write` answers, with what a document needs to know: whether the resource still means the same. */
export const profiled = <R extends AnyResource>(
  profile: ProfileRules<R>,
  resource: R
): Report & { resource: R } => {
  const report: Report = { missing: [], leftOut: [], changed: [] };
  const { resourceType, parts, url } = profile;
  const said = translatorTo(profile, report.leftOut)(resource, resourceType) as Fields;
  const { id, ...fields } = writerOf(report).writeParts({ parts }, said, resourceType);
  const written = {
    resourceType,
    ...(id === undefined ? {} : { id }),
    ...fields,
    meta: { profile: [url] },
  };
  return { resource: written as unknown as R, ...report };
};

/**
 * A resource as a guide asks for it, out of its rules. The guides that Nube has are made of it, and so is one of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const defineProfile = <R extends AnyResource>(
  /** What the guide asks for. */
  rules: ProfileRules<R>
): Profile<R> => ({
  ...rules,
  write: (resource) => {
    const { missing, changed, ...written } = profiled(rules, resource);
    return { ...written, missing: [...missing, ...changed] };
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
