/**
 * Writes `packages/nube/src/fhir/guides/` from the implementation guides that say how FHIR is written in a
 * place: Colombia's RDA, US Core and the International Patient Summary. Of each profile it keeps what a
 * program needs to write a resource as the guide asks: which elements it must have, which it has no place
 * for, and the values, codes and addresses the guide fixes. No text that explains them is copied. Run `bun
 * scripts/generate-guides.ts` after changing it, and commit what it writes. It downloads each guide from its
 * publisher, and stops when one has a new version.
 */
/* oxlint-disable max-classes-per-file -- The tree of a profile, and the text of a module. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
  min: number;
  max: string;
  base?: { path: string; min: number; max: string };
  type?: ElementType[];
  slicing?: { rules?: string };
  isModifier?: boolean;
  binding?: { strength: string; valueSet?: string };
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
  nameOf: (definition: Definition) => string;
  /** The profiles it writes on their own, beside those of its documents. */
  profiles: (definition: Definition) => boolean;
  /** Its documents: the name each is exported by, its Bundle, and the section of the conditions that are over. */
  documents: Record<string, { bundle: string; past?: string }>;
  /** The names the guide gives to what Nube names as HL7 or WHO do. */
  renames?: Record<string, string>;
}

const pascal = (text: string): string =>
  text
    .split(/[^A-Za-z0-9]+/u)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
/** A name with the capitals its publisher gives it: `PractitionerRole`, of `us-core-practitionerrole`. */
const casedAs = (text: string, name: string, type: string): string => {
  const at = name.toLowerCase().indexOf(text.toLowerCase());
  return at === -1 ? text.replace(new RegExp(type, 'iu'), type) : name.slice(at, at + text.length);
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
    nameOf: ({ id }) => id,
    profiles: () => false,
    documents: {
      AmbulatoryRDA: { bundle: 'BundleAmbulatoryRDA' },
      EmergencyRDA: { bundle: 'BundleEmergencyRDA' },
      HospitalizationRDA: { bundle: 'BundleHospitalizationRDA' },
      PatientStatementRDA: { bundle: 'BundlePatientStatementRDA' },
    },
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
    nameOf: ({ id, name, type }) => `${casedAs(pascal(id.replace('-uv-ips', '')), name, type)}IPS`,
    profiles: () => false,
    documents: { SummaryIPS: { bundle: 'Bundle-uv-ips', past: 'sectionPastProblems' } },
  },
  'united-states': {
    file: 'united-states.ts',
    about: 'US Core, what every health record of the United States answers in FHIR: its profiles.',
    version: '9.0.0',
    source: { package: 'https://hl7.org/fhir/us/core/STU9/package.tgz' },
    license: 'HL7, CC0 1.0',
    nameOf: ({ id, name, type }) => `UsCore${casedAs(pascal(id.replace('us-core-', '')), name, type)}`,
    profiles: ({ type }) => type !== 'Extension',
    documents: {},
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
      (file) => JSON.parse(readFileSync(join(folder, file), 'utf-8').replace(/^\u{FEFF}/u, '')) as Resource,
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
      writeFileSync(join(folder, file), Buffer.from(await answer.arrayBuffer()));
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, take));
};
/** Every definition of a guide, as its publisher answers it now. */
const definitionsOf = async (name: string, { source }: Guide): Promise<Resource[]> => {
  const folder = mkdtempSync(join(tmpdir(), `${name}-`));
  try {
    if ('package' in source) {
      await download(source.package.replace(/\/[^/]*$/u, ''), folder, ['package.tgz']);
      if (spawnSync('tar', ['-xzf', 'package.tgz'], { cwd: folder }).status !== 0) {
        throw new Error(`tar could not open ${source.package}.`);
      }
      return readFolder(join(folder, 'package'));
    }
    const index = await (await fetch(`${source.site}/artifacts.html`)).text();
    const listed = index.matchAll(/href="((?:StructureDefinition|ValueSet|CodeSystem)-[^"]+)\.html"/gu);
    await download(source.site, folder, [...new Set([...listed].map(([, id]) => `${id}.json`))]);
    return readFolder(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
};

const lastOf = (address: string): string => address.split('|')[0]?.split('/').at(-1) ?? '';
/** Whether a type is one value, which has its extensions beside it: a `code` or a `date`, and not a `Coding`. */
const isPrimitive = ({ type }: Element): boolean =>
  type?.length === 1 && /^(?:[a-z]|http:)/u.test(type[0]?.code ?? '') && type[0]?.code !== 'xhtml';
const fixedOf = (element: Element): unknown =>
  Object.entries(element).find(([key]) => /^(?:fixed|pattern)[A-Z]/u.test(key))?.[1];
const isEmpty = (rule: Rule): boolean =>
  Object.keys(rule).every((key) => key === 'list' || key === 'modifies' || (key === 'min' && rule.min === 0));

/** The types FHIR lets a choice have, by its place in its own type: `Observation.value[x]`. */
const choicesAt = (path: string): string[] => {
  const [type = '', ...names] = path.split('.');
  const choice = names.pop()?.replace('[x]', '') ?? '';
  let held = (fhir as unknown as Record<string, Shape | undefined>)[type];
  for (const name of names) {
    held = held?.properties?.[name];
    held = held?.items ?? held;
  }
  return Object.keys(held?.properties ?? {}).flatMap((name) =>
    new RegExp(`^${choice}[A-Z]`, 'u').test(name) ? [name.slice(choice.length)] : [],
  );
};

/** What the elements of a list have in common, given to a slice that does not say it again. */
const withCommon = (ofList: Record<string, Rule>, slice: Rule): Rule =>
  Object.keys(ofList).length === 0 ? slice : { ...slice, parts: { ...ofList, ...slice.parts } };

/** A rule without what says nothing, and with the code of each coding whose system the guide fixes. */
const pruned = ({ parts: fields = {}, slices: kinds = {}, ...own }: Rule): Rule => {
  const parts = Object.fromEntries(
    Object.entries(fields).flatMap(([name, part]) => {
      const kept = pruned(part);
      return isEmpty(kept) ? [] : [[name, kept]];
    }),
  );
  if (parts['system']?.only !== undefined && parts['value'] === undefined) {
    parts['code'] = { min: 1, ...parts['code'] };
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
  readonly #ruleOf: (element: Element) => Rule;

  constructor(root: string, ruleOf: (element: Element) => Rule) {
    this.#rules = new Map([[root, this.whole]]);
    this.#ruleOf = ruleOf;
  }

  add(element: Element): void {
    const { id } = element;
    const at = id.lastIndexOf('.');
    const [field = '', slice] = id.slice(at + 1).split(/:(.*)/su);
    const owner = this.#ownerOf(id.slice(0, at), field);
    const holder = owner === undefined ? undefined : this.#rules.get(owner);
    if (!holder || (holder === this.whole && field === 'meta')) {
      return;
    }
    if (isPrimitive(element)) {
      this.#primitives.add(id);
    }
    const rule = this.#ruleOf(element);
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
    parts[field.replace('[x]', pascal(lastOf(type.code)))] = inner;
    this.#rules.set(place, inner);
  }

  /**
   * Where what is inside an element goes: the extensions of a primitive value, such as those of `gender`, are
   * in `_gender`.
   */
  #ownerOf(owner: string, field: string): string | undefined {
    if (!this.#primitives.has(owner)) {
      return owner;
    }
    const [, outer = '', name = ''] = /^(.*)\.([^.]+)$/su.exec(owner) ?? [];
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
const entriesOf = (elements: Element[]): { code: string; profile: string[]; isAsked: boolean }[] =>
  elements
    .filter(({ id }) => /^Bundle\.entry:[^.]+$/u.test(id))
    .flatMap(({ id, min }) => {
      const { type = [] } = elements.find((element) => element.id === `${id}.resource`) ?? {};
      return type.map(({ code, profile = [] }) => ({ code, profile, isAsked: min > 0 }));
    });

/** The place of a rule in the text of what holds it, by its number: `«12»`. */
const PLACE = /«(\d+)»/gu;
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
    const text = this.textOf(rule);
    const number = this.#numbers.get(text) ?? this.#texts.push(text) - 1;
    this.#numbers.set(text, number);
    this.#fields[number] ??= field.replaceAll(/\[x\]|\W|^_/gu, '');
    return `«${number}»`;
  }

  /** What an element holds, as the text of a literal, with a place for each rule inside it. */
  textOf(held: object): string {
    const fields = Object.entries(held).map(([key, inner]: [string, unknown]) => {
      if (key === 'parts' || key === 'slices') {
        return `${key}: ${this.fieldsOf(inner as Record<string, Rule>)}`;
      }
      const isName = typeof inner === 'object' && inner !== null && CONSTANT in inner;
      return `${key}: ${isName ? String(inner[CONSTANT]) : JSON.stringify(inner)}`;
    });
    return `{ ${fields.join(', ')} }`;
  }

  /** Rules by the name of their field, as the text of a literal. */
  fieldsOf(rules: Record<string, Rule>): string {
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

/** A guide as the text of its module. */
const moduleOf = (guide: Guide, resources: Resource[]): string => {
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
  const definitionOf = (address: string): Definition | undefined =>
    definitions.get(address.split('|')[0] ?? '');
  const rules = new RuleTexts();
  /** The constants of the module that its profiles name, each after those it names itself. */
  const constants = new Map<string, string>();

  /** The constant with the codes of a short list that the guide closes, each with its name. */
  const codesOf = ({ binding }: Element): Name | undefined => {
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
    const name = `codes${pascal(lastOf(url))}`;
    constants.set(name, `const ${name}: Codes = ${JSON.stringify(codes)};`);
    return { [CONSTANT]: name };
  };

  /**
   * The names of the profiles an element may point to. A section also says the types it takes for which the
   * guide has none.
   */
  const targetsOf = ({ id, type = [] }: Element): string[] => {
    const named = type
      .flatMap(({ targetProfile = [] }) => targetProfile)
      .flatMap((target) => {
        const definition = definitionOf(target);
        if (definition) {
          return [guide.nameOf(definition)];
        }
        const name = HL7_PROFILES[target.split('|')[0] ?? ''] ?? lastOf(target);
        const isOfSection = id.includes('.section') && name !== 'Resource';
        return isOfSection && (name in fhir || name === 'VitalSigns') ? [name] : [];
      });
    return [...new Set(named)];
  };

  /** What one element of a snapshot says that FHIR does not, but for what is inside it. */
  const ownRule = (element: Element): Rule => {
    const { id, min, max, base, type = [], slicing, isModifier } = element;
    const only = fixedOf(element);
    const [extension] = type.flatMap(({ code, profile }) => (code === 'Extension' ? (profile ?? []) : []));
    const targets = targetsOf(element);
    const codes = codesOf(element);
    const from = extension ? extensionOf(extension) : undefined;
    const types = id.endsWith('[x]') && max !== '0' ? type.map(({ code }) => pascal(lastOf(code))) : [];
    return {
      ...(from ? { from } : {}),
      ...(min > 0 ? { min } : {}),
      ...(max !== '*' && max !== base?.max ? { max: Number(max) } : {}),
      ...(only === undefined ? {} : { only }),
      ...(codes ? { codes } : {}),
      ...(targets.length > 0 ? { targets } : {}),
      ...(types.length > 0 && types.length < choicesAt(base?.path ?? '').length ? { types } : {}),
      ...(slicing?.rules === 'closed' ? { closed: true } : {}),
      ...(isModifier && id.split('.').length === 2 ? { modifies: true } : {}),
    };
  };

  /** The constant with the rule of an extension of the guide, or one that knows its address alone. */
  const extensionOf = (address: string): Name => {
    const url = address.split('|')[0] ?? '';
    const definition = definitionOf(url);
    const name = `Extension${pascal(lastOf(url)).replace(/^Extension/u, '')}`;
    if (!constants.has(name)) {
      constants.set(name, '');
      const rule = definition ? ruleOf(definition) : {};
      const parts = { ...rule.parts, url: { min: 1, only: url } };
      // It goes after those it names.
      constants.delete(name);
      constants.set(
        name,
        `/** The extension \`${lastOf(url)}\`: ${url}. */
export const ${name}: ExtensionProfile = defineExtension(${rules.textOf({ ...rule, parts })});`,
      );
    }
    return { [CONSTANT]: name };
  };

  /** The rule of a whole profile. */
  const ruleOf = ({ snapshot }: Definition): Rule => {
    const [root, ...elements] = snapshot.element;
    const tree = new RuleTree(root?.id ?? '', ownRule);
    for (const element of elements) {
      tree.add(element);
    }
    return pruned(tree.whole);
  };

  const exported: string[] = [];
  const types = new Set<string>();
  const profileNames = new Set<string>();
  const writeProfile = (definition: Definition): string => {
    const { id, type, url } = definition;
    const name = guide.nameOf(definition);
    if (!profileNames.has(name)) {
      profileNames.add(name);
      types.add(type);
      const { parts = {} } = ruleOf(definition);
      exported.push(
        `/** \`${type}\` as \`${id}\` asks for it: ${url}. */
export const ${name}: Profile<${type}> = defineProfile({ name: '${name}', resourceType: '${type}', url: '${url}'${guide.renames ? ', renames' : ''}, parts: ${rules.fieldsOf(parts)} });`,
      );
    }
    return name;
  };

  /** The profiles of the guide that a profile points to, but for another document. */
  const pointedBy = ({ snapshot }: Definition): Definition[] =>
    snapshot.element
      .flatMap(({ type = [] }) => type.flatMap(({ targetProfile = [] }) => targetProfile))
      .flatMap((address) => definitionOf(address) ?? [])
      .filter(({ type }) => type !== 'Composition');

  const writeDocument = (name: string, id: string, past?: string): void => {
    const elements = [...definitions.values()].find((held) => held.id === id)?.snapshot.element ?? [];
    const definitionsAt = (addresses: string[]): Definition[] =>
      addresses.flatMap((address) => definitionOf(address) ?? []);
    const entries = entriesOf(elements);
    const others = entries.filter(({ code }) => code !== 'Composition');
    const [first] = entries.flatMap(({ code, profile }) =>
      code === 'Composition' ? definitionsAt(profile) : [],
    );
    if (!first) {
      throw new Error(`${id} has no Composition.`);
    }
    const composition = writeProfile(first);
    const listed = others.flatMap(({ code, profile }): (Definition | string)[] => {
      const known = definitionsAt(profile);
      const ofHl7 = profile.flatMap((address) => HL7_PROFILES[address.split('|')[0] ?? ''] ?? []);
      const isBare = known.length + ofHl7.length === 0 && code !== 'Resource';
      return isBare ? [`'${code}'`] : [...known, ...ofHl7];
    });
    const required = others.flatMap(({ profile, isAsked }) =>
      isAsked ? definitionsAt(profile).slice(0, 1).map(guide.nameOf) : [],
    );
    // The Composition points to some that the list of the Bundle does not name, such as the Encounter of the RDA.
    const pointed = pointedBy(first);
    pointed.push(...pointed.filter(({ type }) => type === 'Encounter').flatMap(pointedBy));
    const profiles = [...listed, ...pointed].map((held) =>
      typeof held === 'string' ? held : writeProfile(held),
    );
    const isClosed = elements.find((held) => held.id === 'Bundle.entry')?.slicing?.rules === 'closed';
    const identifier = elements.find((held) => held.id === 'Bundle.identifier.system');
    const system = identifier && fixedOf(identifier);
    exported.push(
      `/** The document \`${id}\`, with the profile of each resource it takes. */
export const ${name}: DocumentGuide = defineDocument({ name: '${name}', composition: ${composition}, profiles: [${[...new Set(profiles)].join(', ')}], required: ${JSON.stringify(required)}${isClosed ? ', closed: true' : ''}${past ? `, past: '${past}'` : ''}${system ? `, identifierSystem: ${JSON.stringify(system)}` : ''} });`,
    );
  };

  for (const [name, { bundle, past }] of Object.entries(guide.documents)) {
    writeDocument(name, bundle, past);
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
  const documents = isNamed(': DocumentGuide');
  const makers = ['defineProfile', ...(isNamed(' VitalSigns,') ? ['VitalSigns'] : [])];
  return `/**
 * ${guide.about}
 *
 * Written by scripts/generate-guides.ts from version ${guide.version} (${guide.license}): its rules, codes and addresses, and none
 * of its texts. Edit the script, not this file.
 */
import type { ${[...types].toSorted().join(', ')} } from 'fhir/r4';

${documents ? `import { defineDocument } from './document';\nimport type { DocumentGuide } from './document';\n` : ''}import { defineExtension } from './extension';
import type { ExtensionProfile } from './extension';
import { ${makers.join(', ')} } from './profile';
import type { Profile } from './profile';
import type { ${isNamed(': Codes') ? 'Codes, ' : ''}ElementRule } from './rules';

${[...(guide.renames ? [renames] : []), ...all].join('\n')}
`;
};

mkdirSync(OUTPUT, { recursive: true });
for (const [name, guide] of Object.entries(GUIDES)) {
  const resources = await definitionsOf(name, guide);
  const versions = new Set(
    resources.flatMap((held) => (held.resourceType === 'StructureDefinition' ? [held.version] : [])),
  );
  if (!versions.has(guide.version)) {
    throw new Error(`${name} is now ${[...versions].join(', ')}, and this script knows ${guide.version}.`);
  }
  writeFileSync(join(OUTPUT, guide.file), moduleOf(guide, resources));
}
const formatted = spawnSync('vp', ['check', '--fix', OUTPUT], { stdio: 'inherit' });
process.exitCode = formatted.status ?? 1;
