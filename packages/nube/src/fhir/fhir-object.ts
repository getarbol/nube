/**
 * A FHIR type as a TypeBox object: closed, named as FHIR names it, with its choices and with the `_name` beside each
 * primitive. It knows of no type in particular.
 */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';

import { named } from '../core/schemas/named';

/**
 * The schema of a FHIR type `T`: a TypeBox object, so `Type.Pick`, `Type.Omit` and `.properties` take its fields by name. Each
 * field answers its own type, which the editor shows by its FHIR name, such as `HumanName[]`.
 */
export type FhirSchema<T> = Type.TObject<{
  [Field in keyof T]-?: object extends Pick<T, Field>
    ? Type.TOptional<Type.TUnsafe<Exclude<T[Field], undefined>>>
    : Type.TUnsafe<T[Field]>;
}>;

/** The fields of a choice by its name, such as `onset[x]`: `onsetDateTime`, `onsetAge` and the rest. */
type Choices = Readonly<Record<string, readonly string[]>>;

/** What a type says of its fields beside what each holds. */
export interface Rules {
  /** The fields a value never lacks. */
  readonly required?: readonly string[];
  /** The choices of which a value has one field at most. */
  readonly choices?: Choices;
  /** The choices of which a value has one field. */
  readonly requiredChoices?: Choices;
}

/** The fields of each choice of a type, by its schema: a value has one of them at most. */
export const choicesOf = new WeakMap<object, readonly (readonly string[])[]>();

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
      return isPrimitive(items ?? schema) ? [[`_${name}`, items ? ofEach : element]] : [];
    })
  );
};

/** How many fields of a choice a value has. A primitive that has only extensions counts. */
const countOf = (written: object, names: readonly string[]): number =>
  names.filter((name) => Object.hasOwn(written, name) || Object.hasOwn(written, `_${name}`)).length;

/** What a value that breaks the rule of a choice is told. */
const choiceMessage = (choices: Choices, amount: string): string[] =>
  Object.entries(choices).map(
    ([choice, names]) =>
      `must have ${amount} ${choice}${names.length > LISTED ? '' : `: ${names.join(', ')}`}`
  );

/**
 * The fields of a type, by name. A function says them, so a bundler leaves out a type that nothing uses with all it holds: a Worker
 * that keeps patients carries no `Questionnaire`.
 */
export type Fields = () => Record<string, TSchema>;

/** A type's fields, and what else it says of them. */
interface Declaration {
  /** Those every type of its kind has. */
  readonly common?: Fields;
  /** Its own, by name. */
  readonly fields: Fields;
  /** `Element`, for the `_name` of its primitives. */
  readonly element?: TSchema;
  readonly rules?: Rules;
}

/** A FHIR type as a closed object, a component of OpenAPI by the name FHIR gives it. */
export const fhirObject = <T>(
  name: string,
  description: string,
  { common, fields, element, rules = {} }: Declaration
): FhirSchema<T> => {
  const { choices = {}, requiredChoices = {} } = rules;
  const required = new Set(rules.required);
  const own = fields();
  const all = { ...common?.(), ...own, ...(element ? besides(own, element) : {}) };
  const schema = Type.Object(
    Object.fromEntries(
      Object.entries(all).map(([field, held]) => [field, required.has(field) ? held : Type.Optional(held)])
    ),
    { $id: name, additionalProperties: false, description }
  );
  const atMostOne = Object.values(choices);
  const exactlyOne = Object.values(requiredChoices);
  const ruled =
    atMostOne.length + exactlyOne.length === 0
      ? schema
      : Type.Refine(
          schema,
          (written) =>
            atMostOne.every((names) => countOf(written, names) <= 1) &&
            exactlyOne.every((names) => countOf(written, names) === 1),
          () =>
            [...choiceMessage(requiredChoices, 'one'), ...choiceMessage(choices, 'at most one')].join('; ')
        );
  choicesOf.set(ruled, [...atMostOne, ...exactlyOne]);
  return named(ruled) as unknown as FhirSchema<T>;
};
