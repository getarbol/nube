/** JSON Schema as Nube reads it. Types and plain text alone, so a browser loads no validator for it. */
import type { TSchema } from 'typebox';

/** What a schema holds in code, where a date is `Temporal`: the package's own `Static`. */
export type { StaticDecode } from 'typebox';
/** What a schema holds in JSON, where a date is text. */
export type { StaticEncode } from 'typebox';

/**
 * A schema's JSON Schema keywords, as Nube reads them to publish, route and check a contract. TypeBox 1.x
 * types a schema without its options, so a service reads one through this view: `(schema as
 * SchemaKeywords).pattern`.
 *
 * @see https://json-schema.org/understanding-json-schema/keywords
 */
export interface SchemaKeywords extends TSchema {
  $id?: string;
  type?: string | string[];
  description?: string;
  default?: unknown;
  enum?: readonly unknown[];
  const?: unknown;
  properties?: Record<string, SchemaKeywords>;
  required?: string[];
  additionalProperties?: boolean | SchemaKeywords;
  patternProperties?: Record<string, SchemaKeywords>;
  items?: SchemaKeywords | SchemaKeywords[];
  anyOf?: SchemaKeywords[];
  allOf?: SchemaKeywords[];
  oneOf?: SchemaKeywords[];
  minProperties?: number;
  maxProperties?: number;
  $ref?: string;
  $defs?: Record<string, SchemaKeywords>;
  pattern?: string;
  format?: string;
  minLength?: number;
  maxLength?: number;
}

/** The segments of a JSON Pointer (RFC 6901), unescaped: `/notes/0/a~1b` is `notes`, `0` and `a/b`. */
export const pointerSegments = (pointer: string): string[] =>
  pointer
    .split('/')
    .slice(1)
    .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'));

/**
 * The expression of a `pattern`, read as JSON Schema says: with `u`, since `v` refuses some that a schema may
 * have.
 */
export const schemaPattern = (pattern: string): RegExp =>
  // eslint-disable-next-line require-unicode-regexp -- the flag that JSON Schema names.
  new RegExp(pattern, 'u');
