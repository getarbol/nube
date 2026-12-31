/**
 * Schemas that write what the code holds in the shape that somebody else asks for, and know what it lacks for
 * it: a guide of FHIR is one. Nube writes each before it answers, and says all that is missing at once.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';
import type { SchemaKeywords } from './json-schema';

/** What keeps a record from going out as a guide asks for it, field by field: one of `FieldIssues`. */
export interface GuideIssue {
  /** `MISSING`: nobody said it. `INVALID`: it was said in a way that the guide or FHIR does not take. */
  code: 'MISSING' | 'INVALID';
  /** Where it is, as an RFC 6901 pointer from the record: `/patient/birthDate`. */
  path: string;
  /** What was expected, for people. */
  message: string;
}
/** What a guide says of one field: an issue, or that it has no place for it and the record goes without it. */
export interface GuideNote extends Omit<GuideIssue, 'code'> {
  code: GuideIssue['code'] | 'LEFT_OUT';
}
/** A record, or a part of one, in the JSON that a guide asks for, and all that the guide says of it. */
export interface Written<Json = unknown> {
  readonly json: Json;
  readonly notes: readonly GuideNote[];
}
/** What a schema that writes keeps out of its JSON. */
export interface Writer {
  /** Writes what the code holds. */
  readonly write: (said: never) => Written;
}

/** Whether a note keeps a record from going out. */
export const stops = (note: GuideNote): note is GuideIssue => note.code !== 'LEFT_OUT';
/** Each note once, as two rules may ask for the same. */
export const onceEach = (notes: readonly GuideNote[]): GuideNote[] => [
  ...new Map(notes.map((note) => [`${note.path} ${note.message}`, note])).values(),
];

/** Where a schema keeps it. TypeBox copies it with the schema. */
export const WRITER = '~writer';
export const writerOf = (schema: object): Writer | undefined =>
  (Object.getOwnPropertyDescriptor(schema, WRITER) as { value: Writer } | undefined)?.value;

const holders = new WeakMap<object, boolean>();
/** Whether a schema, one of its fields or what its list holds is of a guide. */
export const holdsWriter = (schema: TSchema): boolean => {
  const known = holders.get(schema);
  if (known !== undefined) {
    return known;
  }
  // A schema that holds itself holds no other for it.
  holders.set(schema, false);
  const { properties = {}, items } = schema as SchemaKeywords;
  const answer =
    writerOf(schema) !== undefined ||
    [...Object.values(properties), ...[items ?? []].flat()].some((held) => holdsWriter(held));
  holders.set(schema, answer);
  return answer;
};

/** Whether a schema holds a guide where a value does not say which one it is: in a union, or in a map. */
export const hidesWriter = (schema: SchemaKeywords): boolean => {
  const { anyOf = [], oneOf = [], allOf = [], patternProperties = {}, additionalProperties } = schema;
  const others = typeof additionalProperties === 'object' ? [additionalProperties] : [];
  return [...anyOf, ...oneOf, ...allOf, ...Object.values(patternProperties), ...others].some((held) =>
    holdsWriter(held),
  );
};

/** A copy of a value with each part that is of a guide written, and the notes of all, each with its place. */
export const throughWriters = (schema: TSchema, held: unknown, at = ''): Written => {
  const writer = writerOf(schema);
  if (writer) {
    const { json, notes } = writer.write(held as never);
    return { json, notes: notes.map((note) => ({ ...note, path: `${at}${note.path}` })) };
  }
  if (!holdsWriter(schema) || typeof held !== 'object' || held === null) {
    return { json: held, notes: [] };
  }
  const { properties = {}, items } = schema as SchemaKeywords;
  const schemaAt = (name: string): TSchema | undefined =>
    Array.isArray(held) ? [items ?? []].flat()[0] : properties[name];
  const parts = Object.entries(held as Record<string, unknown>).map(([name, one]) => {
    const own = schemaAt(name);
    return [name, own ? throughWriters(own, one, `${at}/${name}`) : { json: one, notes: [] }] as const;
  });
  const fields = parts.map(([name, { json }]) => [name, json] as const);
  return {
    json: isRecord(held) ? Object.fromEntries(fields) : fields.map(([, one]) => one),
    notes: parts.flatMap(([, { notes }]) => notes),
  };
};
