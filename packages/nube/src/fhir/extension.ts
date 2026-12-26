/**
 * `Extension`, how FHIR says what it has no field for, and `Element`, where a primitive value has its own. Every element of
 * every resource takes them, so what they publish is short: the names and the types of a value are a rule of the schema.
 */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';

import { named } from '../core/schemas/named';
import { fhirObject } from './fhir-object';
import type { FhirSchema } from './fhir-object';
import { itself, many, one, string, uri } from './fields';
import { PRIMITIVE_VALUES, VALUES } from './r4/extension';
import type { BaseElement, Extension as ExtensionType } from './r4/extension';

/** Whether a value is of a primitive type of FHIR. */
const isOf = (schema: TSchema, value: unknown): boolean => {
  const { type, pattern, minLength, minimum, maximum } = schema as {
    type: 'string' | 'number' | 'integer' | 'boolean';
    pattern?: string;
    minLength?: number;
    minimum?: number;
    maximum?: number;
  };
  if (typeof value === 'number') {
    return (
      (type === 'number' || (type === 'integer' && Number.isInteger(value))) &&
      value >= (minimum ?? value) &&
      value <= (maximum ?? value)
    );
  }
  return typeof value === 'string'
    ? type === 'string' &&
        value.length >= (minLength ?? 0) &&
        (!pattern || new RegExp(pattern, 'u').test(value))
    : type === typeof value;
};

const isObject = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Whether a field of an extension is one FHIR has, with a value of its type. */
const isKnown = (name: string, value: unknown): boolean => {
  const primitive = PRIMITIVE_VALUES[name];
  return (
    ['id', 'url', 'extension'].includes(name) ||
    (primitive
      ? isOf(primitive, value)
      : isObject(value) && (VALUES.has(name) || PRIMITIVE_VALUES[name.slice(1)] !== undefined))
  );
};

/** Whether an extension has one value, of the type its field names, or extensions of its own. */
const hasOneValue = (extension: object): boolean => {
  const fields = Object.entries(extension);
  const held = new Set(
    fields.map(([name]) => name.replace(/^_/, '')).filter((name) => name !== 'id' && name !== 'url')
  );
  return held.size === 1 && fields.every(([name, value]) => isKnown(name, value));
};

/** Something FHIR has no field for: the URL that says what it is, and either its value or extensions of its own. */
export type Extension = ExtensionType;
/**
 * Something FHIR has no field for: the URL that says what it is, and either its value, in the field of its type, or extensions of
 * its own. A value of a primitive type, such as `valueDate`, is checked as that type. One of any other, such as `valueCoding`, is
 * checked to be an object: the schema of its own type says the rest.
 */
export const Extension: FhirSchema<Extension> = named(
  Type.Refine(
    Type.Object(
      {
        id: Type.Optional(one(string, 'Its id inside the resource.')),
        url: one(uri, 'The URL of its definition, which says what it means and of which type its value is.'),
        extension: Type.Optional(many(itself('Extension'), 'Extensions of its own, in place of a value.')),
      },
      {
        $id: 'Extension',
        additionalProperties: true,
        description:
          'Something FHIR has no field for. Its value is in the field of its type, such as valueString, valueCode, valueBoolean, valueDate, valueCoding or valueReference.',
      }
    ),
    hasOneValue,
    () => 'must have one value, in the field of its type such as valueString, or extensions of its own'
  )
) as unknown as FhirSchema<Extension>;

/** The id and the extensions of a primitive value, in the field of its name with `_` before it. */
export type Element = BaseElement;
/** The id and the extensions of a primitive value, in the field of its name with `_` before it. */
export const Element: FhirSchema<Element> = fhirObject(
  'Element',
  'The id and the extensions of a primitive value.',
  {
    fields: () => ({
      id: one(string, 'Its id inside the resource.'),
      extension: many(Extension, 'What an extension adds to it.'),
    }),
  }
);

/** What FHIR writes in the place of a required value that nobody knows. */
export const UNKNOWN: Element = {
  extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/data-absent-reason', valueCode: 'unknown' }],
};
