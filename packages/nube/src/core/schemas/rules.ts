/**
 * The rules a schema states, read when the application is built. JSON Schema has its readers ignore a keyword they do not
 * know, and TypeBox takes any: `maxLenght: 80` is a limit nobody keeps, `format: 'emial'` admits any text, and a default
 * the schema itself refuses fails every call that leaves the field out.
 */
import type { TSchema } from 'typebox';
import { Format } from 'typebox/format';

import { isRecord, refuse } from '../internal/checks';
import { JSON_TYPES, walkSchema } from './bundle';
import type { JsonSchema } from './bundle';
import { jsonPointer, schemaIssues } from './issues';
import { Value, fillDefaults } from './typebox';

/**
 * What a schema may say of any value: the vocabularies of JSON Schema 2020-12 and the earlier keywords its meta-schema keeps
 * (https://json-schema.org/draft/2020-12/schema), that of OpenAPI 3.1 (https://spec.openapis.org/oas/3.1/meta/base), and the
 * mark of a secret.
 */
const OF_ANY = `$id $schema $ref $anchor $dynamicRef $dynamicAnchor $recursiveRef $recursiveAnchor $vocabulary $comment
  $defs definitions type const enum allOf anyOf oneOf not if then else title description default examples deprecated
  readOnly writeOnly example discriminator externalDocs xml secret`;
const NUMBER = 'minimum maximum exclusiveMinimum exclusiveMaximum multipleOf format';
/** What it may say of the values of one type alone. TypeBox writes a tuple with `additionalItems`, of an earlier version. */
const OF_TYPE: Readonly<Record<string, string>> = {
  string: 'minLength maxLength pattern format contentEncoding contentMediaType contentSchema',
  number: NUMBER,
  integer: NUMBER,
  array: `items minItems maxItems uniqueItems contains minContains maxContains prefixItems additionalItems
    unevaluatedItems`,
  object: `properties required additionalProperties patternProperties propertyNames minProperties maxProperties
    dependentRequired dependentSchemas dependencies unevaluatedProperties`,
  boolean: '',
  null: '',
};
/** The formats OpenAPI has beyond JSON Schema's: each says something to a reader, and refuses no value. */
const HINTS = 'password binary byte int32 int64 float double';

/** The words of a list. */
const words = (list: string): string[] => list.split(/\s+/).filter(Boolean);

/** The keywords of a node that nothing reads. `x-` starts a note of the project, and `~` what TypeBox keeps for itself. */
const unreadKeywords = (node: JsonSchema): string[] => {
  const type = String(node.type);
  const rules = Object.hasOwn(OF_TYPE, type) ? words(OF_TYPE[type] ?? '') : undefined;
  const known = new Set([...words(OF_ANY), ...(rules ?? Object.values(OF_TYPE).flatMap(words))]);
  const unread = Object.keys(node).filter((keyword) => !known.has(keyword) && !/^(?:x-|~)/.test(keyword));
  const owner = rules ? `${/^[aio]/.test(type) ? 'an' : 'a'} ${type}` : 'JSON Schema';
  const taken = rules?.length ? `, which takes ${rules.join(', ')}` : '';
  return unread.map((keyword) => `${keyword} is no rule of ${owner}${taken}. A note of yours starts with x-`);
};

/** Why a pattern does not compile, or nothing when it does. */
const patternError = (pattern: string): string | undefined => {
  try {
    // JSON Schema patterns are ECMA-262 regular expressions, read as Unicode: compiling one is the check.
    const compiled = new RegExp(pattern, 'u');
    return compiled.source === undefined ? 'It has no source' : undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

/** What to write in place of a type JSON has no value for. */
const TYPE_FIXES: Readonly<Record<string, string>> = {
  bigint: 't.String({ pattern: "^-?[0-9]+$" }) and convert it in the handler, or t.Integer()',
  undefined: 't.Optional(…) on the field, which leaves it out',
  void: 't.Optional(…) on the field, which leaves it out',
};
/** What is wrong with the types of a node: one JSON has no value for passes nothing a caller could send or read. */
const wrongTypes = ({ type }: JsonSchema): string[] =>
  [type]
    .flat()
    .filter((name) => name !== undefined && !JSON_TYPES.has(name))
    .map(
      (name) =>
        `JSON has no value of the type ${JSON.stringify(name)}. Write ${TYPE_FIXES[String(name)] ?? `one of ${[...JSON_TYPES].join(', ')}`}`
    );

/** The keywords that count, by what they count: each takes a whole number, from none up. */
const COUNTS = ['Length', 'Items', 'Properties'];
/** What is wrong with the limits of a node: no value is within them. */
const wrongLimits = (node: JsonSchema): string[] => {
  const { enum: choices, required, properties, additionalProperties, patternProperties } = node;
  const uncounted = COUNTS.flatMap((counted) => [`min${counted}`, `max${counted}`]).filter(
    (keyword) =>
      node[keyword] !== undefined && !(Number.isInteger(node[keyword]) && Number(node[keyword]) >= 0)
  );
  const crossed = [
    ['minimum', 'maximum'],
    ...COUNTS.map((counted) => [`min${counted}`, `max${counted}`]),
  ].filter(([least = '', most = '']) => Number(node[least]) > Number(node[most]));
  const isClosed = isRecord(properties) && additionalProperties === false && patternProperties === undefined;
  const missing = isClosed && Array.isArray(required) ? required.filter((name) => !(name in properties)) : [];
  return [
    ...uncounted.map((keyword) => `${keyword} takes a whole number, 0 or more`),
    ...crossed.map(([least, most]) => `its ${least} is over its ${most}, so no value passes`),
    ...missing.map((name) => `it requires ${name}, a field it does not declare, so no value passes`),
    ...(Array.isArray(choices) && !choices.length ? ['its enum is empty, so no value passes'] : []),
  ];
};

/** What is wrong with the rules of a node: none of them does what it says. */
const wrongRules = (node: JsonSchema): string[] => {
  const { format, pattern, patternProperties, secret } = node;
  const faults = [...unreadKeywords(node), ...wrongTypes(node), ...wrongLimits(node)];
  const formats = [...Format.Entries().map(([name]) => name), ...words(HINTS)];
  if (typeof format === 'string' && !formats.includes(format)) {
    faults.push(
      `no format is called "${format}", so any value passes. Write ${formats.join(', ')}, or a rule of yours with t.Refine`
    );
  }
  const patterns = Object.keys(isRecord(patternProperties) ? patternProperties : {}).map((keys) => [
    'the pattern of its keys',
    keys,
  ]);
  if (typeof pattern === 'string') {
    patterns.push(['its pattern', pattern]);
  }
  for (const [owner, source = ''] of patterns) {
    const error = patternError(source);
    if (error !== undefined) {
      faults.push(`${owner} does not compile: ${error}`);
    }
  }
  if (secret !== undefined && typeof secret !== 'boolean') {
    faults.push('secret takes true, or nothing');
  }
  return faults;
};

/** Whether a schema refers to another, which a part of a recursive one cannot be read without. */
const holdsReference = (schema: JsonSchema): boolean => {
  let isHeld = false;
  walkSchema(schema, '', (node) => {
    isHeld ||= isRecord(node) && '$ref' in node;
  });
  return isHeld;
};
/** What a node says of its own default, once the defaults of its fields are filled in, as a call does. */
const wrongDefault = (node: JsonSchema): string[] => {
  if (node.default === undefined || holdsReference(node)) {
    return [];
  }
  const schema = node as TSchema;
  const [issue] = schemaIssues(Value.Errors(schema, fillDefaults(schema, undefined)));
  if (!issue) {
    return [];
  }
  const field = jsonPointer(issue.path);
  return [`its default ${field && `${field} `}${issue.message}`];
};

/**
 * Refuses schemas that state a rule nothing keeps, or a default they refuse, naming each field. The rules come first, since
 * a default is read by those beside it.
 */
export const refuseWrongRules = (declaration: string, schemas: Record<string, unknown>): void => {
  for (const faultsOf of [wrongRules, wrongDefault]) {
    const faults: string[] = [];
    for (const [place, schema] of Object.entries(schemas)) {
      walkSchema(schema, place, (node, path) => {
        const wrong = isRecord(node) ? faultsOf(node) : [];
        faults.push(...wrong.map((fault) => `${declaration}: ${path}: ${fault}.`));
      });
    }
    refuse(faults.length, faults.join('\n'));
  }
};
