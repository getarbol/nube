/**
 * Writes `packages/nube/src/schema-org/vocabulary/` from the names and the structure of schema.org: each type as a TypeScript
 * type and as its schema. It copies none of schema.org's descriptions, which are published under CC BY-SA 3.0, and links to
 * each instead. Health is left to `/fhir`: only its places and organizations, such as a clinic, are here. Run
 * `bun scripts/generate-schema-org.ts` after changing it, and commit what it writes. The vocabulary is read from the file of
 * the first argument, or downloaded.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const VERSION = '30.1';
const SOURCE = `https://raw.githubusercontent.com/schemaorg/schemaorg/v${VERSION}/data/releases/${VERSION}/schemaorg-current-https.jsonld`;
const SOURCE_SHA256 = '0a4b8c4c910fc831ec8695196510973390906a5ee34dc6b862dfec4d21a12f74';
const OUTPUT = 'packages/nube/src/schema-org/vocabulary';
const HEADER = `// Written by scripts/generate-schema-org.ts from schema.org ${VERSION}. Edit the script, not this file.\n`;

type Reference = { '@id': string };
interface Term {
  '@id': string;
  '@type': string | string[];
  'rdfs:subClassOf'?: Reference | Reference[];
  'schema:domainIncludes'?: Reference | Reference[];
  'schema:rangeIncludes'?: Reference | Reference[];
  'schema:isPartOf'?: Reference | Reference[];
  'schema:supersededBy'?: Reference | Reference[];
}

const readVocabulary = async (): Promise<string> => {
  const [file] = process.argv.slice(2);
  const text = file ? readFileSync(file, 'utf-8') : await (await fetch(SOURCE)).text();
  const digest = createHash('sha256').update(text).digest('hex');
  if (digest !== SOURCE_SHA256) {
    throw new Error(`${file ?? SOURCE} is another file than the one this script was written for: ${digest}.`);
  }
  return text;
};

/** The terms of schema.org's own: its file also names those of other vocabularies that match one. */
const terms = (JSON.parse(await readVocabulary()) as { '@graph': Term[] })['@graph'].filter((term) =>
  term['@id'].startsWith('schema:')
);
const list = <T>(given: T | T[] | undefined): T[] => (given === undefined ? [] : ([given].flat() as T[]));
const nameOf = (reference: Reference): string => reference['@id'].replace(/^schema:/u, '');
const names = (given: Reference | Reference[] | undefined): string[] => list(given).map(nameOf);
const isOf = (term: Term, kind: string): boolean => list(term['@type']).includes(kind);
const isPartOf = (term: Term, part: string): boolean =>
  names(term['schema:isPartOf']).some((name) => name.includes(part));
const byName = (one: string, other: string): number => (one < other ? -1 : Number(one > other));

const classes = new Map(
  terms
    .filter((term) => isOf(term, 'rdfs:Class') && !isPartOf(term, 'meta.') && !term['schema:supersededBy'])
    .map((term) => [nameOf(term), term])
);
const parentsOf = (name: string): string[] =>
  names(classes.get(name)?.['rdfs:subClassOf']).filter((parent) => classes.has(parent));
const isA = (name: string, ancestor: string): boolean =>
  name === ancestor || parentsOf(name).some((parent) => isA(parent, ancestor));

/** The members of each enumeration, by its name. */
const members = new Map<string, string[]>();
for (const term of terms) {
  for (const kind of list(term['@type']).filter((type) => type.startsWith('schema:'))) {
    const name = kind.replace('schema:', '');
    if (classes.has(name) && isA(name, 'Enumeration') && !term['schema:supersededBy']) {
      members.set(name, [...(members.get(name) ?? []), nameOf(term)]);
    }
  }
}

/** What each type of schema.org that is a plain value is written with, and its type in TypeScript. */
const PLAIN: Record<string, readonly [schema: string, type: string]> = {
  Text: ['text', 'string'],
  URL: ['text', 'string'],
  CssSelectorType: ['text', 'string'],
  XPathType: ['text', 'string'],
  PronounceableText: ['text', 'string'],
  Number: ['number', 'number'],
  Float: ['number', 'number'],
  Integer: ['number', 'number'],
  Boolean: ['yesOrNo', 'boolean'],
  Date: ['date', 'string'],
  DateTime: ['dateTime', 'string'],
  Time: ['time', 'string'],
  Duration: ['duration', 'string'],
  Quantity: ['text', 'string'],
  Distance: ['text', 'string'],
  Energy: ['text', 'string'],
  Mass: ['text', 'string'],
};
const isPlain = (name: string): boolean => name in PLAIN;

/** Whether health data is described by it, which HL7 FHIR says and `/fhir` has. */
const isHealth = (name: string): boolean => {
  const term = classes.get(name);
  const isSite = isA(name, 'Organization') || isA(name, 'Place');
  return !isSite && (isA(name, 'MedicalEntity') || (term !== undefined && isPartOf(term, 'health-lifesci')));
};
const isEnumeration = (name: string): boolean => (members.get(name)?.length ?? 0) > 0;
/** Whether a value of the type is a part of what holds it, such as an address, and nothing of its own. */
const isPart = (name: string): boolean =>
  classes.has(name) &&
  name !== 'StructuredValue' &&
  !isEnumeration(name) &&
  !isHealth(name) &&
  ['StructuredValue', 'Rating', 'Schedule'].some((root) => isA(name, root));

const isKept = (name: string): boolean =>
  !isPlain(name) && name !== 'DataType' && name !== 'Enumeration' && !isHealth(name);
/** The enumerations of health that a clinic or another site is described with, such as its specialty. */
const ofSites = new Set(
  terms
    .filter((term) => isOf(term, 'rdf:Property') && !term['schema:supersededBy'])
    .filter((term) =>
      names(term['schema:domainIncludes']).some((domain) => classes.has(domain) && isKept(domain))
    )
    .flatMap((term) => names(term['schema:rangeIncludes']).filter(isEnumeration))
);
const kept = [...classes.keys()].filter((name) => isKept(name) || ofSites.has(name)).toSorted(byName);
const entities = kept.filter((name) => !isEnumeration(name) && !isA(name, 'Enumeration'));

/** The properties that a type adds to those of the types it is a kind of. */
const own = new Map<string, Term[]>();
for (const term of terms.filter((one) => isOf(one, 'rdf:Property') && !one['schema:supersededBy'])) {
  for (const domain of names(term['schema:domainIncludes'])) {
    own.set(domain, [...(own.get(domain) ?? []), term]);
  }
}
const ownOf = (name: string): Term[] =>
  (own.get(name) ?? []).toSorted((one, other) => byName(nameOf(one), nameOf(other)));

/** The parts that a property can hold: those of its range, and those that are a kind of them. */
const partsIn = (term: Term): string[] => {
  const ranges = names(term['schema:rangeIncludes']);
  return entities.filter((name) => isPart(name) && ranges.some((range) => isPart(range) && isA(name, range)));
};
const ancestry = (name: string): string[] => [...new Set([name, ...parentsOf(name).flatMap(ancestry)])];
const heldBy = new Map(
  entities
    .filter(isPart)
    .map((name) => [name, new Set(ancestry(name).flatMap((from) => ownOf(from).flatMap(partsIn)))])
);
/** Whether a part holds another, at any depth. */
const reaches = (from: string, target: string, seen = new Set<string>()): boolean => {
  for (const next of heldBy.get(from) ?? []) {
    if (next === target) {
      return true;
    }
    if (!seen.has(next)) {
      seen.add(next);
      if (reaches(next, target, seen)) {
        return true;
      }
    }
  }
  return false;
};
/** The parts that hold themselves through others: inside one of them, another is held as any other thing is. */
const looped = new Set([...heldBy.keys()].filter((name) => reaches(name, name)));

/** `3DModel` is no name in TypeScript. */
const identifier = (name: string): string => (name === '3DModel' ? 'Model3D' : name);
const camel = (name: string): string => `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
const fieldsOf = (name: string): string => `${camel(identifier(name))}Fields`;
const quoted = (given: readonly string[]): string => given.map((name) => `'${name}'`).join(', ');

/** What a property holds, as the schema of its field and as its type. */
const held = (term: Term, isInLoop: boolean): readonly [schema: string, type: string] => {
  const ranges = names(term['schema:rangeIncludes']);
  const plain = ranges.filter(isPlain).map((name) => PLAIN[name] ?? ['text', 'string']);
  const isText = plain.some(([schema]) => schema === 'text');
  const enumerations = isText ? [] : ranges.filter(isEnumeration).toSorted(byName);
  const parts = isInLoop ? partsIn(term).filter((name) => !looped.has(name)) : partsIn(term);
  const others = ranges.filter(
    (name) => !isPlain(name) && !isEnumeration(name) && (!isPart(name) || (isInLoop && looped.has(name)))
  );
  const schemas = [
    ...new Set(
      plain
        .map(([schema]) => schema)
        .filter((schema) => !isText || ['text', 'number', 'yesOrNo'].includes(schema))
    ),
    ...enumerations.map(identifier),
    ...parts.map(identifier),
    ...(others.length ? [`thingOf(${quoted(others.toSorted(byName))})`] : []),
  ];
  const types = [
    ...new Set([
      ...plain.map(([, type]) => type),
      ...enumerations.map(identifier),
      ...parts.map(identifier),
      ...(others.length ? ['AnyThing'] : []),
    ]),
  ];
  return [`some(${schemas.join(', ')})`, `OneOrMany<${types.join(' | ')}>`];
};

/** The imports a module needs, of what its text names. */
const importsOf = (
  text: string,
  sources: Readonly<Record<string, readonly string[]>>,
  types: readonly string[]
) =>
  Object.entries(sources)
    .flatMap(([from, exported]) => {
      const code = text.replaceAll(/\/\*\*.*?\*\/|'[^']*'/gu, '');
      const words = new Set(code.replaceAll(/\b\w+\??:/gu, '').match(/\w+/gu));
      const used = exported.filter((name) => words.has(name));
      const asType = used.filter((name) => types.includes(name));
      const asValue = used.filter((name) => !types.includes(name));
      return [
        ...(asValue.length ? [`import { ${asValue.join(', ')} } from '${from}';`] : []),
        ...(asType.length ? [`import type { ${asType.join(', ')} } from '${from}';`] : []),
      ];
    })
    .join('\n');

const article = (words: string): string => (/^[aeio]|^u(?!ni|se)/iu.test(words) ? 'An' : 'A');
const wordsOf = (name: string): string =>
  name
    .replaceAll(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])/gu, ' ')
    .split(' ')
    .map((word) => (/^[A-Z][a-z]/u.test(word) ? word.toLowerCase() : word))
    .join(' ');
const about = (name: string): string =>
  `/** ${article(wordsOf(name))} ${wordsOf(name)}, as [schema.org](https://schema.org/${name}) has it. */`;

const enumerations = kept.filter(isEnumeration);
const enumerationText = enumerations
  .map((name) => {
    const codes = (members.get(name) ?? []).toSorted(byName);
    const line = `/** One of the values of [${name}](https://schema.org/${name}), by its name or its address. */`;
    return `${line}\nexport type ${name} = MemberOf<${codes.map((code) => `'${code}'`).join(' | ')}>;\n${line}\nexport const ${name}: MemberSchema<${name}> = members('${name}', [${quoted(codes)}]);\n`;
  })
  .join('\n');

/** The types whose fields have a function: those that add some, and those that join two others. */
const fieldTypes = entities.filter((name) => ownOf(name).length > 0);
const composed = (name: string): string[] => {
  const nearest = parentsOf(name)
    .filter((parent) => entities.includes(parent))
    .flatMap((parent) => (fieldTypes.includes(parent) ? [parent] : composed(parent)));
  return [...new Set(nearest)];
};
const declaredFields = (name: string): string => {
  const isInLoop = looped.has(name) || [...looped].some((one) => isA(one, name));
  const added = ownOf(name).map((term) => [nameOf(term), ...held(term, isInLoop)] as const);
  const bases = composed(name).map((parent) => `${identifier(parent)}Fields`);
  const heading = `/** The fields ${name === 'Thing' ? 'of everything' : `of ${article(wordsOf(name)).toLowerCase()} ${wordsOf(name)}`}. */`;
  return `${heading}\nexport interface ${identifier(name)}Fields${bases.length ? ` extends ${bases.join(', ')}` : ''} {\n${added
    .map(([field, , type]) => `  /** [${field}](https://schema.org/${field}). */\n  ${field}?: ${type};`)
    .join('\n')}\n}\n${heading}\nexport const ${fieldsOf(name)} = (): Fields => ({\n${[
    ...composed(name).map((parent) => `  ...${fieldsOf(parent)}(),`),
    ...added.map(([field, schema]) => `  ${field}: ${schema},`),
  ].join('\n')}\n});\n`;
};

const declared = (name: string): string => {
  const bases = fieldTypes.includes(name) ? [name] : composed(name);
  const fields =
    bases.length === 1
      ? fieldsOf(bases[0] ?? 'Thing')
      : `() => ({ ${bases.map((base) => `...${fieldsOf(base)}()`).join(', ')} })`;
  const named = identifier(name);
  return `${about(name)}\nexport type ${named} = Typed<'${name}'> & ${bases.map((base) => `${identifier(base)}Fields`).join(' & ')};\n${about(name)}\nexport const ${named}: EntitySchema<${named}> = entity('${name}', ${fields});\n`;
};

/** The parts, each after those it holds. */
const ordered: string[] = [];
const place = (name: string): void => {
  if (ordered.includes(name)) {
    return;
  }
  for (const next of heldBy.get(name) ?? []) {
    if (!(looped.has(name) && looped.has(next))) {
      place(next);
    }
  }
  ordered.push(name);
};
for (const name of heldBy.keys()) {
  place(name);
}

/** The module each other type is in, by the first of these that it is a kind of. */
const GROUPS = {
  places: 'Place',
  organizations: 'Organization',
  products: 'Product',
  events: 'Event',
  actions: 'Action',
  'creative-works': 'CreativeWork',
  intangibles: 'Intangible',
  things: 'Thing',
} as const;
const groups = Object.groupBy(
  entities.filter((name) => !isPart(name)),
  (name) => Object.entries(GROUPS).find(([, root]) => isA(name, root))?.[0] ?? 'things'
);

const entityModule = {
  '../entity': [
    'entity',
    'members',
    'some',
    'text',
    'thingOf',
    'number',
    'yesOrNo',
    'date',
    'dateTime',
    'time',
    'duration',
    'EntitySchema',
    'Fields',
    'MemberOf',
    'MemberSchema',
    'OneOrMany',
    'AnyThing',
    'Typed',
  ],
};
const entityModuleTypes = [
  'EntitySchema',
  'Fields',
  'MemberOf',
  'MemberSchema',
  'OneOrMany',
  'AnyThing',
  'Typed',
];
/** The types whose fields a part has too: they are in the module of the parts, which the others import. */
const partFieldTypes = fieldTypes.filter((name) => ordered.some((part) => isA(part, name)));
const otherFieldTypes = fieldTypes.filter((name) => !partFieldTypes.includes(name));
const fieldNames = (given: readonly string[]): string[] =>
  given.flatMap((name) => [fieldsOf(name), `${identifier(name)}Fields`]);
const fieldTypeNames = fieldTypes.map((name) => `${identifier(name)}Fields`);

rmSync(OUTPUT, { recursive: true, force: true });
mkdirSync(OUTPUT, { recursive: true });
const write = (
  file: string,
  text: string,
  sources: Readonly<Record<string, readonly string[]>>,
  types: string[]
) => {
  writeFileSync(`${OUTPUT}/${file}.ts`, `${HEADER}\n${importsOf(text, sources, types)}\n\n${text}`);
};
write('enumerations', enumerationText, entityModule, entityModuleTypes);
const enumerationSource = { ...entityModule, './enumerations': enumerations };
const types = [...entityModuleTypes, ...fieldTypeNames];
write(
  'parts',
  [...partFieldTypes.map(declaredFields), ...ordered.map(declared)].join('\n'),
  enumerationSource,
  types
);
const partSource = {
  ...enumerationSource,
  './parts': [...ordered.map(identifier), ...fieldNames(partFieldTypes)],
};
write('fields', otherFieldTypes.map(declaredFields).join('\n'), partSource, types);
const entitySources = {
  ...entityModule,
  './fields': fieldNames(otherFieldTypes),
  './parts': fieldNames(partFieldTypes),
};
for (const [file, grouped] of Object.entries(groups)) {
  write(file, (grouped ?? []).map(declared).join('\n'), entitySources, types);
}
writeFileSync(
  `${OUTPUT}/index.ts`,
  `${HEADER}\n${[
    "export * from './enumerations';",
    ...Object.keys(groups)
      .toSorted(byName)
      .map((file) => `export * from './${file}';`),
    `export { ${ordered.map(identifier).toSorted(byName).join(', ')} } from './parts';`,
  ].join('\n')}\n`
);
console.log(
  `${entities.length} types, ${enumerations.length} enumerations and ${new Set([...fieldTypes].flatMap((name) => ownOf(name).map(nameOf))).size} properties. In a loop: ${[...looped].join(', ')}.`
);
