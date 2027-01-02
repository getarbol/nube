/**
 * A FHIR type as a TypeBox object: closed, named as FHIR names it, with its choices and with the `_name`
 * beside each primitive. It knows of no type in particular.
 */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Memory } from 'typebox/system';

import { named } from '../core/schemas/named';
import { one } from './fields';
import type { Choice, Required } from './fields';

/** The schema of a FHIR type `T`: a TypeBox object, for `Type.Pick`, `Type.Omit` and `.properties`. */
export type FhirSchema<T> = Type.TObject<{
  [Field in keyof T]-?: object extends Pick<T, Field>
    ? Type.TOptional<Type.TUnsafe<T[Field]>>
    : Type.TUnsafe<T[Field]>;
}>;

/** The fields of each choice of a type, by its schema: a value has one of them at most. */
export const typeChoices = new WeakMap<object, readonly (readonly string[])[]>();

/** The names a message lists of a choice, which may have fifty. */
const LISTED = 12;

/** Whether a schema is of a primitive type, which has no room of its own for an id or an extension. */
const isPrimitive = (schema: TSchema): boolean => {
  const { type, enum: codes } = schema as { type?: string; enum?: unknown };
  return codes !== undefined || ['string', 'number', 'integer', 'boolean'].includes(type ?? '');
};

/** The fields named `_birthDate`, of `birthDate`: the id and the extensions of a primitive value. */
const besides = (fields: Record<string, TSchema>, element: TSchema): Record<string, TSchema> => {
  const ofEach = Type.Array(Type.Union([element, Type.Null()]), {
    minItems: 1,
    description: 'Those of each one.',
    'x-fhir-max': '*',
  });
  return Object.fromEntries(
    Object.entries(fields).flatMap(([name, schema]): [string, TSchema][] => {
      const { items } = schema as { items?: TSchema };
      if (!isPrimitive(items ?? schema)) {
        return [];
      }
      if (!items) {
        return [[`_${name}`, element]];
      }
      // R4 JSON permits a placeholder on either side of a repeated primitive.
      const list = Memory.Update(schema, {}, { items: Type.Union([items, Type.Null()]) }) as TSchema;
      return [
        [name, list],
        [`_${name}`, ofEach],
      ];
    }),
  );
};

/** A null holds a place for the other list. An all-null list must be left out. */
const positionsMatch = (list: unknown, other: unknown) =>
  !Array.isArray(list) ||
  (list.some((part) => part !== null) &&
    list.every(
      (part, index) =>
        part !== null || (Array.isArray(other) && other[index] !== undefined && other[index] !== null),
    ));

const aligned = (written: Record<string, unknown>, name: string): boolean => {
  const facts = written[name];
  const details = written[`_${name}`];
  return positionsMatch(facts, details) && positionsMatch(details, facts);
};

/**
 * The fields of a type, by name. A function says them, so a bundler leaves out a type that nothing uses with
 * all it holds: a Worker that keeps patients carries no `Questionnaire`.
 */
export type Fields = () => Record<string, TSchema | Choice | Required>;

/** A field as its type declares it, and what it is in JSON: one field, or one for each type of a choice. */
interface Declared {
  readonly name: string;
  readonly isRequired: boolean;
  readonly isChoice: boolean;
  readonly schemas: readonly (readonly [name: string, schema: TSchema])[];
}

const readField = ([name, field]: [string, TSchema | Choice | Required]): Declared => {
  const { held, isRequired } = 'isRequired' in field ? field : { held: field, isRequired: false };
  if (!('types' in held)) {
    return { name, isRequired, isChoice: false, schemas: [[name, held]] };
  }
  const schemas = Object.entries(held.types).map(
    ([type, schema]) =>
      [`${name}${type.charAt(0).toUpperCase()}${type.slice(1)}`, one(schema, held.description)] as const,
  );
  return { name: `${name}[x]`, isRequired, isChoice: true, schemas };
};
const schemasByName = (fields: readonly Declared[]): Record<string, TSchema> =>
  Object.fromEntries(fields.flatMap(({ schemas }) => schemas));

/** How many fields of a choice a value has. A primitive that has only extensions counts. */
const countFields = (written: object, { schemas }: Declared): number =>
  schemas.filter(([name]) => Object.hasOwn(written, name) || Object.hasOwn(written, `_${name}`)).length;
const isChosen = (written: object, choice: Declared): boolean => {
  const count = countFields(written, choice);
  return count === 1 || (count === 0 && !choice.isRequired);
};
/** What a value that breaks the rule of a choice is told. */
const choiceMessage = ({ name, isRequired, schemas }: Declared): string => {
  const names = schemas.length > LISTED ? '' : `: ${schemas.map(([field]) => field).join(', ')}`;
  return `must have ${isRequired ? 'one' : 'at most one'} ${name}${names}`;
};

/** What a FHIR type has beside its name. */
interface Declaration {
  /** The fields that every type of its kind has. */
  readonly common?: Fields;
  /** Its own, by name. */
  readonly fields: Fields;
  /** `Element`, for the `_name` of its primitives. */
  readonly element?: TSchema;
}

/** A FHIR type as a closed object, a component of OpenAPI by the name FHIR gives it. */
export const fhirObject = <T>(
  name: string,
  description: string,
  { common = () => ({}), fields, element }: Declaration,
): FhirSchema<T> => {
  const inherited = Object.entries(common()).map(readField);
  const declared = Object.entries(fields()).map(readField);
  const required = new Set(
    [...inherited, ...declared].filter(({ isRequired }) => isRequired).map((field) => field.name),
  );
  const own = schemasByName(declared);
  const all = { ...schemasByName(inherited), ...own, ...(element ? besides(own, element) : {}) };
  const schema: TSchema = Type.Object(
    Object.fromEntries(
      Object.entries(all).map(([field, held]) => [field, required.has(field) ? held : Type.Optional(held)]),
    ),
    { $id: name, additionalProperties: false, description },
  );
  // A message says first the choices that a value always makes.
  const choices = declared
    .filter(({ isChoice }) => isChoice)
    .toSorted((first, second) => Number(second.isRequired) - Number(first.isRequired));
  const chosen =
    choices.length === 0
      ? schema
      : Type.Refine(
          schema,
          (written) => choices.every((choice) => isChosen(written as object, choice)),
          () => choices.map(choiceMessage).join('; '),
        );
  const repeated = Object.entries(own)
    .filter(([field, held]) => 'items' in held && Object.hasOwn(all, `_${field}`))
    .map(([field]) => field);
  const checked =
    repeated.length === 0
      ? chosen
      : Type.Refine(
          chosen,
          (written) => repeated.every((field) => aligned(written as Record<string, unknown>, field)),
          () => 'a null in a repeated primitive needs an element in the same position in its companion list',
        );
  typeChoices.set(
    checked,
    choices.map(({ schemas }) => schemas.map(([field]) => field)),
  );
  return named(checked) as unknown as FhirSchema<T>;
};
