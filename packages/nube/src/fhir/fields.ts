/**
 * The primitive types of FHIR R4 and the ways a field holds a value: one or a list, of a closed list of codes, or of the
 * type it is in. The generated modules of `r4/` say with these what HL7's definitions say.
 */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Memory } from 'typebox/system';

import { named } from '../core/schemas/named';

const DATE = '(?:[0-9](?:[0-9](?:[0-9][1-9]|[1-9]0)|[1-9]00)|[1-9]000)';
const MONTH = '(?:0[1-9]|1[0-2])';
const DAY = '(?:0[1-9]|[1-2][0-9]|3[0-1])';
const TIME = '(?:[01][0-9]|2[0-3]):[0-5][0-9]:(?:[0-5][0-9]|60)(?:\\.[0-9]+)?';
const OFFSET = '(?:Z|[+-](?:(?:0[0-9]|1[0-3]):[0-5][0-9]|14:00))';

/** The largest number a FHIR `integer` holds. */
const LARGEST = 2_147_483_647;

/** A text that is not empty: FHIR has no empty value, and leaves the field out. */
export const string = Type.String({ minLength: 1 });
/** A text in Markdown. */
export const markdown = string;
/** A fragment of XHTML. */
export const xhtml = string;
/** A code of a list: no space before, after or twice in a row. */
export const code = Type.String({ pattern: '^\\S+(?:\\s\\S+)*$' });
/** The id of a resource. */
export const id = Type.String({ pattern: '^[A-Za-z0-9.-]{1,64}$' });
/** A URI, absolute or relative. */
export const uri = Type.String({ pattern: '^\\S+$' });
/** A URI that is an address. */
export const url = uri;
/** The URI of a definition, with `|` and its version when it has one. */
export const canonical = uri;
/** An OID as a URI. */
export const oid = Type.String({ pattern: '^urn:oid:[0-2](?:\\.(?:0|[1-9][0-9]*))+$' });
/** A UUID as a URI. */
export const uuid = Type.String({
  pattern: '^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
});
/** Bytes, in base64. */
export const base64Binary = Type.String({ pattern: '^[0-9A-Za-z+/=\\s]+$' });
/** A day, or as much of it as is known: `1985`, `1985-03` or `1985-03-21`. */
export const date = named(
  Type.String({
    $id: 'FhirDate',
    pattern: `^${DATE}(?:-${MONTH}(?:-${DAY})?)?$`,
    description: 'A day, or as much of it as is known: 1985, 1985-03 or 1985-03-21.',
  })
);
/** A day, or as much of it as is known, or a moment with its time zone. */
export const dateTime = named(
  Type.String({
    $id: 'FhirDateTime',
    pattern: `^${DATE}(?:-${MONTH}(?:-${DAY}(?:T${TIME}${OFFSET})?)?)?$`,
    description:
      'A day, or as much of it as is known, or a moment: 2026-12, 2026-12-20 or 2026-12-20T10:00:00-05:00.',
  })
);
/** A moment, to the second at least, with its time zone. */
export const instant = named(
  Type.String({
    $id: 'FhirInstant',
    pattern: `^${DATE}-${MONTH}-${DAY}T${TIME}${OFFSET}$`,
    description: 'A moment, with its time zone: 2026-12-20T10:00:00-05:00.',
  })
);
/** An hour of the day, with no time zone. */
export const time = Type.String({ pattern: `^${TIME}$` });
/** Yes or no. */
export const boolean = Type.Boolean();
/** A number with decimals. */
export const decimal = Type.Number();
/** A whole number of 32 bits. */
export const integer = Type.Integer({ minimum: -LARGEST - 1, maximum: LARGEST });
/** A whole number from 0. */
export const unsignedInt = Type.Integer({ minimum: 0, maximum: LARGEST });
/** A whole number from 1. */
export const positiveInt = Type.Integer({ minimum: 1, maximum: LARGEST });

/** One of the codes of a list that FHIR closes. */
export const oneOf = (...codes: string[]): TSchema => Type.Enum(codes);

/** The type being declared, or one it is inside of, by its name: how a type holds others of its own. */
export const itself = (name: string): TSchema => Type.Ref(name);

/** A field that holds one value. Memory keeps what TypeBox hides on a schema, such as a rule of its own. */
export const one = (schema: TSchema, description: string): TSchema =>
  Memory.Update(schema, {}, { description }) as TSchema;

/**
 * A field that holds a list, which is never empty: FHIR leaves the field out. `x-fhir-max` says that FHIR puts no end to it, which
 * lets a tool answer the resource.
 */
export const many = (schema: TSchema, description: string): TSchema =>
  Type.Array(schema, { minItems: 1, description, 'x-fhir-max': '*' });

/** A field that holds a collection, such as the entries of a `Bundle`, which a tool answers by pages. */
export const collection = (schema: TSchema, description: string): TSchema =>
  Type.Array(schema, { minItems: 1, description });

/** A coded value, as a value is once its schema passed. */
interface Coded {
  readonly system?: string;
  readonly code?: string;
}

/** The codes a list takes, by their system. */
type Codes = Readonly<Record<string, readonly string[]>>;

/**
 * A `Coding` or a `CodeableConcept` whose list of codes FHIR closes: the value, or one of its codings, is of the list, so a
 * concept that has a text alone is refused. A coding with no system is read as one of the list, since the examples Colombia
 * publishes of its health record (RDA) leave it out.
 */
export const bound = (schema: TSchema, codes: Codes): TSchema =>
  Type.Refine(
    schema,
    (concept) => {
      const { coding = [concept as Coded] } = concept as { coding?: readonly Coded[] };
      const all = Object.values(codes).flat();
      return coding.some(
        ({ system, code: given }) =>
          given !== undefined && (system === undefined ? all : codes[system])?.includes(given) === true
      );
    },
    () =>
      `must have a code of ${Object.entries(codes)
        .map(([system, taken]) => `${system}: ${taken.join(', ')}`)
        .join('; or of ')}`
  );
