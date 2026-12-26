/**
 * How a type of schema.org is a schema: an object that says its `@type`, whose every field is optional and holds one value or
 * several, as schema.org says of all of them. The generated modules of `vocabulary/` say with these what each type has.
 */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';

/** One value, or a list of them: schema.org puts no limit to any field. */
export type OneOrMany<T> = T | T[];

/** What says of which type a thing is, and which one it is. */
export interface Typed<Name extends string = string> {
  /** The vocabulary its names are of, for a thing that a web page or another system reads. */
  '@context'?: string;
  /** Its type. */
  '@type': Name;
  /** The address that identifies it. */
  '@id'?: string;
}

/**
 * A thing that another holds and that is one of its own, such as the organization a place is of: its `@type`, the address or
 * the name that tells which one, and any other field. Its own schema says what the rest is.
 */
export type AnyThing =
  | Typed
  | (Typed & {
      /** The name people know it by. */
      name?: string;
      /** Its page. */
      url?: string;
      /** Any other field of its type. */
      [field: string]: unknown;
    });

/** The schema of a type of schema.org: a TypeBox object, so `Type.Pick`, `Type.Omit` and `.properties` take its fields. */
export type EntitySchema<T> = Type.TObject<{
  [Field in keyof T]-?: object extends Pick<T, Field>
    ? Type.TOptional<Type.TUnsafe<Exclude<T[Field], undefined>>>
    : Type.TUnsafe<T[Field]>;
}>;

/** Things of their own that a field holds, by the types they are of. */
interface Things {
  readonly types: readonly string[];
}
/** What each field of a type holds, by its name: one of these. */
export type Fields = Record<string, readonly (TSchema | Things)[]>;

/** A value of an enumeration, by its name, `Monday`, or by its address, `https://schema.org/Monday`. */
export type MemberOf<Name extends string> = Name | `https://schema.org/${Name}`;
/** The schema of an enumeration. */
export type MemberSchema<T> = Type.TUnsafe<T>;

/** A text, which is also how an address is written. */
export const text = Type.String();
/** A number. */
export const number = Type.Number();
/** Yes or no. */
export const yesOrNo = Type.Boolean();
/** A day, or as much of it as is known, as ISO 8601 writes it. */
export const date = Type.String({ pattern: '^[0-9]{4}(?:-[0-9]{2}(?:-[0-9]{2})?)?$' });
const HOUR = '[0-9]{2}:[0-9]{2}(?::[0-9]{2}(?:\\.[0-9]+)?)?(?:Z|[+-][0-9]{2}:?[0-9]{2})?';
/** A moment, as ISO 8601 writes it: its seconds and its time zone may be left out. */
export const dateTime = Type.String({ pattern: `^[0-9]{4}-[0-9]{2}-[0-9]{2}T${HOUR}$` });
/** An hour of the day, as ISO 8601 writes it. */
export const time = Type.String({ pattern: `^${HOUR}$` });
/** A length of time, as ISO 8601 writes it: `PT30M`. */
export const duration = Type.String({
  pattern:
    '^P(?=.)(?:[0-9.]+Y)?(?:[0-9.]+M)?(?:[0-9.]+W)?(?:[0-9.]+D)?(?:T(?=.)(?:[0-9.]+H)?(?:[0-9.]+M)?(?:[0-9.]+S)?)?$',
});

const address = Type.String({ pattern: String.raw`^\S+$`, description: 'The address that identifies it.' });
const anyThing = Type.Object(
  {
    '@type': Type.String({ description: 'Its type, such as Person.' }),
    '@id': Type.Optional(address),
    name: Type.Optional(Type.String({ description: 'The name people know it by.' })),
    url: Type.Optional(Type.String({ description: 'Its page.' })),
  },
  { $id: 'SchemaOrgAnyThing', additionalProperties: true }
);

/** A thing of its own, of one of these types or of a kind of them. */
export const thingOf = (...types: string[]): Things => ({ types });
const isThings = (held: TSchema | Things): held is Things => 'types' in held;

/** What a field holds: one of these. */
export const some = (...held: (TSchema | Things)[]): readonly (TSchema | Things)[] => held;

/** `openingHours` as words: `opening hours`. */
const wordsOf = (name: string): string =>
  name
    .replaceAll(/(?<=[a-z0-9])(?=[A-Z][a-z])/gu, ' ')
    .replaceAll(/ [A-Z]/gu, (start) => start.toLowerCase());

/** A field: one value or several of what it holds, with its name in words, its page and the types of the things it holds. */
const fieldOf = (name: string, held: readonly (TSchema | Things)[]): TSchema => {
  const schemas = held.map((one) => (isThings(one) ? anyThing : one));
  const types = held.filter(isThings).flatMap((one) => one.types);
  const ofTypes = types.length ? ` A thing is of type ${types.join(' or ')}, or of a kind of it.` : '';
  const [first = text] = schemas;
  return Type.Union([...schemas, Type.Array(schemas.length > 1 ? Type.Union(schemas) : first)], {
    description: `Its ${wordsOf(name)}: https://schema.org/${name}.${ofTypes}`,
  });
};

/** The name a type has in OpenAPI, where a FHIR `Organization` may be too. A schema's name starts with a letter. */
const schemaName = (type: string): string => `SchemaOrg${type}`;

/** A type of schema.org as a closed object. */
export const entity = <T>(type: string, fields: () => Fields): EntitySchema<T> =>
  Type.Object(
    {
      '@context': Type.Optional(
        Type.String({
          pattern: String.raw`^https?://schema\.org/?$`,
          description: 'The vocabulary its names are of: https://schema.org.',
        })
      ),
      '@type': Type.Literal(type, { description: `Always "${type}".` }),
      '@id': Type.Optional(address),
      ...Object.fromEntries(
        Object.entries(fields()).map(([name, held]) => [name, Type.Optional(fieldOf(name, held))])
      ),
    },
    { $id: schemaName(type), additionalProperties: false, description: `https://schema.org/${type}` }
  ) as unknown as EntitySchema<T>;

/** An enumeration of schema.org: its values by their names and by their addresses. */
export const members = <Value extends string>(
  enumeration: string,
  names: readonly string[]
): MemberSchema<Value> =>
  Type.Enum([...names, ...names.map((name) => `https://schema.org/${name}`)], {
    $id: schemaName(enumeration),
    description: `One of the values of https://schema.org/${enumeration}, by its name or its address.`,
  }) as unknown as MemberSchema<Value>;
