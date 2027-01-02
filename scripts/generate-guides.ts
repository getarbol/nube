/**
 * Writes `packages/nube/src/fhir/guides/` from the implementation guides that say how FHIR is written in a
 * place: Colombia's RDA, US Core and the International Patient Summary. Of each profile it keeps what a
 * program needs to write a resource as the guide asks: which elements it must have, which it has no place
 * for, and the values, codes and addresses the guide fixes. No text that explains them is copied. Run `bun
 * scripts/generate-guides.ts` after changing it, and commit what it writes. It downloads each guide from its
 * publisher, and stops when one has a new version.
 */
/* eslint-disable max-classes-per-file -- The tree of a profile, and the text of a module. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PeriodRule } from '../packages/nube/src/fhir/guides/rules';
import * as fhir from '../packages/nube/src/fhir/index';

const OUTPUT = 'packages/nube/src/fhir/guides';
/**
 * The longest list of codes a profile carries. A longer one, such as the countries, stays in the database of
 * the service.
 */
const MAX_CODES = 40;

interface ElementType {
  code: string;
  profile?: string[];
  targetProfile?: string[];
}
interface Element {
  id: string;
  short?: string;
  min: number;
  max: string;
  base?: { path: string; min: number; max: string };
  type?: ElementType[];
  slicing?: { rules?: string };
  isModifier?: boolean;
  binding?: { strength: string; valueSet?: string };
  /** Its rules in FHIRPath, each with the definition that it is of. */
  constraint?: { key: string; expression?: string; source?: string }[];
  [value: `fixed${string}` | `pattern${string}`]: unknown;
}
interface Definition {
  resourceType: 'StructureDefinition';
  id: string;
  /** The name its publisher gives it, such as `USCorePatientProfile`. */
  name: string;
  url: string;
  type: string;
  version: string;
  snapshot: { element: Element[] };
}
interface Concept {
  code: string;
  display?: string;
  concept?: Concept[];
}
interface CodeSystem {
  resourceType: 'CodeSystem';
  url: string;
  content: string;
  concept?: Concept[];
}
interface ValueSet {
  resourceType: 'ValueSet';
  url: string;
  compose?: {
    include: { system?: string; concept?: Concept[]; filter?: unknown; valueSet?: unknown }[];
    exclude?: unknown;
  };
}
type Resource = Definition | CodeSystem | ValueSet;

/** What the script reads of a schema of Nube. */
interface Shape {
  properties?: Record<string, Shape | undefined>;
  items?: Shape;
}

/** What a profile asks of an element: the `ElementRule` of `profile.ts`, as it is written there. */
interface Rule {
  list?: true;
  min?: number;
  max?: number;
  only?: unknown;
  codes?: Name;
  targets?: string[];
  parts?: Record<string, Rule>;
  slices?: Record<string, Rule>;
  types?: string[];
  closed?: true;
  modifies?: true;
  /** The extension whose rule this one starts from. */
  from?: Name;
}
const CONSTANT = Symbol('constant');
/** The name of a constant of the module, which is written as it is and not as a text. */
interface Name {
  [CONSTANT]: string;
}

interface Guide {
  /** The module it is written to. */
  file: string;
  /** What the module says of itself. */
  about: string;
  version: string;
  /** Where its definitions are read: a package, or a site with one file of each. */
  source: { package: string } | { site: string };
  license: string;
  /** The name a profile is exported by. */
  toName: (definition: Definition) => string;
  /** The profiles it writes on their own, beside those of its documents. */
  profiles: (definition: Definition) => boolean;
  /** Its documents: the name each is exported by, and its Bundle. */
  documents: Record<string, string>;
  /** The title of a document, out of what its guide says of the title in short. */
  documentTitle: (short: string) => string;
  /**
   * The file that knows the ids of what the country has in its registries: its resources point to one another
   * by id.
   */
  registeredIds?: string;
  /** What a section with nothing says in words, as the Ministry's manual fixes it. */
  emptyText?: string;
  /** The names the guide gives to what Nube names as HL7 or WHO do. */
  renames?: Record<string, string>;
}

const pascal = (text: string): string =>
  text
    .split(/[^A-Za-z0-9]+/v)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
/** A name with the capitals its publisher gives it: `PractitionerRole`, of `us-core-practitionerrole`. */
const matchCase = (text: string, name: string, type: string): string => {
  const at = name.toLowerCase().indexOf(text.toLowerCase());
  return at === -1 ? text.replace(new RegExp(type, 'iv'), type) : name.slice(at, at + text.length);
};
const RDA = 'https://fhir.minsalud.gov.co/rda/StructureDefinition';
const GUIDES: Record<string, Guide> = {
  colombia: {
    file: 'colombia.ts',
    about:
      "Colombia's summary of care, the RDA (Resumen Digital de Atención), as the Ministry of Health's guide asks for it: its documents and their profiles.",
    version: '1.0.3',
    source: { site: 'https://vulcano.ihcecol.gov.co' },
    license: 'Ministerio de Salud y Protección Social de Colombia, CC BY-NC-SA 4.0',
    toName: ({ id }) => id,
    profiles: () => false,
    documents: {
      AmbulatoryRDA: 'BundleAmbulatoryRDA',
      EmergencyRDA: 'BundleEmergencyRDA',
      HospitalizationRDA: 'BundleHospitalizationRDA',
      PatientStatementRDA: 'BundlePatientStatementRDA',
    },
    // `RDA Consulta`, or `Fixed Value: '…'`.
    documentTitle: (short) => short.replace(/^Fixed Value: '(?<title>.+)'$/v, '$<title>'),
    registeredIds: './rda-ids',
    // Rule 5.4 of its operations manual, version 1.5: no file of the guide has it.
    emptyText: 'No existen elementos conocidos para esta lista y/o el paciente no declara información',
    renames: {
      'http://id.who.int/icd/release/11/mms': 'http://hl7.org/fhir/sid/icd-11',
      'http://hl7.org/fhir/StructureDefinition/humanname-fathers-family': `${RDA}/ExtensionFathersFamilyName`,
      'http://hl7.org/fhir/StructureDefinition/humanname-mothers-family': `${RDA}/ExtensionMothersFamilyName`,
    },
  },
  international: {
    file: 'international.ts',
    about:
      'The International Patient Summary (IPS), the document a person takes to another country, as HL7 asks for it, and its profiles.',
    version: '2.0.1',
    source: { package: 'https://hl7.org/fhir/uv/ips/2.0.1/package.tgz' },
    license: 'HL7, CC0 1.0',
    toName: ({ id, name, type }) => `${matchCase(pascal(id.replace('-uv-ips', '')), name, type)}IPS`,
    profiles: () => false,
    documents: { SummaryIPS: 'Bundle-uv-ips' },
    documentTitle: () => 'International Patient Summary',
  },
  'united-states': {
    file: 'united-states.ts',
    about: 'US Core, what every health record of the United States answers in FHIR: its profiles.',
    version: '9.0.0',
    source: { package: 'https://hl7.org/fhir/us/core/STU9/package.tgz' },
    license: 'HL7, CC0 1.0',
    toName: ({ id, name, type }) => `UsCore${matchCase(pascal(id.replace('us-core-', '')), name, type)}`,
    profiles: ({ type }) => type !== 'Extension',
    documents: {},
    documentTitle: (short) => short,
  },
};

/** The profiles of FHIR itself that a guide points to, by the name each has in `profile.ts`. */
const HL7_PROFILES: Record<string, string> = {
  'http://hl7.org/fhir/StructureDefinition/vitalsigns': 'VitalSigns',
};

/** Every resource of a folder. */
const readFolder = (folder: string): Resource[] =>
  readdirSync(folder)
    .filter((file) => file.endsWith('.json'))
    .toSorted()
    .map(
      (file) => JSON.parse(readFileSync(join(folder, file), 'utf-8').replace(/^\u{FEFF}/v, '')) as Resource,
    );

/** The types of FHIR's values that are one of JSON's and not a text. */
const PRIMITIVES: Record<string, string> = {
  boolean: 'boolean',
  decimal: 'number',
  integer: 'number',
  positiveInt: 'number',
  unsignedInt: 'number',
};

/** The rules that a guide writes in FHIRPath of a period, as the `PeriodRule` of `rules.ts`. */
const PERIOD_RULES: Record<string, PeriodRule> = {
  "(start.exists() implies start.toString().matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}.*')) and (end.exists() implies end.toString().matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}.*'))":
    { days: true },
  'start.exists() and end.exists() and start <= end and start <= now() and end <= now()': {
    past: true,
    timeZone: 'America/Bogota',
  },
  'start.toDate() >= today() - 1 year and end.toDate() >= today() - 1 year': {
    years: 1,
    timeZone: 'America/Bogota',
  },
};
/** What a profile asks of each of its periods. A rule that nobody has read here stops the script. */
const listPeriodRules = ({ snapshot }: Definition): Record<string, PeriodRule> =>
  Object.fromEntries(
    snapshot.element.flatMap(({ id, type, constraint = [] }) => {
      const own = constraint.filter(
        ({ source }) => source?.startsWith('http://hl7.org/fhir/Struct') === false,
      );
      if (type?.[0]?.code !== 'Period' || own.length === 0) {
        return [];
      }
      const rules = own.map(({ key, expression = '' }) => {
        const rule = PERIOD_RULES[expression];
        if (!rule) {
          throw new Error(`${id} has a rule that this script does not know, ${key}: ${expression}`);
        }
        return rule;
      });
      return [[id.slice(id.indexOf('.') + 1), Object.assign({}, ...rules) as PeriodRule] as const];
    }),
  );

const PARALLEL = 4;
/** Downloads files of a site into a folder, a few at a time. */
const download = async (site: string, folder: string, files: string[]): Promise<void> => {
  const left = [...files];
  const take = async (): Promise<void> => {
    for (let file = left.shift(); file; file = left.shift()) {
      const answer = await fetch(`${site}/${file}`);
      if (!answer.ok) {
        throw new Error(`${site}/${file} answered ${answer.status}.`);
      }
      writeFileSync(join(folder, file), await answer.bytes());
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, take));
};
/** Every definition of a guide, as its publisher answers it now. */
const readDefinitions = async (name: string, { source }: Guide): Promise<Resource[]> => {
  const folder = mkdtempSync(join(tmpdir(), `${name}-`));
  try {
    if ('package' in source) {
      await download(source.package.replace(/\/[^\/]*$/v, ''), folder, ['package.tgz']);
      if (spawnSync('tar', ['-xzf', 'package.tgz'], { cwd: folder }).status !== 0) {
        throw new Error(`tar could not open ${source.package}.`);
      }
      return readFolder(join(folder, 'package'));
    }
    const index = await (await fetch(`${source.site}/artifacts.html`)).text();
    const listed = index.matchAll(/href="((?:StructureDefinition|ValueSet|CodeSystem)-[^"]+)\.html"/gv);
    await download(source.site, folder, [...new Set([...listed].map(([, id]) => `${id}.json`))]);
    return readFolder(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
};

const readLastSegment = (address: string): string => address.split('|')[0]?.split('/').at(-1) ?? '';
/** Whether a type is one value, which has its extensions beside it: a `code` or a `date`, and not a `Coding`. */
const isPrimitive = ({ type }: Element): boolean =>
  type?.length === 1 && /^(?:[a-z]|http:)/v.test(type[0]?.code ?? '') && type[0]?.code !== 'xhtml';
/** What an element always says. The Ministry of Health tells the title of one document in its summary alone. */
const readFixedValue = (element: Element): unknown =>
  Object.entries(element).find(([key]) => /^(?:fixed|pattern)[A-Z]/v.test(key))?.[1] ??
  /^Fixed Value: '(?<fixed>.+)'$/v.exec(element.short ?? '')?.groups?.fixed;
const isEmpty = (rule: Rule): boolean =>
  Object.keys(rule).every((key) => key === 'list' || key === 'modifies' || (key === 'min' && rule.min === 0));

/** The types FHIR lets a choice have, by its place in its own type: `Observation.value[x]`. */
const listChoices = (path: string): string[] => {
  const [type = '', ...names] = path.split('.');
  const choice = names.pop()?.replace('[x]', '') ?? '';
  let held = (fhir as unknown as Record<string, Shape | undefined>)[type];
  for (const name of names) {
    held = held?.properties?.[name];
    held = held?.items ?? held;
  }
  return Object.keys(held?.properties ?? {}).flatMap((name) =>
    new RegExp(`^${choice}[A-Z]`, 'v').test(name) ? [name.slice(choice.length)] : [],
  );
};

/** The types a guide takes of a choice, when they are not all that FHIR takes. */
const typesTaken = ({ id, max, base, type = [] }: Element): string[] => {
  const taken =
    id.endsWith('[x]') && max !== '0' ? type.map(({ code }) => pascal(readLastSegment(code))) : [];
  const all = listChoices(base?.path ?? '');
  // The value of an extension is of any type, and FHIR lists none.
  return all.length > 0 && taken.length >= all.length ? [] : taken;
};

/** What the elements of a list have in common, given to a slice that does not say it again. */
const withCommon = (ofList: Record<string, Rule>, slice: Rule): Rule =>
  Object.keys(ofList).length === 0 ? slice : { ...slice, parts: { ...ofList, ...slice.parts } };

/** What is left to say of a field that the guide has no place for. */
const withoutDetails = ({ max, modifies }: Rule): Rule => ({ max, ...(modifies ? { modifies } : {}) });
/**
 * Whether a field is of a choice that the guide has no place for: `multipleBirthBoolean`, of
 * `multipleBirth[x]`.
 */
const isOfAbsentChoice = (fields: Record<string, Rule>, name: string): boolean =>
  Object.entries(fields).some(
    ([choice, { max }]) =>
      max === 0 && choice.endsWith('[x]') && new RegExp(`^${choice.slice(0, -3)}[A-Z]`, 'v').test(name),
  );
/** A rule without what says nothing, and with the code of each coding whose system the guide fixes. */
const pruned = ({ parts: fields = {}, slices: kinds = {}, ...own }: Rule): Rule => {
  const parts = Object.fromEntries(
    Object.entries(fields).flatMap(([name, part]) => {
      const kept = part.max === 0 ? withoutDetails(part) : pruned(part);
      return isEmpty(kept) || isOfAbsentChoice(fields, name) ? [] : [[name, kept]];
    }),
  );
  if (parts.system?.only !== undefined && parts.value === undefined) {
    parts.code = { min: 1, ...parts.code };
  }
  const slices = Object.fromEntries(
    Object.entries(kinds).map(([name, slice]) => [name, withCommon(parts, pruned(slice))]),
  );
  return {
    ...own,
    ...(Object.keys(parts).length > 0 ? { parts } : {}),
    ...(Object.keys(slices).length > 0 ? { slices } : {}),
  };
};

/** A profile as a tree, with what each element says in the place its id names: `Patient.name:official.given`. */
class RuleTree {
  readonly whole: Rule = {};
  readonly #rules: Map<string, Rule>;
  readonly #primitives = new Set<string>();
  readonly #buildRule: (element: Element) => Rule;

  constructor(root: string, buildRule: (element: Element) => Rule) {
    this.#rules = new Map([[root, this.whole]]);
    this.#buildRule = buildRule;
  }

  add(element: Element): void {
    const { id } = element;
    const at = id.lastIndexOf('.');
    const [field = '', slice] = id.slice(at + 1).split(/:(.*)/sv);
    const owner = this.#findOwner(id.slice(0, at), field);
    const holder = owner === undefined ? undefined : this.#rules.get(owner);
    if (!holder || (holder === this.whole && field === 'meta')) {
      return;
    }
    if (isPrimitive(element)) {
      this.#primitives.add(id);
    }
    const rule = this.#buildRule(element);
    holder.parts ??= {};
    const { parts } = holder;
    if (slice === undefined) {
      this.#addField(parts, `${owner}.${field}`, element, rule);
    } else if (field.endsWith('[x]')) {
      parts[slice] = rule;
      this.#rules.set(id, rule);
    } else if (!slice.includes('/')) {
      const list = this.#rules.get(`${owner}.${field}`);
      if (list) {
        list.slices = { ...list.slices, [slice]: rule };
        this.#rules.set(id, rule);
      }
    }
  }

  #addField(parts: Record<string, Rule>, place: string, element: Element, rule: Rule): void {
    const { base, type: [type, another] = [], max } = element;
    const field = place.slice(place.lastIndexOf('.') + 1);
    const asField = (held: Rule): Rule => (base?.max === '*' ? { list: true, ...held } : held);
    if (!field.endsWith('[x]') || !type || another || max === '0') {
      parts[field] = asField(rule);
      this.#rules.set(place, parts[field]);
      return;
    }
    // Of a choice with one type, what is inside is of that type.
    const { min, types, ...inner } = rule;
    parts[field] = asField({ ...(min ? { min } : {}), ...(types ? { types } : {}) });
    parts[field.replace('[x]', pascal(readLastSegment(type.code)))] = inner;
    this.#rules.set(place, inner);
  }

  /**
   * Where what is inside an element goes: the extensions of a primitive value, such as those of `gender`, are
   * in `_gender`.
   */
  #findOwner(owner: string, field: string): string | undefined {
    if (!this.#primitives.has(owner)) {
      return owner;
    }
    const [, outer = '', name = ''] = /^(.*)\.([^.]+)$/sv.exec(owner) ?? [];
    const holder = this.#rules.get(outer);
    if (field !== 'extension' || !holder) {
      return undefined;
    }
    const beside = `${outer}._${name}`;
    if (!this.#rules.has(beside)) {
      const rule: Rule = {};
      this.#rules.set(beside, rule);
      (holder.parts ??= {})[`_${name.split(':')[0]}`] = rule;
    }
    return beside;
  }
}

/** The types of resource that a Bundle takes, entry by entry. */
const listEntries = (elements: Element[]): { code: string; profile: string[]; isAsked: boolean }[] =>
  elements
    .filter(({ id }) => /^Bundle\.entry:[^.]+$/v.test(id))
    .flatMap(({ id, min }) => {
      const { type = [] } = elements.find((element) => element.id === `${id}.resource`) ?? {};
      return type.map(({ code, profile = [] }) => ({ code, profile, isAsked: min > 0 }));
    });

/** The place of a rule in the text of what holds it, by its number: `«12»`. */
const PLACE = /«(\d+)»/gv;
/**
 * The length from which a rule that several elements share is a constant. A shorter one says itself better
 * than a name.
 */
const SHAREABLE = 60;

/** The rules of a module, each kept once: one that several elements share is a constant they all name. */
class RuleTexts {
  readonly #texts: string[] = [];
  readonly #numbers = new Map<string, number>();
  /** The field each rule was first seen in, which its constant is named after. */
  readonly #fields: string[] = [];
  /** The constants written so far, each after those it names. */
  readonly written: string[] = [];

  /** The place of a rule: the same one for two that say the same. */
  put(rule: Rule, field: string): string {
    const text = this.writeText(rule);
    const number = this.#numbers.get(text) ?? this.#texts.push(text) - 1;
    this.#numbers.set(text, number);
    this.#fields[number] ??= field.replaceAll(/\[x\]|\W|^_/gv, '');
    return `«${number}»`;
  }

  /** What an element holds, as the text of a literal, with a place for each rule inside it. */
  writeText(held: Rule): string {
    const { min, max, only, ...others } = held;
    if (Object.keys(others).length === 0) {
      if (max === 0) {
        return 'ABSENT';
      }
      if (min === 1 && max === undefined) {
        return only === undefined ? 'REQUIRED' : `fixed(${JSON.stringify(only)})`;
      }
    }
    const fields = Object.entries(held).map(([key, inner]: [string, unknown]) => {
      if (key === 'parts' || key === 'slices') {
        return `${key}: ${this.writeFields(inner as Record<string, Rule>)}`;
      }
      const isName = typeof inner === 'object' && inner !== null && CONSTANT in inner;
      return `${key}: ${isName ? String(inner[CONSTANT]) : JSON.stringify(inner)}`;
    });
    return `{ ${fields.join(', ')} }`;
  }

  /** Rules by the name of their field, as the text of a literal. */
  writeFields(rules: Record<string, Rule>): string {
    const fields = Object.entries(rules).map(
      ([name, rule]) => `${JSON.stringify(name)}: ${this.put(rule, name)}`,
    );
    return `{ ${fields.join(', ')} }`;
  }

  /**
   * Writes the declarations of a module: with each rule in its place, or its name there and its constant
   * before.
   */
  write(declarations: string[]): void {
    const uses = new Map<string, number>();
    for (const [place] of [...declarations, ...this.#texts].join('').matchAll(PLACE)) {
      uses.set(place, (uses.get(place) ?? 0) + 1);
    }
    const names = new Map<string, string>();
    const taken = new Map<string, number>();
    const filled = (text: string): string =>
      text.replaceAll(PLACE, (place, digits: string) => {
        const rule = filled(this.#texts[Number(digits)] ?? '');
        if ((uses.get(place) ?? 0) < 2 || rule.length < SHAREABLE) {
          return rule;
        }
        const known = names.get(place);
        if (known) {
          return known;
        }
        const field = this.#fields[Number(digits)] ?? '';
        const count = (taken.get(field) ?? 0) + 1;
        const name = `${field}Rule${count === 1 ? '' : count}`;
        taken.set(field, count);
        names.set(place, name);
        this.written.push(`const ${name}: ElementRule = ${rule};`);
        return name;
      });
    for (const declaration of declarations) {
      const text = filled(declaration);
      this.written.push(text);
    }
  }
}

const everyConcept = (concepts: Concept[]): Concept[] =>
  concepts.flatMap((concept) => [concept, ...everyConcept(concept.concept ?? [])]);

/** The type of one code of a constant that lists them. */
const codeType = (constant: string): string => `(typeof ${constant})[number][0]`;

/** A guide as the text of its module. */
const writeModule = (guide: Guide, resources: Resource[]): string => {
  const kept = <Type extends Resource['resourceType']>(type: Type) =>
    new Map(
      resources.flatMap((held) =>
        held.resourceType === type ? [[held.url, held as Extract<Resource, { resourceType: Type }>]] : [],
      ),
    );
  const [definitions, systems, valueSets] = [
    kept('StructureDefinition'),
    kept('CodeSystem'),
    kept('ValueSet'),
  ];
  const findDefinition = (address: string): Definition | undefined =>
    definitions.get(address.split('|')[0] ?? '');
  const rules = new RuleTexts();
  /** The constants of the module that its profiles name, each after those it names itself. */
  const constants = new Map<string, string>();

  /** The types of FHIR that the module names, and those whose schema it needs. */
  const types = new Set<string>();
  const schemas = new Set<string>();

  /** The constant with the codes of a short list that the guide closes, each with its name. */
  const nameCodes = ({ binding }: Element): Name | undefined => {
    const url = binding?.strength === 'required' ? binding.valueSet?.split('|')[0] : undefined;
    const compose = valueSets.get(url ?? '')?.compose;
    const [included, ...others] = compose?.include ?? [];
    if (!url || !included || others.length > 0 || compose?.exclude || included.filter || included.valueSet) {
      return undefined;
    }
    const system = systems.get(included.system ?? '');
    const all = everyConcept((system?.content === 'complete' && system.concept) || []);
    const names = new Map(all.map(({ code, display }) => [code, display]));
    const concepts = included.concept ?? all;
    const codes = concepts.flatMap(({ code, display = names.get(code) }) =>
      display ? [[code, display]] : [],
    );
    if (codes.length === 0 || codes.length < concepts.length || codes.length > MAX_CODES) {
      return undefined;
    }
    const name = `codes${pascal(readLastSegment(url))}`;
    constants.set(name, `const ${name} = ${JSON.stringify(codes)} as const;`);
    // One that the guide makes and takes whole is also of whoever writes a visit, once for each system.
    const list = pascal(readLastSegment(system?.url ?? ''));
    if (
      system?.url.startsWith(new URL('/', RDA).href) &&
      codes.length === all.length &&
      !constants.has(list)
    ) {
      constants.set(
        list,
        `/** The codes of \`${list}\`: ${system.url}. */
export const ${list}: CodeList<${codeType(name)}> = defineCodeList('${list}', '${system.url}', ${name});`,
      );
    }
    return { [CONSTANT]: name };
  };

  /**
   * The names of the profiles an element may point to. The first page of a document also says the types it
   * takes for which the guide has none.
   */
  const listTargets = ({ id, type = [] }: Element): string[] => {
    const named = type
      .flatMap(({ targetProfile = [] }) => targetProfile)
      .flatMap((target) => {
        const definition = findDefinition(target);
        if (definition) {
          return [guide.toName(definition)];
        }
        const name = HL7_PROFILES[target.split('|')[0] ?? ''] ?? readLastSegment(target);
        const isInComposition = id.startsWith('Composition.') && name !== 'Resource';
        return isInComposition && (name in fhir || name === 'VitalSigns') ? [name] : [];
      });
    return [...new Set(named)];
  };

  /** What one element of a snapshot says that FHIR does not, but for what is inside it. */
  const ownRule = (element: Element): Rule => {
    const { id, min, max, base, type = [], slicing, isModifier } = element;
    const only = readFixedValue(element);
    const [extension] = type.flatMap(({ code, profile }) => (code === 'Extension' ? (profile ?? []) : []));
    const targets = listTargets(element);
    const codes = nameCodes(element);
    const from = extension ? nameExtension(extension) : undefined;
    const taken = typesTaken(element);
    return {
      ...(from ? { from } : {}),
      ...(min > 0 ? { min } : {}),
      ...(max !== '*' && max !== base?.max ? { max: Number(max) } : {}),
      ...(only === undefined ? {} : { only }),
      ...(codes ? { codes } : {}),
      ...(targets.length > 0 ? { targets } : {}),
      ...(taken.length > 0 ? { types: taken } : {}),
      ...(slicing?.rules === 'closed' ? { closed: true } : {}),
      ...(isModifier && id.split('.').length === 2 ? { modifies: true } : {}),
    };
  };

  /** The type of the value at a place of an extension, and whether it is a code of a list that is not here. */
  const valueType = (
    elements: Element[],
    place: string,
    { parts = {} }: Rule,
  ): [string, boolean?] | undefined => {
    const held = elements.find(({ id }) => id === `${place}.value[x]`);
    const [type, another] = held?.type ?? [];
    if (!type || another || held?.max === '0') {
      return undefined;
    }
    const rule = parts[`value${pascal(type.code)}`];
    if (type.code === 'Coding' || type.code === 'CodeableConcept') {
      const codes = rule?.codes ?? rule?.parts?.coding?.codes;
      return codes ? [codeType(codes[CONSTANT])] : ['Coding', true];
    }
    const primitive = PRIMITIVES[type.code] ?? (/^[a-z]/v.test(type.code) ? 'string' : undefined);
    if (!primitive) {
      types.add(type.code);
    }
    return [primitive ?? type.code];
  };
  /** The type of what makes an extension: its value, or each of its parts by its name. */
  const extensionType = ({ snapshot: { element } }: Definition, rule: Rule): string | undefined => {
    const [own, isLong] = valueType(element, 'Extension', rule) ?? [];
    if (own) {
      return isLong ? 'CodeExtension' : `GuideExtension<${own}>`;
    }
    const parts = Object.entries(rule.parts?.extension?.slices ?? {}).flatMap(([name, part]) => {
      const place = `Extension.extension:${name}`;
      const { min = 0, max = '*' } = element.find(({ id }) => id === place) ?? {};
      const [type, isCoding] = valueType(element, place, part) ?? [];
      if (isCoding) {
        types.add('Coding');
      }
      const list = max === '1' ? type : `(${type})[]`;
      return type ? [`${name}${min > 0 ? '' : '?'}: ${list};`] : [];
    });
    return parts.length > 0 ? `GuideExtension<{ ${parts.join(' ')} }>` : undefined;
  };

  /** The constant with the rule of an extension of the guide, or one that knows its address alone. */
  const nameExtension = (address: string): Name => {
    const url = address.split('|')[0] ?? '';
    const definition = findDefinition(url);
    const name = `extension${pascal(readLastSegment(url)).replace(/^Extension/v, '')}`;
    if (!constants.has(name)) {
      constants.set(name, '');
      const rule = definition ? buildRule(definition) : {};
      const parts = { ...rule.parts, url: { min: 1, only: url } };
      // It goes after those it names.
      constants.delete(name);
      const type = definition && extensionType(definition, rule);
      const maker = `
/** The extension \`${readLastSegment(url)}\`: ${url}. */
export const ${name}: ${type} = defineExtension(${name}Rule);`;
      constants.set(
        name,
        `const ${name}Rule: ElementRule = ${rules.writeText({ ...rule, parts })};${type ? maker : ''}`,
      );
    }
    return { [CONSTANT]: `${name}Rule` };
  };

  /** The rule of a whole profile. */
  const buildRule = ({ snapshot }: Definition): Rule => {
    const [root, ...elements] = snapshot.element;
    const tree = new RuleTree(root?.id ?? '', ownRule);
    for (const element of elements) {
      tree.add(element);
    }
    return pruned(tree.whole);
  };

  const exported: string[] = [];
  const profileNames = new Set<string>();
  const writeProfile = (definition: Definition): string => {
    const { id, type, url } = definition;
    const name = guide.toName(definition);
    if (!profileNames.has(name)) {
      profileNames.add(name);
      schemas.add(type);
      const { parts = {} } = buildRule(definition);
      const periods = listPeriodRules(definition);
      const asked = Object.keys(periods).length > 0 ? `, periods: ${JSON.stringify(periods)}` : '';
      exported.push(
        `/** \`${type}\` as \`${id}\` asks for it: ${url}. */
export type ${name} = ${type};
export const ${name}: FhirSchema<${name}> = defineProfile(${type}, { name: '${name}', url: '${url}'${guide.renames ? ', renames' : ''}, parts: ${rules.writeFields(parts)}${asked} });`,
      );
    }
    return name;
  };

  /** The profiles of the guide that a profile points to, but for another document. */
  const listPointed = ({ snapshot }: Definition): Definition[] =>
    snapshot.element
      .flatMap(({ type = [] }) => type.flatMap(({ targetProfile = [] }) => targetProfile))
      .flatMap((address) => findDefinition(address) ?? [])
      .filter(({ type }) => type !== 'Composition');

  /** The types of resource that some elements point to, as a type of TypeScript. */
  const pointedTypes = (elements: Element[]): string => {
    const names = elements
      .flatMap(({ type = [] }) => type.flatMap(({ targetProfile = [] }) => targetProfile))
      .map(
        (address) =>
          findDefinition(address)?.type ??
          (HL7_PROFILES[address.split('|')[0] ?? ''] ? 'Observation' : readLastSegment(address)),
      )
      .map((type) => (type === 'Resource' ? 'FhirResource' : type));
    const all = names.includes('FhirResource') ? ['FhirResource'] : [...new Set(names)].toSorted();
    for (const type of all) {
      types.add(type);
    }
    return all.join(' | ');
  };
  /** The fields of a document, as an interface: what its first page names, and each of its sections. */
  const documentFields = ({ snapshot }: Definition): string[] => {
    const findElement = (id: string): Element | undefined =>
      snapshot.element.find((held) => held.id === `Composition.${id}`);
    const isAsked = (id: string): boolean => (findElement(id)?.min ?? 0) > 0;
    const arrayType = (type: string): string => (type.includes(' | ') ? `(${type})[]` : `${type}[]`);
    /** A field with what an editor says of it. */
    const said = (words: string, field: string): string => `/** ${words} */\n${field}`;
    const only = readFixedValue(findElement('status') ?? ({} as Element));
    const author = pointedTypes([findElement('author')].flatMap((held) => held ?? []));
    const refused = ['encounter', 'relatesTo'].filter((id) => findElement(id)?.max === '0');
    if (isAsked('encounter')) {
      types.add('Encounter');
    }
    if (isAsked('custodian')) {
      types.add('Organization');
    }
    if (isAsked('event')) {
      types.add('CompositionEvent');
    }
    const heading = [
      ...(guide.registeredIds
        ? []
        : [
            said(
              'Where your FHIR resources are, such as `https://api.acme.example/fhir`: the document names each by its address.',
              'url: string;',
            ),
          ]),
      ...(typeof only === 'string' ? [said('The one that the guide takes.', `status: '${only}';`)] : []),
      ...refused.map((id) => said('The guide has no place for it.', `${id}?: never;`)),
      ...(isAsked('encounter') ? [said('The visit it tells of.', 'encounter: Encounter;')] : []),
      said('Who wrote it.', `author: ${arrayType(author)};`),
      ...(isAsked('custodian') ? [said('The clinic that keeps it.', 'custodian: Organization;')] : []),
      ...(isAsked('event')
        ? [said('The care it tells of, and when it was.', 'event: CompositionEvent[];')]
        : []),
    ];
    const sections = snapshot.element.filter(
      ({ id, max }) => /^Composition\.section:\w+$/v.test(id) && max !== '0',
    );
    return [
      ...heading,
      ...sections.map(({ id, min }) => {
        const name = id.slice('Composition.'.length);
        const field = readLastSegment(
          name.replace(/^section:section(.)/v, (_whole, first: string) => first.toLowerCase()),
        );
        const entry = findElement(`${name}.entry`);
        const entries = snapshot.element.filter(
          (held) =>
            held.id === `Composition.${name}.entry` ||
            new RegExp(`^Composition\\.${name}\\.entry:\\w+$`, 'v').test(held.id),
        );
        const sliced = entries.filter((held) => held.id !== entry?.id);
        const type = arrayType(pointedTypes(sliced.length > 0 ? sliced : entries));
        // When the guide fixes the reason, an empty list says it.
        const fixedReason = readFixedValue(findElement(`${name}.emptyReason.coding.code`) ?? ({} as Element));
        const takesReason =
          findElement(`${name}.emptyReason`)?.max !== '0' && entry?.min === 0 && fixedReason === undefined;
        const code = readFixedValue(findElement(`${name}.code`) ?? ({} as Element)) as
          | { coding?: Concept[] }
          | undefined;
        const [coding] = code?.coding ?? [];
        const words = coding ? `/** ${coding.display ?? pascal(field)}: LOINC \`${coding.code}\`. */\n` : '';
        return `${words}${field}${min > 0 ? '' : '?'}: ${type}${takesReason ? ' | EmptyReason' : ''};`;
      }),
    ];
  };

  const writeDocument = (name: string, id: string): void => {
    const bundle = [...definitions.values()].find((held) => held.id === id);
    const elements = bundle?.snapshot.element ?? [];
    const findDefinitions = (addresses: string[]): Definition[] =>
      addresses.flatMap((address) => findDefinition(address) ?? []);
    const entries = listEntries(elements);
    const others = entries.filter(({ code }) => code !== 'Composition');
    const [first] = entries.flatMap(({ code, profile }) =>
      code === 'Composition' ? findDefinitions(profile) : [],
    );
    if (!first || !bundle) {
      throw new Error(`${id} has no Composition.`);
    }
    const composition = writeProfile(first);
    const { url } = bundle;
    const { short = '' } = first.snapshot.element.find((held) => held.id === 'Composition.title') ?? {};
    const listed = others.flatMap(({ code, profile }): (Definition | string)[] => {
      const known = findDefinitions(profile);
      const ofHl7 = profile.flatMap((address) => HL7_PROFILES[address.split('|')[0] ?? ''] ?? []);
      const isBare = known.length + ofHl7.length === 0 && code !== 'Resource';
      if (isBare) {
        schemas.add(code);
      }
      return isBare ? [code] : [...known, ...ofHl7];
    });
    const required = others.flatMap(({ profile, isAsked }) =>
      isAsked ? findDefinitions(profile).slice(0, 1).map(guide.toName) : [],
    );
    // The Composition points to some that the list of the Bundle does not name, such as the Encounter of the RDA.
    const pointed = listPointed(first);
    pointed.push(...pointed.filter(({ type }) => type === 'Encounter').flatMap(listPointed));
    const profiles = [...listed, ...pointed].map((held) =>
      typeof held === 'string' ? held : writeProfile(held),
    );
    const isClosed = elements.find((held) => held.id === 'Bundle.entry')?.slicing?.rules === 'closed';
    const identifier = elements.find((held) => held.id === 'Bundle.identifier.system');
    const system = identifier && readFixedValue(identifier);
    exported.push(
      `/** What the document \`${id}\` is written of: ${url}. */
export interface ${name} extends DocumentParts {
${documentFields(first).join('\n')}
}
export const ${name}: DocumentSchema<${name}> = defineDocument({ name: '${name}', url: '${url}', title: ${JSON.stringify(guide.documentTitle(short))}, composition: ${composition}, profiles: [${[...new Set(profiles)].join(', ')}], required: ${JSON.stringify(required)}${isClosed ? ', closed: true' : ''}${guide.registeredIds ? ', registeredId' : ''}${system ? `, identifierSystem: ${JSON.stringify(system)}` : ''}${guide.emptyText ? `, emptyText: ${JSON.stringify(guide.emptyText)}` : ''} });`,
    );
  };

  for (const [name, bundle] of Object.entries(guide.documents)) {
    writeDocument(name, bundle);
  }
  for (const definition of definitions.values()) {
    if (guide.profiles(definition)) {
      writeProfile(definition);
    }
  }
  rules.write([...constants.values(), ...exported]);
  const all = rules.written;
  const isNamed = (name: string): boolean => all.some((text) => text.includes(name));
  const renames = `/** What the guide names in another way than HL7 and WHO do. */
const renames = ${JSON.stringify(guide.renames)};`;
  const shorthands = ['ABSENT', 'fixed', 'REQUIRED'].filter((name) => isNamed(name));
  const kinds = ['GuideExtension', 'CodeExtension'].filter((name) => isNamed(`: ${name}`));
  const kebab = (type: string): string => type.replaceAll(/\B[A-Z]/gv, '-$&').toLowerCase();
  const imported = [...schemas].toSorted().map((type) => `import { ${type} } from '../r4/${kebab(type)}';`);
  const typed = [...types].filter((type) => !schemas.has(type)).toSorted();
  const documents = Object.keys(guide.documents).length > 0;
  return `/**
 * ${guide.about}
 *
 * Written by scripts/generate-guides.ts from version ${guide.version} (${guide.license}): its rules, codes, addresses and
 * titles, and none of its descriptions. Edit the script, not this file.
 */
${typed.length > 0 ? `import type { ${typed.join(', ')} } from 'fhir/r4';\n` : ''}
import type { FhirSchema } from '../fhir-object';
${imported.join('\n')}
${documents ? `import { defineDocument } from './document/document';\nimport type { DocumentParts, DocumentSchema } from './document/parts';\n` : ''}${kinds.length > 0 ? `import { defineExtension } from './extension';\nimport type { ${kinds.toSorted().join(', ')} } from './extension';\n` : ''}${isNamed('defineCodeList(') ? "import { defineCodeList } from './code-list';\nimport type { CodeList } from './code-list';\n" : ''}import { defineProfile } from './profile';
${guide.registeredIds ? `import { registeredId } from '${guide.registeredIds}';\n` : ''}${shorthands.length > 0 ? `import { ${shorthands.join(', ')} } from './rules';\n` : ''}import type { ElementRule } from './rules';
${isNamed('EmptyReason;') ? "import type { EmptyReason } from './section';\n" : ''}${isNamed(' VitalSigns,') ? "import { VitalSigns } from './vital-signs';\n" : ''}
${[...(guide.renames ? [renames] : []), ...all].join('\n')}
`;
};

mkdirSync(OUTPUT, { recursive: true });
for (const [name, guide] of Object.entries(GUIDES)) {
  const resources = await readDefinitions(name, guide);
  const versions = new Set(
    resources.flatMap((held) => (held.resourceType === 'StructureDefinition' ? [held.version] : [])),
  );
  if (!versions.has(guide.version)) {
    throw new Error(`${name} is now ${[...versions].join(', ')}, and this script knows ${guide.version}.`);
  }
  writeFileSync(join(OUTPUT, guide.file), writeModule(guide, resources));
}
const formatted = spawnSync('bun', ['fmt', OUTPUT], { stdio: 'inherit' });
process.exitCode = formatted.status ?? 1;
