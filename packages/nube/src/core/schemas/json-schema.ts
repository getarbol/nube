/**
 * JSON Schema as Nube reads it: the keywords TypeBox leaves out of its types, the type a schema decodes to and the
 * pointer an issue names its value by. Types and plain text alone, so a browser loads no validator for it.
 */
import type { TSchema } from 'typebox';

export type { StaticDecode } from 'typebox';

/**
 * A schema's JSON Schema keywords, as Nube reads them to publish, route and check a contract. TypeBox 1.x
 * types a schema without its options, so a service reads one through this view:
 * `(schema as SchemaKeywords).pattern`.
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
