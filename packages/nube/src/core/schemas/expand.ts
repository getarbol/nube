/**
 * What a caller may ask an answer to bring with it: `expand[]=author` answers the author in place of its id,
 * and `expand[]=totalCount` a count that costs something to know. Execution refuses what the caller may not
 * read.
 */
import { Type } from 'typebox';
import type { TArray, TEnum, TSchema, TUnion } from 'typebox';

import type { ScopeName } from '../identity/auth';
import { isRecord, refuse } from '../internal/checks';
import type { IdKind } from './ids';
import { withDefault } from './input';
import type { SchemaKeywords } from './json-schema';

/** Each path with the scope it needs, or false: a note the schema carries, and OpenAPI publishes. */
const EXPAND = 'x-expand';
/** A field of an answer, from its root: `author`, or `data.author` for that of each item of a list. */
const EXPAND_PATH = /^[A-Za-z]\w*(?:\.[A-Za-z]\w*)*$/v;

/** The TypeBox type of `Expand`: a list of its paths, empty when the caller asks for none. */
export type TExpand<Path extends string> = TArray<TEnum<Path[]>> & {
  /** A caller that asks for nothing gets the answer as it is. */
  default: [];
};

/**
 * The `expand` of a route: each path it takes, with the scope a caller needs to read what it brings, or
 * `false` when the route's own permissions are enough. A path is a field of the output, and in a list or a
 * search it starts with `data.`. The handler reads `input.expand`, and a caller without the scope is refused
 * before it runs.
 *
 * @example
 *   const one = { noteId: NoteId.schema, expand: Expand({ author: Scope.USERS_READ, comments: false }) };
 *   const list = ListQuery(NoteId, { expand: Expand({ 'data.author': Scope.USERS_READ }) });
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#related-objects)
 */
export const Expand = <const Path extends string>(
  /** The scope each path needs, or `false` for none. */
  scopes: Readonly<Record<Path, ScopeName | false>>,
): TExpand<Path> => {
  const paths = Object.keys(scopes) as Path[];
  const wrong = paths.find((path) => !EXPAND_PATH.test(path));
  refuse(paths.length === 0, 'Expand: name at least one path, such as Expand({ author: Scope.USERS_READ }).');
  refuse(
    wrong !== undefined,
    `Expand: "${wrong}" is no path to a field of the output. Write its names with dots, such as data.author.`,
  );
  return withDefault(
    Type.Array(Type.Enum(paths), {
      uniqueItems: true,
      maxItems: paths.length,
      description: `What the answer brings besides: ${paths.join(', ')}.`,
      [EXPAND]: { ...scopes },
    }),
    [],
  ) as unknown as TExpand<Path>;
};

/** What a caller may expand, each path with the scope it needs. */
type ExpandScopes = Readonly<Record<string, string | false>>;

/** The paths of a schema that `Expand` made, or undefined for any other schema. */
export const expandScopes = (schema: unknown): ExpandScopes | undefined =>
  isRecord(schema) && isRecord(schema[EXPAND]) ? (schema[EXPAND] as ExpandScopes) : undefined;

/**
 * The fields of an input that `Expand` made, by name. Execution asks their scopes, and of no schema below
 * them.
 */
export const expandFields = (input: TSchema): [field: string, scopes: ExpandScopes][] =>
  Object.entries((input as SchemaKeywords).properties ?? {}).flatMap(([field, schema]) => {
    const scopes = expandScopes(schema);
    return scopes ? [[field, scopes] satisfies [string, ExpandScopes]] : [];
  });

/** The scopes that what a caller asked to expand needs, each once. */
export const askedScopes = (input: TSchema, admitted: unknown): string[] => {
  const asked = expandFields(input).flatMap(([field, scopes]) => {
    const paths = isRecord(admitted) && Array.isArray(admitted[field]) ? (admitted[field] as string[]) : [];
    return paths.map((path) => scopes[path]);
  });
  return [...new Set(asked.filter((scope) => typeof scope === 'string'))];
};

/** The TypeBox type of `Expandable`: the id, or the resource. */
export type TExpandable<Id extends TSchema, Resource extends TSchema> = TUnion<[Id, Resource]>;

/**
 * A field that holds another resource: its id, or the whole of it when the caller expands it. The field keeps
 * its name: `author: 'user_…'`, or `author: { id: 'user_…', object: 'user', … }`.
 *
 * @example
 *   const Note = t.Object({ id: NoteId.schema, object: NoteId.object, author: Expandable(UserId, User) }, { $id: 'Note' });
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#related-objects)
 */
export const Expandable = <Text extends string, Resource extends TSchema>(
  /** What `defineId` made for the resource. */
  id: IdKind<string, Text>,
  /** The resource, a schema with a name of its own. */
  resource: Resource,
): TExpandable<IdKind<string, Text>['schema'], Resource> =>
  Type.Union([id.schema, resource], {
    description: `The id of the ${id.prefix.replaceAll(/[_\-]/gv, ' ')}, or the whole of it when \`expand\` names this field.`,
  });
