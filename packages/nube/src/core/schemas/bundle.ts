/**
 * Schema bundling: named schemas (`$id`) become shared components for an OpenAPI document, or are written in
 * place for a reader without components, such as an MCP tool listing.
 */
import { StringKey } from 'typebox';

import { isRecord } from '../internal/checks';
import { standardValues } from './choices';
import { ownWords, WORDS } from './named';

/** A JSON Schema node, as a reader of a published schema sees it. */
export type JsonSchema = Record<string, unknown>;
/** The types JSON has values for. Any other `type` is no JSON Schema. */
export const JSON_TYPES: ReadonlySet<unknown> = new Set([
  'string',
  'number',
  'integer',
  'boolean',
  'object',
  'array',
  'null',
]);
/** Where a standalone schema keeps the definitions its `$ref`s name. */
const DEFINITIONS = '#/$defs/';
/** The keywords that hold one schema for each name, and how a path names what each holds. */
const SCHEMA_MAPS = {
  properties: (path: string, name: string) => `${path}.${name}`,
  patternProperties: (path: string) => `${path}[]`,
  $defs: (path: string, name: string) => `${name} (a definition of ${path})`,
} as const;
/** The keywords that hold a list of schemas, each one choice. */
const SCHEMA_LISTS = ['anyOf', 'oneOf', 'allOf'] as const;
/** The keywords that hold one schema, or a list of them. */
const SCHEMA_SLOTS = [...SCHEMA_LISTS, 'items', 'prefixItems', 'additionalProperties', 'not'] as const;

/** Every keyword that holds schemas. */
const SCHEMA_KEYWORDS: ReadonlySet<string> = new Set([...Object.keys(SCHEMA_MAPS), ...SCHEMA_SLOTS]);
/** The keywords that hold data, never schemas: a `secret` inside one is the data's own. */
const DATA_KEYWORDS: ReadonlySet<string> = new Set(['const', 'default', 'enum', 'example', 'examples']);
/**
 * Whether a keyword holds data: one of those, or a note of the project. What is below it is no schema,
 * whatever it is called.
 */
export const holdsData = (keyword: string): boolean => DATA_KEYWORDS.has(keyword) || keyword.startsWith('x-');

/** The pattern of a key that is any text. TypeBox writes `^.*$`, which leaves out a key with a line break. */
export const ANY_KEY = '';

/**
 * The pattern of a map's keys and what each holds: a map is an object whose fields have no names of their
 * own.
 */
export const readMap = (node: JsonSchema): [pattern: string, held: unknown] | undefined => {
  const patterns = isRecord(node.patternProperties) ? Object.entries(node.patternProperties) : [];
  return patterns.length === 1 && node.properties === undefined ? patterns[0] : undefined;
};

/**
 * The schemas a keyword holds, a list or one for each name, each as `change` leaves it: the same value when
 * none did.
 */
const changedSchemas = (
  held: unknown[] | JsonSchema,
  change: (schema: unknown, name: string) => unknown,
): unknown[] | JsonSchema => {
  const before = Object.entries(held);
  const after = before.map(([name, schema]): [string, unknown] => [name, change(schema, name)]);
  if (after.every(([, schema], index) => schema === before[index]?.[1])) {
    return held;
  }
  return Array.isArray(held) ? after.map(([, schema]) => schema) : Object.fromEntries(after);
};

/** The keywords of a node below which `change` changed a schema, each with what it now holds. */
export const schemasIn = (
  node: JsonSchema,
  change: (schema: unknown, keyword: string, name?: string) => unknown,
): JsonSchema => {
  const changed = Object.entries(node).flatMap(([keyword, held]) => {
    if (!SCHEMA_KEYWORDS.has(keyword) || (!isRecord(held) && !Array.isArray(held))) {
      return [];
    }
    const holdsSeveral = Array.isArray(held) || keyword in SCHEMA_MAPS;
    const after = holdsSeveral
      ? changedSchemas(held, (schema, name) => change(schema, keyword, name))
      : change(held, keyword);
    return after === held ? [] : [[keyword, after] as const];
  });
  return Object.fromEntries(changed);
};

/** A schema, or the definition under its listing's `$defs` that its local `$ref` names. */
export const localDefinition = (node: JsonSchema, listing: JsonSchema): JsonSchema => {
  const reference = typeof node.$ref === 'string' ? node.$ref : '';
  const definitions = isRecord(listing.$defs) ? listing.$defs : {};
  const named = reference.startsWith(DEFINITIONS)
    ? definitions[reference.slice(DEFINITIONS.length)]
    : undefined;
  if (!isRecord(named)) {
    return node;
  }
  return named;
};

/** Whether a node's `$ref` names a schema outside its standalone listing, which no reader may fetch. */
export const refersOutside = (node: JsonSchema, listing: JsonSchema): boolean =>
  typeof node.$ref === 'string' && localDefinition(node, listing) === node;

/** A schema below another, and the path a fault names it by. */
export type SchemaAt = readonly [schema: unknown, path: string];

/** The schemas directly below a node, in the order it declares them. */
const schemasBelow = (node: JsonSchema, path: string): SchemaAt[] => {
  const named = Object.entries(SCHEMA_MAPS).flatMap(([key, buildPath]) =>
    Object.entries(isRecord(node[key]) ? node[key] : {}).map(([name, child]): SchemaAt => [
      child,
      buildPath(path, name),
    ]),
  );
  const choices = SCHEMA_LISTS.flatMap((key) =>
    (Array.isArray(node[key]) ? node[key] : []).map((child, index): SchemaAt => [
      child,
      `${path} (choice ${index + 1})`,
    ]),
  );
  const positions = ([node.items, node.prefixItems].find(Array.isArray) ?? []).map(
    (child, index): SchemaAt => [child, `${path}[${index}]`],
  );
  const everyElement =
    !('items' in node) || node.items === false || Array.isArray(node.items) ? [] : [node.items];
  // A boolean here opens or closes the object; only a schema says what its other keys hold.
  const otherKeys = isRecord(node.additionalProperties) ? [node.additionalProperties] : [];
  const held = [...everyElement, ...otherKeys].map((child): SchemaAt => [child, `${path}[]`]);
  const excluded = isRecord(node.not) ? [[node.not, path] as const] : [];
  return [...named, ...choices, ...positions, ...held, ...excluded];
};

/**
 * A schema, the path a fault names it by, such as `input.filters[]` or `input.kind (choice 2)`, and what
 * holds it.
 */
export interface SchemaPlace {
  readonly node: unknown;
  readonly path: string;
  readonly parent?: JsonSchema;
}
/** A schema and each one below it, once, in the order they are declared. */
export const schemaPlaces = (listing: unknown, root: string): SchemaPlace[] => {
  const seen = new Set<unknown>();
  const placesFrom = (place: SchemaPlace): SchemaPlace[] => {
    const { node, path } = place;
    if (!isRecord(node)) {
      return [place];
    }
    if (seen.has(node)) {
      return [];
    }
    seen.add(node);
    const below = schemasBelow(node, path);
    return [place, ...below.flatMap(([child, at]) => placesFrom({ node: child, path: at, parent: node }))];
  };
  return placesFrom({ node: listing, path: root });
};

/** The fewest fields with which an object that two places say needs a name. A smaller one says itself. */
export const NAMED_FROM = 4;
/** What a schema admits, as text: two that differ only in their words have the same one. */
const withoutAnnotations = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(withoutAnnotations);
  }
  return isRecord(value)
    ? Object.fromEntries(
        Object.entries(value).flatMap(([key, held]) =>
          ANNOTATIONS.has(key) && typeof held !== 'object' ? [] : [[key, withoutAnnotations(held)]],
        ),
      )
    : value;
};
/**
 * The objects that have no `$id` and that several places say, each with its places. The document writes it
 * whole in each one, and a generated client gives each a type of its own.
 */
export const repeatedObjects = (schemas: readonly SchemaAt[]): string[][] => {
  const named = new Set<unknown>();
  const places = new Map<string, string[]>();
  const visit = ([node, path]: SchemaAt): void => {
    if (!isRecord(node) || named.has(node.$id)) {
      return;
    }
    if (typeof node.$id === 'string') {
      named.add(node.$id);
    } else if (Object.keys(isRecord(node.properties) ? node.properties : {}).length >= NAMED_FROM) {
      const shape = canonical(withoutAnnotations(node));
      const known = places.getOrInsert(shape, []);
      known.push(path);
      // What is inside one that repeats, repeats with it.
      if (known.length > 1) {
        return;
      }
    }
    for (const below of schemasBelow(node, path)) {
      visit(below);
    }
  };
  // Nube names what an operation takes and answers.
  for (const below of schemas.flatMap(([node, path]) => (isRecord(node) ? schemasBelow(node, path) : []))) {
    visit(below);
  }
  return [...places.values()].filter(({ length }) => length > 1);
};

/**
 * A map as the standard writes one, `additionalProperties` and `propertyNames`. TypeBox's `patternProperties`
 * are read by few tools.
 */
const standardMap = (node: JsonSchema): JsonSchema => {
  const { patternProperties: _patterns, additionalProperties, ...rest } = node;
  const [pattern, held] = readMap(node) ?? [];
  if (pattern === ANY_KEY || pattern === StringKey) {
    return { ...rest, additionalProperties: held };
  }
  return pattern !== undefined && additionalProperties === false
    ? { ...rest, propertyNames: { type: 'string', pattern }, additionalProperties: held }
    : node;
};

/**
 * A tuple as the standard writes one: a schema for each position in `prefixItems`, and in `items` what
 * follows them. TypeBox writes them in `items` and `additionalItems`, which JSON Schema 2020-12 has not.
 */
const standardTuple = (node: JsonSchema): JsonSchema => {
  if (!Array.isArray(node.items)) {
    return node;
  }
  const { items: positions, additionalItems, ...rest } = node;
  return {
    ...rest,
    ...(positions.length > 0 ? { prefixItems: positions } : {}),
    ...(additionalItems === undefined ? {} : { items: additionalItems }),
  };
};

/** The keywords whose list says the same in any order. */
const UNORDERED: ReadonlySet<string> = new Set(['required', 'enum', 'anyOf', 'oneOf', 'allOf']);
const byText = (one: unknown, other: unknown): number => (canonical(one) < canonical(other) ? -1 : 1);
/** What a schema admits, in one way of writing it: without its name, its words or the notes of the project. */
const withoutNames = (schema: unknown): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const admitted = Object.entries({
    ...schema,
    ...schemasIn(schema, (below) => withoutNames(below)),
  }).filter(([key]) => key !== '$id' && key !== 'secret' && !ANNOTATIONS.has(key) && !key.startsWith('x-'));
  const { const: only, ...standard } = standardValues(
    standardTuple(standardMap(Object.fromEntries(admitted))),
  );
  // One value is a list of one.
  const listed: JsonSchema = only === undefined ? standard : { ...standard, enum: [only] };
  return Object.fromEntries(
    Object.entries(listed).map(([key, held]) => [
      key,
      UNORDERED.has(key) && Array.isArray(held) ? held.toSorted(byText) : held,
    ]),
  );
};
/** Every shape already read: several operations share a schema. */
const alreadyRead = new WeakMap<object, string>();
/** What a schema admits, as text: two that differ in names, words or order alone have the same one. */
export const readShape = (schema: unknown): string =>
  isRecord(schema)
    ? alreadyRead.getOrInsertComputed(schema, () => canonical(withoutNames(schema)))
    : canonical(schema);

/** What was already published of each object: as a schema, and as the schemas of several names. */
type Published = Readonly<Record<'schema' | 'names', Map<object, unknown>>> & {
  /** The own words of each shared schema, by its `$id`. */
  readonly words?: Map<string, JsonSchema>;
};

/**
 * A copy as its readers get it: without `secret`, and each map, tuple and list of values as the standard
 * writes one. `named` is whether the keys are names of schemas.
 */
const published = (
  node: unknown,
  known: Published = { schema: new Map(), names: new Map() },
  named = false,
): unknown => {
  if (Array.isArray(node)) {
    return node.map((element) => published(element, known));
  }
  if (!isRecord(node)) {
    return node;
  }
  const copies = known[named ? 'names' : 'schema'];
  const copied = copies.get(node);
  if (copied !== undefined) {
    return copied;
  }
  const copy = named
    ? Object.fromEntries(Object.entries(node).map(([name, schema]) => [name, published(schema, known)]))
    : Object.fromEntries(
        Object.entries(standardValues(standardTuple(standardMap(node))))
          .filter(([key, held]) => !(key === 'secret' && held === true))
          .map(([key, held]) => [
            key,
            holdsData(key) ? held : published(held, known, Object.hasOwn(SCHEMA_MAPS, key)),
          ]),
      );
  copies.set(node, copy);
  const words = ownWords(node);
  if (words && typeof node.$id === 'string') {
    known.words?.set(node.$id, words);
  }
  return copy;
};

/** Plain identifiers TypeBox uses for Cyclic/Ref schemas; URLs and pointers are left untouched. */
const SCHEMA_ID = /^[A-Za-z][A-Za-z0-9_.\-]{0,127}$/v;
/** Use-site annotations: they describe one occurrence and do not change which values validate. */
export const ANNOTATIONS: ReadonlySet<string> = new Set([
  'description',
  'title',
  'examples',
  'default',
  '$comment',
  'deprecated',
  'readOnly',
  'writeOnly',
]);
/** Marks a reference resolved once every definition is known. */
const PLACEHOLDER = '\u0000schema\u0000';

/** The reference each name in scope resolves to, inside the definitions that enclose a schema. */
type Scope = ReadonlyMap<string, string>;

/** Whether a schema is TypeBox's Cyclic: a reference to one of the definitions it carries. */
const isCyclic = (schema: JsonSchema): schema is JsonSchema & { $ref: string; $defs: JsonSchema } => {
  const definitions = schema.$defs as JsonSchema | undefined;
  const cyclic = Boolean(
    definitions && typeof schema.$ref === 'string' && Object.hasOwn(definitions, schema.$ref),
  );
  return cyclic;
};

/** A schema's fields that decide which values validate, and those that only describe one use of it. */
const splitAnnotations = (schema: JsonSchema) => {
  const fields = Object.entries(schema);
  const constraints = Object.fromEntries(fields.filter(([key]) => !ANNOTATIONS.has(key)));
  const annotations = Object.fromEntries(fields.filter(([key]) => ANNOTATIONS.has(key)));
  return { constraints, annotations };
};

/** Whether two schemas hold the very same values, field by field. */
const hasSameFields = (one: JsonSchema, other: JsonSchema): boolean => {
  const names = Object.keys(one);
  return names.length === Object.keys(other).length && names.every((name) => one[name] === other[name]);
};

/** A reference outside any definition, resolved once every variant is known. */
const pending = (id: string): string => `${PLACEHOLDER}${id}`;

/** A value's JSON with sorted keys, so two equal schemas have one text. */
export const canonical = (value: unknown): string => {
  if (Array.isArray(value)) {
    const elements = value.map(canonical).join(',');
    return `[${elements}]`;
  }
  if (value && typeof value === 'object') {
    const fields = value as Record<string, unknown>;
    // By code unit: a locale's order would load its collation data while every isolate starts.
    const members = Object.keys(fields)
      .filter((key) => fields[key] !== undefined)
      .toSorted()
      .map((key) => `${JSON.stringify(key)}:${canonical(fields[key])}`)
      .join(',');
    return `{${members}}`;
  }
  return JSON.stringify(value);
};

/** Every object found in a value, each once, itself included and first, whatever lists and fields it is below. */
const objectsIn = (value: unknown): JsonSchema[] => {
  const seen = new Set<object>();
  const visit = (held: unknown): void => {
    if (!held || typeof held !== 'object' || seen.has(held)) {
      return;
    }
    seen.add(held);
    for (const child of Object.values(held)) {
      visit(child);
    }
  };
  visit(value);
  return [...seen].filter((held): held is JsonSchema => !Array.isArray(held));
};

const COMPONENTS = '#/components/schemas/';
/** What each component says of itself: its own words, or those that all its references share. */
const componentWords = (nodes: readonly JsonSchema[], own: ReadonlyMap<string, JsonSchema>) => {
  const uses = Map.groupBy(
    nodes.filter(({ $ref: target }) => typeof target === 'string' && target.startsWith(COMPONENTS)),
    ({ $ref: target }) => String(target).slice(COMPONENTS.length),
  );
  const wordsInAll = ([first = {}, ...rest]: readonly JsonSchema[]) =>
    Object.fromEntries(
      WORDS.filter(
        (word) => word in first && rest.every((use) => canonical(use[word]) === canonical(first[word])),
      ).map((word) => [word, first[word]]),
    );
  return new Map([...uses].map(([id, held]) => [id, own.get(id) ?? wordsInAll(held)]));
};
/** A copy of a value where a reference says only what its component does not. */
const withoutRepeats = (value: unknown, words: ReadonlyMap<string, JsonSchema>): unknown => {
  if (Array.isArray(value)) {
    return value.map((element) => withoutRepeats(element, words));
  }
  if (!isRecord(value)) {
    return value;
  }
  const { $ref: target } = value;
  const said = typeof target === 'string' ? words.get(target.slice(COMPONENTS.length)) : undefined;
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, held]) =>
      said && key in said && canonical(said[key]) === canonical(held)
        ? []
        : [[key, holdsData(key) ? held : withoutRepeats(held, words)]],
    ),
  );
};

/** Every plain `$id` the values name, which bundling makes components of. */
export const schemaIds = (schemas: readonly unknown[]): Set<string> => {
  const ids = new Set<string>();
  for (const { $id: id } of objectsIn(schemas)) {
    if (typeof id === 'string' && SCHEMA_ID.test(id)) {
      ids.add(id);
    }
  }
  return ids;
};

/** A copy of a value with every `$ref` passed through `replace`. */
const replaceReferences = (value: unknown, replace: (reference: string) => string): unknown => {
  if (Array.isArray(value)) {
    return value.map((element) => replaceReferences(element, replace));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const replaced = Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      key === '$ref' && typeof child === 'string' ? replace(child) : replaceReferences(child, replace),
    ]),
  );
  return replaced;
};

/**
 * Bundles `$id`-named schemas (TypeBox Cyclic/Ref) into components so that every reference in an OpenAPI
 * document is a local `#/components/schemas/<name>` pointer.
 */
export const bundleSchemas = (
  sources: readonly unknown[],
  /** What each source is, for a refusal to name: `the output of "getNote"`. */
  names: readonly string[] = [],
): {
  values: unknown[];
  components: Record<string, unknown>;
} => {
  const words = new Map<string, JsonSchema>();
  const copies: Published = { schema: new Map(), names: new Map(), words };
  const schemas = sources.map((source) => published(source, copies));
  const ids = schemaIds(schemas);
  const components: Record<string, unknown> = {};
  /** The one shape each `$id` names, as canonical JSON, and the source it was first found in. */
  const shapes = new Map<string, { shape: string; source: number }>();
  /**
   * What each `$id` was made of when it was rewritten, unless it names a schema it is inside of: again, it is
   * the same.
   */
  const settled = new Map<string, JsonSchema>();
  /** The names a schema being rewritten took from those it is inside of. */
  let borrowed = new Set<string>();
  /** The source being rewritten. */
  let source = 0;
  /** Whether a reference waits for every definition to be known. Most schemas hold none, and are copied once. */
  let awaitsDefinition = false;

  /**
   * TypeBox's Cyclic: named definitions that refer to each other, and the one this schema is, whose reference
   * keeps the annotations of this use.
   */
  const rewriteCyclic = (record: JsonSchema & { $ref: string; $defs: JsonSchema }, scope: Scope): object => {
    for (const [name, definition] of Object.entries(record.$defs)) {
      if (name !== record.$ref) {
        rewrite(definition, scope);
      }
    }
    const inlined = rewrite(record.$defs[record.$ref], scope) as object;
    return { ...inlined, ...splitAnnotations(record).annotations };
  };

  /** A reference to the component a named schema is, which registers its one shape the first time. */
  const rewriteNamed = ({ $id: id, ...rest }: JsonSchema & { $id: string }, scope: Scope): object => {
    const { constraints, annotations } = splitAnnotations(rest);
    const target = `#/components/schemas/${id}`;
    const same = settled.get(id);
    if (same !== undefined && hasSameFields(same, constraints)) {
      return { $ref: target, ...annotations };
    }
    const around = borrowed;
    borrowed = new Set();
    const self = `#/components/schemas/${PLACEHOLDER}self`;
    const shaped = rewrite(constraints, new Map([...scope, [id, self]]));
    const shape = canonical(shaped);
    const known = shapes.get(id);
    if (known !== undefined && known.shape !== shape) {
      const places = [...new Set([names[known.source], names[source]])].filter(Boolean).join(' and in ');
      throw new TypeError(
        `Two different schemas are named "${id}"${places && `, in ${places}`}, and a $id is one type of OpenAPI and every SDK. Share one schema, or name the other after what it is, such as { $id: "${id}Summary" }.`,
      );
    }
    borrowed.delete(id);
    if (borrowed.size === 0) {
      settled.set(id, constraints);
    }
    borrowed = around.union(borrowed);
    if (known === undefined) {
      shapes.set(id, { shape, source });
      components[id] = replaceReferences(shaped, (reference) => (reference === self ? target : reference));
    }
    // JSON Schema 2020-12 and OpenAPI 3.1 allow annotations beside a reference.
    return { $ref: target, ...annotations };
  };

  /** One field of a schema: a reference to a name resolved against the enclosing ones, or the field rewritten. */
  const rewriteField = (key: string, child: unknown, scope: Scope): unknown => {
    if (key === '$ref' && typeof child === 'string' && ids.has(child)) {
      const known = scope.get(child);
      awaitsDefinition ||= known === undefined;
      borrowed.add(child);
      return known ?? pending(child);
    }
    return rewrite(child, scope);
  };

  /**
   * A copy of a value with every `$id`-named schema replaced by a reference to its component, registering
   * each distinct shape once, and references resolved against the enclosing names.
   */
  const rewrite = (value: unknown, scope: Scope): unknown => {
    if (Array.isArray(value)) {
      return value.map((element) => rewrite(element, scope));
    }
    if (!value || typeof value !== 'object') {
      return value;
    }
    const record = value as JsonSchema;
    if (isCyclic(record)) {
      return rewriteCyclic(record, scope);
    }
    if (typeof record.$id === 'string' && ids.has(record.$id)) {
      return rewriteNamed({ ...record, $id: record.$id }, scope);
    }
    const rewrittenRecord = Object.fromEntries(
      Object.entries(record).map(([key, child]) => [key, rewriteField(key, child, scope)]),
    );
    return rewrittenRecord;
  };

  const rewritten = schemas.map((schema, index) => {
    source = index;
    return rewrite(schema, new Map());
  });
  /**
   * A pending reference as the one component its name has once every variant is known; refused when the name
   * has several shapes or none.
   */
  const resolve = (reference: string) => {
    if (!reference.startsWith(PLACEHOLDER)) {
      return reference;
    }
    const id = reference.slice(PLACEHOLDER.length);
    if (!shapes.has(id)) {
      throw new TypeError(`Schema reference "${id}" does not name exactly one definition.`);
    }
    return `#/components/schemas/${id}`;
  };
  for (const [name, schema] of Object.entries(components)) {
    components[name] = replaceReferences(schema, resolve);
  }
  const bundled = awaitsDefinition
    ? rewritten.map((schema) => replaceReferences(schema, resolve))
    : rewritten;
  const said = componentWords(objectsIn([bundled, components]), words);
  return {
    values: bundled.map((schema) => withoutRepeats(schema, said)),
    components: Object.fromEntries(
      Object.entries(components).map(([id, schema]) => [
        id,
        { ...said.get(id), ...(withoutRepeats(schema, said) as object) },
      ]),
    ),
  };
};

/**
 * The schema with every `$id` nothing refers to removed, the definition left in place: what a reader that
 * resolves no components meets, the same as before the schema was named.
 */
const inlineSchemaNames = (value: unknown): unknown => {
  const nodes = objectsIn(value);
  if (!nodes.some((node) => '$id' in node)) {
    return value;
  }
  const references = new Set(nodes.map(({ $ref: reference }) => reference));
  /** A copy of a node without the `$id`s nothing refers to. */
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      return node.map(strip);
    }
    if (!node || typeof node !== 'object') {
      return node;
    }
    const kept = Object.fromEntries(
      Object.entries(node)
        .filter(
          ([key, child]) =>
            !(key === '$id' && typeof child === 'string' && SCHEMA_ID.test(child) && !references.has(child)),
        )
        .map(([key, child]) => [key, strip(child)]),
    );
    return kept;
  };
  return strip(value);
};

/** Points each component reference at the schema's own `$defs`. */
const local = (node: unknown): unknown =>
  replaceReferences(node, (reference) =>
    reference.startsWith('#/components/schemas/')
      ? `#/$defs/${reference.slice('#/components/schemas/'.length)}`
      : reference,
  );

/** The longest listing that writes each named definition where it is used, in characters. */
const LONGEST_INLINE = 32_768;

/**
 * How long a bundled schema would be with each reference written as the component it names, one inside itself
 * left as it is.
 */
const inlineLength = ({ values, components }: ReturnType<typeof bundleSchemas>): number => {
  const lengths = new Map<string, number>();
  const measureSchema = (schema: unknown): number => {
    let { length } = JSON.stringify(schema);
    for (const { $ref: reference } of objectsIn(schema)) {
      const name = typeof reference === 'string' ? reference.replace('#/components/schemas/', '') : '';
      const component = components[name];
      if (component !== undefined && !lengths.has(name)) {
        lengths.set(name, 0);
        lengths.set(name, measureSchema(component));
      }
      length += lengths.get(name) ?? 0;
    }
    return length;
  };
  return measureSchema(values[0]);
};

/**
 * A schema for a reader with no components, such as an MCP tool: definitions where they are used, or once
 * under `$defs` when long.
 */
export const standaloneSchema = (value: unknown): unknown => {
  const named = bundleSchemas([value]);
  const { values, components } =
    inlineLength(named) > LONGEST_INLINE ? named : bundleSchemas([inlineSchemaNames(value)]);
  if (Object.keys(components).length === 0) {
    return values[0];
  }
  const schema = local(values[0]) as Record<string, unknown>;
  const definitions = local(components);
  return { ...schema, $defs: definitions };
};
