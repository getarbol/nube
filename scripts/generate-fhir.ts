/**
 * Writes `packages/nube/src/fhir/r4/` from the definitions HL7 publishes of FHIR R4 (4.0.1), which are in the public domain
 * (CC0): each datatype and each resource as a TypeScript type and as its schema. Run `bun scripts/generate-fhir.ts` after
 * changing it, and commit what it writes. The definitions are read from the folder of the first argument, or downloaded.
 */
/* oxlint-disable max-classes-per-file -- A module being written, and one type of it. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SOURCE = 'https://hl7.org/fhir/R4/definitions.json.zip';
const SOURCE_SHA256 = 'ecd74b1d57d86869992b4171e490d1a3fcebb8877110756b73f7be0f7159f534';
const OUTPUT = 'packages/nube/src/fhir/r4';
const HEADER =
  '// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.\n';

interface ElementType {
  code: string;
  targetProfile?: string[];
}
interface Element {
  path: string;
  short?: string;
  definition?: string;
  min: number;
  max: string;
  type?: ElementType[];
  contentReference?: string;
  binding?: { strength: string; valueSet?: string };
}
interface Definition {
  resourceType: 'StructureDefinition';
  id: string;
  kind: string;
  abstract: boolean;
  derivation?: string;
  baseDefinition?: string;
  description?: string;
  snapshot: { element: Element[] };
}
interface Concept {
  code: string;
  concept?: Concept[];
}
interface CodeSystem {
  resourceType: 'CodeSystem';
  url: string;
  content: string;
  concept?: Concept[];
}
interface Included {
  system?: string;
  concept?: Concept[];
  filter?: unknown[];
  valueSet?: string[];
}
interface ValueSet {
  resourceType: 'ValueSet';
  url: string;
  compose?: { include: Included[]; exclude?: Included[] };
}
type Entry = { resource: Definition | CodeSystem | ValueSet | { resourceType: 'Other' } };

/** The folder of the definitions: the one given, or a new one with what HL7 publishes. */
const downloaded = async (): Promise<string> => {
  const folder = mkdtempSync(join(tmpdir(), 'fhir-'));
  const bytes = Buffer.from(await (await fetch(SOURCE)).arrayBuffer());
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== SOURCE_SHA256) {
    throw new Error(`${SOURCE} is another file than the one this script was written for: ${digest}.`);
  }
  writeFileSync(join(folder, 'definitions.zip'), bytes);
  const { status } = spawnSync('unzip', ['-qo', 'definitions.zip'], { cwd: folder });
  if (status !== 0) {
    throw new Error('unzip could not open the definitions.');
  }
  return folder;
};

const folder = process.argv[2] ?? (await downloaded());
const readDefinitions = (file: string) =>
  (JSON.parse(readFileSync(join(folder, file), 'utf-8')) as { entry: Entry[] }).entry.map(
    ({ resource }) => resource
  );
const isDefinition = (resource: Entry['resource']): resource is Definition =>
  resource.resourceType === 'StructureDefinition' && resource.derivation !== 'constraint';
const terms = ['valuesets.json', 'v3-codesystems.json', 'v2-tables.json'].flatMap(readDefinitions);
const systems = new Map(
  terms.flatMap((term) => (term.resourceType === 'CodeSystem' ? [[term.url, term] as const] : []))
);
const valueSets = new Map(
  terms.flatMap((term) => (term.resourceType === 'ValueSet' ? [[term.url, term] as const] : []))
);
const types = readDefinitions('profiles-types.json').filter(isDefinition);
const resources = readDefinitions('profiles-resources.json')
  .filter(isDefinition)
  .filter(({ kind, abstract }) => kind === 'resource' && !abstract);
const primitives = new Set(types.filter(({ kind }) => kind === 'primitive-type').map(({ id }) => id));
/** Those that are a `Quantity` with a rule about its unit: in JSON, one more `Quantity`. */
const quantities = new Set(
  types.filter(({ baseDefinition }) => baseDefinition?.endsWith('/Quantity')).map(({ id }) => id)
);
/** The lists that hold resources, or the codes of a system: no part of what a resource says. */
const COLLECTIONS = new Set([
  'Bundle.entry',
  'List.entry',
  'CodeSystem.concept',
  'ValueSet.expansion.contains',
]);
/** What the hand-written modules declare, or the resources are built on. */
const APART = new Set(['Element', 'BackboneElement', 'Extension']);

const everyCode = (concepts: Concept[]): string[] =>
  concepts.flatMap(({ code, concept }) => [code, ...everyCode(concept ?? [])]);
/** The codes that one part of a value set includes, each list with its system, or undefined for one whose codes nobody lists there. */
const includedCodes = ({ system, concept, filter, valueSet }: Included): [string, string[]][] | undefined => {
  if (valueSet && !system) {
    const nested = valueSet.map((held) => codesOf(held));
    return nested.includes(undefined) ? undefined : nested.flatMap((held) => [...(held ?? [])]);
  }
  const known = systems.get(system ?? '');
  const list = concept ?? (known?.content === 'complete' ? known.concept : undefined);
  return filter || valueSet || !system || !list ? undefined : [[system, everyCode(list)]];
};
/** The codes of a value set by their system, or undefined for one whose codes nobody lists there. */
const codesOf = (reference: string | undefined): Map<string, string[]> | undefined => {
  const compose = valueSets.get(reference?.split('|')[0] ?? '')?.compose;
  if (!compose || compose.exclude) {
    return undefined;
  }
  const codes = new Map<string, string[]>();
  for (const part of compose.include) {
    const included = includedCodes(part);
    if (!included) {
      return undefined;
    }
    for (const [system, list] of included) {
      codes.set(system, [...(codes.get(system) ?? []), ...list]);
    }
  }
  return codes;
};
/** The longest list of codes a schema carries: that of the types of FHIR is the longest it closes. */
const MOST_CODES = 300;

const quoted = (text: string): string => JSON.stringify(text);
const upperFirst = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
/** The first sentence of a text, in one line. */
const firstSentence = (text: string): string => {
  const line = text
    .replaceAll(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replaceAll(/\s+/g, ' ')
    .trim();
  return /^.*?[^.\s]{3,}\.(?=\s+[A-Z(])/.exec(line)?.[0] ?? line;
};
/** What a field is: HL7's short text, or its definition where the short one lists codes. */
const describe = ({ short = '', definition = '', type = [] }: Element): string => {
  const text = firstSentence(!short || short.includes('|') ? definition || short : short);
  const targets = type
    .flatMap(({ targetProfile = [] }) => targetProfile)
    .map((profile) => profile.split('/').at(-1) ?? '')
    .filter((name) => name !== 'Resource');
  const ending = /[.?!:]$/.test(text) ? text : `${text}.`;
  return targets.length > 0 ? `${ending} Refers to: ${[...new Set(targets)].join(', ')}.` : ending;
};
const comment = (text: string, indent = ''): string => `${indent}/** ${text.replaceAll('*/', '* /')} */\n`;

/** What one field holds, in TypeScript and in the schema. */
interface Held {
  type: string;
  schema: string;
}
const PRIMITIVE_TYPES: Record<string, string> = {
  boolean: 'boolean',
  decimal: 'number',
  integer: 'number',
  unsignedInt: 'number',
  positiveInt: 'number',
};
const literal = (codes: string[]) => codes.map(quoted);

/** One module being written: the names it takes from others, and the parts it declares. */
class Module {
  readonly fields = new Set<string>();
  readonly builders = new Set<string>();
  readonly datatypes = new Set<string>();
  readonly parts: string[] = [];

  /** What a type of an element is. */
  held({ code }: ElementType, { binding, path }: Element): Held {
    if (path.endsWith('.id') || code.startsWith('http://hl7.org/fhirpath/')) {
      this.fields.add('string');
      return { type: 'string', schema: 'string' };
    }
    const codes = binding?.strength === 'required' ? codesOf(binding.valueSet) : undefined;
    const count = [...(codes?.values() ?? [])].flat().length;
    const isListed = codes !== undefined && count > 0 && count <= MOST_CODES;
    if (primitives.has(code)) {
      if (code === 'code' && isListed) {
        const list = [...new Set([...codes.values()].flat())];
        this.fields.add('oneOf');
        return { type: literal(list).join(' | '), schema: `oneOf(${literal(list).join(', ')})` };
      }
      this.fields.add(code);
      return { type: PRIMITIVE_TYPES[code] ?? 'string', schema: code };
    }
    const name = quantities.has(code) ? 'Quantity' : code;
    this.datatypes.add(name);
    if (code === 'Resource') {
      return { type: 'AnyResource', schema: 'Resource' };
    }
    if (isListed && (code === 'CodeableConcept' || code === 'Coding')) {
      this.fields.add('bound');
      const lists = [...codes].map(([system, list]) => `${quoted(system)}: [${literal(list).join(', ')}]`);
      return { type: name, schema: `bound(${name}, { ${lists.join(', ')} })` };
    }
    return { type: name, schema: name };
  }
}

/** The name of a part of a type, such as `EncounterParticipant` for `Encounter.participant`. */
const nameOf = (path: string): string => path.split('.').map(upperFirst).join('');
/** The paths whose type holds one it is inside of, though not itself: alone, their schema would name what it lacks. */
const dependent = new Set<string>();
const taken = new Map<string, string>();

const INHERITED = ['id', 'extension', 'modifierExtension'];
const OF_RESOURCE = [...INHERITED, 'meta', 'implicitRules', 'language', 'text', 'contained'];
/** What a type is built on, by the function that builds its schema. */
const BASES: Record<string, string> = {
  element: 'BaseElement',
  backbone: 'BackboneElement',
  domainResource: 'DomainResource',
  baseResource: 'BaseResource',
};

/** One type being written, and what a module says of it. */
interface Declared {
  path: string;
  description: string;
  builder: string;
}

/** One type: each of its fields, in TypeScript and in the schema, and the rules that no field says alone. */
class Declaration {
  readonly #module: Module;
  readonly #elements: Element[];
  readonly #type: Declared;
  readonly #members: string[] = [];
  readonly #fields: string[] = [];
  readonly #required: string[] = [];
  readonly #choices = new Map<string, string[]>();
  readonly #requiredChoices = new Map<string, string[]>();

  constructor(module: Module, elements: Element[], type: Declared) {
    this.#module = module;
    this.#elements = elements;
    this.#type = type;
  }

  get #isResource(): boolean {
    return this.#type.builder.endsWith('Resource');
  }

  /** The elements that are fields of this type, without those its base has. */
  #own(): Element[] {
    const { path } = this.#type;
    const ofBase = this.#isResource ? OF_RESOURCE : INHERITED;
    return this.#elements.filter((element) => {
      const field = element.path.slice(path.length + 1);
      const isField = element.path.startsWith(`${path}.`) && !field.includes('.');
      return isField && !ofBase.includes(field) && element.max !== '0';
    });
  }

  /** One field, named `as`. */
  #add(element: Element, as: string, { type, schema }: Held, isPrimitive: boolean): void {
    const text = describe(element);
    const isList = element.max !== '1';
    const isRequired = element.min > 0 && !element.path.endsWith('[x]');
    const listed = type.includes(' | ') ? `(${type})[]` : `${type}[]`;
    this.#members.push(`${comment(text, '  ')}  ${as}${isRequired ? '' : '?'}: ${isList ? listed : type};`);
    if (isPrimitive) {
      this.#module.datatypes.add('Element');
      this.#members.push(
        `${comment(`The id and the extensions of ${as}.`, '  ')}  _${as}?: ${isList ? '(Element | null)[]' : 'Element'};`
      );
    }
    const listHolder = COLLECTIONS.has(element.path) ? 'collection' : 'many';
    const holder = isList ? listHolder : 'one';
    this.#module.fields.add(holder);
    this.#fields.push(`  ${as}: ${holder}(${schema}, ${quoted(text)}),`);
    if (isRequired) {
      this.#required.push(as);
    }
  }

  /** A choice, such as `onset[x]`: one field for each type it may be of. */
  #addChoice(element: Element, choice: string): void {
    const names = (element.type ?? []).map((type) => {
      const as = `${choice.slice(0, -3)}${upperFirst(type.code)}`;
      this.#add(element, as, this.#module.held(type, element), primitives.has(type.code));
      return as;
    });
    (element.min > 0 ? this.#requiredChoices : this.#choices).set(choice, names);
  }

  /** A field that holds a part of the resource: one declared here, or, by `referred`, one declared elsewhere in it. */
  #addPart(element: Element, field: string, referred: string | undefined): void {
    const { path } = this.#type;
    const target = referred ?? element.path;
    if (referred === undefined) {
      const builder = element.type?.[0]?.code === 'Element' ? 'element' : 'backbone';
      declare(this.#module, this.#elements, { path: element.path, description: describe(element), builder });
      if (dependent.has(element.path) && !element.path.split('.').slice(0, -1).join('.').includes('.')) {
        throw new Error(`${element.path} names a type that no type around it is.`);
      }
    }
    const isInside = referred !== undefined && `${path}.`.startsWith(`${referred}.`);
    if (isInside ? referred !== path : dependent.has(target) && this.#isAround(target)) {
      dependent.add(path);
    }
    if (isInside) {
      this.#module.fields.add('itself');
    }
    const name = nameOf(target);
    this.#add(element, field, { type: name, schema: isInside ? `itself(${quoted(name)})` : name }, false);
  }

  /** Whether a part names a type that is around this one, or around one that this one is inside of. */
  #isAround(part: string): boolean {
    const { path } = this.#type;
    return this.#elements.some(
      ({ path: inner, contentReference }) =>
        inner.startsWith(`${part}.`) &&
        contentReference !== undefined &&
        contentReference.slice(1) !== path &&
        `${path}.`.startsWith(`${contentReference.slice(1)}.`)
    );
  }

  #addField(element: Element): void {
    const field = element.path.slice(this.#type.path.length + 1);
    const [type] = element.type ?? [];
    const referred = element.contentReference?.slice(1);
    if (field.endsWith('[x]')) {
      this.#addChoice(element, field);
    } else if (referred !== undefined || type?.code === 'BackboneElement' || type?.code === 'Element') {
      this.#addPart(element, field, referred);
    } else if (type) {
      const isPrimitive = primitives.has(type.code) && type.code !== 'xhtml';
      this.#add(element, field, this.#module.held(type, element), isPrimitive);
    } else {
      throw new Error(`${element.path} has no type.`);
    }
  }

  /** The rules of the type, as the third argument of its builder, or nothing. */
  #rules(): string {
    const list = (choices: Map<string, string[]>) =>
      `{ ${[...choices].map(([choice, held]) => `${quoted(choice)}: [${literal(held).join(', ')}]`).join(', ')} }`;
    const rules = [
      ...(this.#required.length > 0 ? [`required: [${literal(this.#required).join(', ')}]`] : []),
      ...(this.#choices.size > 0 ? [`choices: ${list(this.#choices)}`] : []),
      ...(this.#requiredChoices.size > 0 ? [`requiredChoices: ${list(this.#requiredChoices)}`] : []),
    ];
    return rules.length > 0 ? `, { ${rules.join(', ')} }` : '';
  }

  write(): void {
    for (const element of this.#own()) {
      this.#addField(element);
    }
    const { path, description, builder } = this.#type;
    const name = nameOf(path);
    const isDependent = dependent.has(path);
    this.#module.builders.add(builder);
    this.#module.parts.push(
      [
        `${comment(description)}export interface ${name} extends ${BASES[builder]} {`,
        ...(this.#isResource
          ? [`${comment('Which resource it is.', '  ')}  resourceType: ${quoted(name)};`]
          : []),
        ...this.#members,
        '}',
        ...(isDependent ? [] : [comment(description).trimEnd()]),
        `${isDependent ? '' : 'export '}const ${name}: FhirSchema<${name}> = ${builder}(${quoted(name)}, ${quoted(description)}, () => ({`,
        ...this.#fields,
        `})${this.#rules()});`,
        '',
      ].join('\n')
    );
  }
}

/** One type and, before it, each of its parts. */
const declare = (module: Module, elements: Element[], type: Declared): void => {
  const name = nameOf(type.path);
  if (taken.has(name)) {
    throw new Error(`${type.path} and ${taken.get(name)} would both be ${name}.`);
  }
  taken.set(name, type.path);
  new Declaration(module, elements, type).write();
};

const importing = (names: Iterable<string>, from: string, isType = false): string[] => {
  const list = [...names].toSorted();
  return list.length > 0 ? [`import ${isType ? 'type ' : ''}{ ${list.join(', ')} } from '${from}';`] : [];
};
const summary = ({ description, snapshot, id }: Definition): string =>
  firstSentence(
    description?.replace(/^Base StructureDefinition for \w+ Type: /, '') ||
      snapshot.element[0]?.definition ||
      id
  );

rmSync(OUTPUT, { recursive: true, force: true });
mkdirSync(OUTPUT, { recursive: true });
const write = (file: string, lines: string[]) => {
  writeFileSync(join(OUTPUT, file), [HEADER, ...lines, ''].join('\n'));
};

// Extension and Element, which every other type has.
const extension = types.find(({ id }) => id === 'Extension');
const extensionValues =
  extension?.snapshot.element.find(({ path }) => path === 'Extension.value[x]')?.type ?? [];
const valueType = (code: string) => {
  if (primitives.has(code)) {
    return PRIMITIVE_TYPES[code] ?? 'string';
  }
  return quantities.has(code) ? 'Quantity' : code;
};
const usedValues = new Set(
  extensionValues.filter(({ code }) => !primitives.has(code)).map(({ code }) => valueType(code))
);
write('extension.ts', [
  "import type { TSchema } from 'typebox';",
  '',
  "import type { Element } from '../extension';",
  ...importing(
    extensionValues.filter(({ code }) => primitives.has(code)).map(({ code }) => code),
    '../fields'
  ),
  ...importing(usedValues, './datatypes', true),
  '',
  comment('What every element may say of itself.').trimEnd(),
  'export interface BaseElement {',
  '  /** Its id inside the resource. */',
  '  id?: string;',
  '  /** What an extension adds to it. */',
  '  extension?: Extension[];',
  '}',
  comment('What every part of a resource may say of itself.').trimEnd(),
  'export interface BackboneElement extends BaseElement {',
  '  /** What an extension adds that changes what it means. Whoever does not know one must not use it. */',
  '  modifierExtension?: Extension[];',
  '}',
  comment(
    'Something FHIR has no field for: the URL that says what it is, and either its value or extensions of its own.'
  ).trimEnd(),
  'export interface Extension extends BaseElement {',
  '  /** The URL of its definition, which says what it means and of which type its value is. */',
  '  url: string;',
  ...extensionValues.flatMap(({ code }) => [
    `  /** Its value, of type ${code}. */`,
    `  value${upperFirst(code)}?: ${valueType(code)};`,
    ...(primitives.has(code)
      ? [
          `  /** The id and the extensions of value${upperFirst(code)}. */`,
          `  _value${upperFirst(code)}?: Element;`,
        ]
      : []),
  ]),
  '}',
  comment('The fields of a value of a primitive type, each with the schema of that type.').trimEnd(),
  'export const PRIMITIVE_VALUES: Readonly<Record<string, TSchema>> = {',
  ...extensionValues
    .filter(({ code }) => primitives.has(code))
    .map(({ code }) => `  value${upperFirst(code)}: ${code},`),
  '};',
  comment('The fields of a value of any other type.').trimEnd(),
  `export const VALUES: ReadonlySet<string> = new Set([${literal(
    extensionValues.filter(({ code }) => !primitives.has(code)).map(({ code }) => `value${upperFirst(code)}`)
  ).join(', ')}]);`,
]);

// The datatypes, each after those it holds.
const datatypes = types.filter(
  ({ id, kind }) => kind === 'complex-type' && !APART.has(id) && !quantities.has(id)
);
const holds = ({ snapshot }: Definition): string[] =>
  snapshot.element
    .flatMap(({ type = [] }) => type.map(({ code }) => (quantities.has(code) ? 'Quantity' : code)))
    .filter((code) => datatypes.some(({ id }) => id === code));
const ordered: Definition[] = [];
const place = (definition: Definition, around: string[]) => {
  if (ordered.includes(definition)) {
    return;
  }
  for (const name of holds(definition)) {
    const held = datatypes.find(({ id }) => id === name);
    // An identifier says who assigned it with a reference, and a reference may say what it refers to with an identifier.
    if (held && !(definition.id === 'Identifier' && name === 'Reference')) {
      if (around.includes(name)) {
        throw new Error(`${[...around, name].join(' holds ')}.`);
      }
      place(held, [...around, name]);
    }
  }
  ordered.push(definition);
};
for (const definition of datatypes) {
  place(definition, [definition.id]);
}
const datatypesModule = new Module();
for (const definition of ordered) {
  const { id, snapshot } = definition;
  const isBackbone = definition.baseDefinition?.endsWith('/BackboneElement') === true;
  declare(datatypesModule, snapshot.element, {
    path: id,
    description: summary(definition),
    builder: isBackbone ? 'backbone' : 'element',
  });
}
const datatypeText = datatypesModule.parts
  .join('\n')
  // The assigner of an identifier, whose own identifier is the type around it.
  .replace(
    /(export const Identifier:[\s\S]*?assigner: one\()Reference,/,
    (_, before: string) => `${before}assigner,`
  );
write('datatypes.ts', [
  ...importing(datatypesModule.builders, '../element'),
  ...importing(datatypesModule.fields, '../fields'),
  "import { assigner } from '../assigner';",
  "import type { FhirSchema } from '../fhir-object';",
  "import type { Element } from '../extension';",
  ...importing(
    ['BaseElement', ...(datatypesModule.builders.has('backbone') ? ['BackboneElement'] : [])],
    './extension',
    true
  ),
  '',
  datatypeText,
]);

// The resources, one module each.
const fileOf = (name: string): string => name.replaceAll(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase();
const names = resources.map(({ id }) => id).toSorted();
for (const definition of resources) {
  const { id, snapshot } = definition;
  const module = new Module();
  const isDomain = definition.baseDefinition?.endsWith('/DomainResource') === true;
  declare(module, snapshot.element, {
    path: id,
    description: summary(definition),
    builder: isDomain ? 'domainResource' : 'baseResource',
  });
  const text = module.parts.join('\n');
  const isUsed = (name: string) => new RegExp(`\\b${name}\\b`).test(text);
  const parts = [...module.builders].filter((builder) => !builder.endsWith('Resource'));
  const whole = [...module.builders].filter((builder) => builder.endsWith('Resource'));
  const held = [...module.datatypes].filter(
    (name) => name !== 'Element' && name !== 'Resource' && isUsed(name)
  );
  write(`${fileOf(id)}.ts`, [
    ...importing(parts, '../element'),
    ...importing(module.fields, '../fields'),
    "import type { FhirSchema } from '../fhir-object';",
    ...importing([...whole, ...(module.datatypes.has('Resource') ? ['Resource'] : [])], '../resource'),
    ...importing([isDomain ? 'DomainResource' : 'BaseResource'], '../resource', true),
    ...(module.datatypes.has('Resource') ? ["import type { Resource as AnyResource } from './index';"] : []),
    ...importing(held, './datatypes'),
    ...importing(['Element'].filter(isUsed), '../extension', true),
    ...importing(['BackboneElement', 'BaseElement'].filter(isUsed), './extension', true),
    '',
    text,
  ]);
}
write('resource-types.ts', [
  comment('The name of every resource, as `resourceType` says it.').trimEnd(),
  `export const RESOURCE_TYPES = [${literal(names).join(', ')}] as const;`,
]);
write('index.ts', [
  ...names.flatMap((name) => importing([name], `./${fileOf(name)}`, true)),
  '',
  "export * from './datatypes';",
  ...names.map((name) => `export * from './${fileOf(name)}';`),
  '',
  comment('Any resource of FHIR R4: its `resourceType` says which.').trimEnd(),
  `export type Resource = ${names.join(' | ')};`,
]);
if (process.argv[2] === undefined) {
  rmSync(folder, { recursive: true });
}
spawnSync('bun', ['x', 'oxfmt', OUTPUT], { stdio: 'inherit' });
