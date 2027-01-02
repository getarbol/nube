/** Schemas that several services share by their `$id`. */
import type { TSchema } from 'typebox';

/** Where a shared schema keeps its own words, out of its JSON. TypeBox copies it with the schema. */
const OWN = '~own';
type Words = Readonly<Record<string, unknown>>;

/** The keywords that say what a schema is, in words. */
export const WORDS = ['title', 'description', 'examples'] as const;

/**
 * A schema whose component of OpenAPI is the same in every service: its own words stay in it, and those of
 * one field, such as `Type.With(Timestamp, { description: 'When it was sent.' })`, go beside the reference.
 */
export const named = <S extends TSchema>(schema: S): S => {
  const words = Object.fromEntries(
    WORDS.flatMap((word) => (word in schema ? [[word, (schema as Words)[word]]] : [])),
  );
  return Object.defineProperty(schema, OWN, { value: words });
};
/** The own words of a shared schema, or of a copy of it. */
export const ownWords = (schema: object): Words | undefined =>
  (Object.getOwnPropertyDescriptor(schema, OWN) as { value: Words } | undefined)?.value;

/** Where a schema says that Nube made it, out of its JSON. TypeBox copies it too. */
const MADE = '~made';
/**
 * A schema that Nube makes for one project from its own, such as the answer of one payer or the documents
 * that it takes. It is no copy that the project wrote.
 */
export const fromNube = <S extends TSchema>(schema: S): S =>
  Object.defineProperty(schema, MADE, { value: true });
/** Whether Nube made a schema, or what this one is a copy of. */
export const isFromNube = (schema: object): boolean => MADE in schema || OWN in schema;
