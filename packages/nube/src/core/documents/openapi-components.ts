/**
 * The named components of an OpenAPI document. Each name says what it holds, `CreateNoteBody` or
 * `NoteNotFoundError`, since an SDK generator names its types by them.
 */
import { capitalize } from '../http/names';
import { refuse } from '../internal/checks';
import { canonical } from '../schemas/bundle';

/** A local reference to a component schema. */
export interface SchemaReference {
  $ref: string;
}

/**
 * A camelCase name or an uppercase code in PascalCase: `createNote` is `CreateNote`, `NOTE_NOT_FOUND`
 * `NoteNotFound`.
 */
export const pascalCase = (name: string): string => {
  const words = /^[A-Z0-9_]+$/v.test(name) ? name.toLowerCase().split('_') : [name];
  return words.map(capitalize).join('');
};

/**
 * The names a generator gives each operation's own types, which a component must not take: openapi-typescript
 * and Hey API write `CreateNoteData`, `CreateNoteResponse` and `CreateNoteError`, and the OpenAPI Generator
 * `CreateNoteRequest`.
 */
const GENERATED_SUFFIXES = ['Data', 'Error', 'Errors', 'Response', 'Responses', 'Request'];

/** The component names a generator writes for an operation's own types: `createNote`'s `CreateNoteResponse`. */
export const generatedNames = (operation: string): string[] => {
  const name = pascalCase(operation);
  return GENERATED_SUFFIXES.map((suffix) => `${name}${suffix}`);
};

/** The component schemas of a document, each name given to one schema only. */
export class ComponentSchemas {
  /** The schemas by name, in the order they were added. */
  readonly schemas: Record<string, unknown> = {};

  /** Names a schema and answers a reference to it. */
  add(name: string, schema: unknown): SchemaReference {
    const existing = this.schemas[name];
    refuse(
      existing !== undefined && canonical(existing) !== canonical(schema),
      `Two different schemas claim the OpenAPI component ${name}.`,
    );
    this.schemas[name] = schema;
    return { $ref: `#/components/schemas/${name}` };
  }
}

/** The input of an operation that takes nothing. */
export const EMPTY_OBJECT = {
  type: 'object',
  description: 'No fields.',
  additionalProperties: false,
  properties: {},
};
