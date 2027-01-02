/**
 * What every service says alike has one name and one shape: the schemas that Nube exports with a name, and
 * what the build refuses of a project that writes one of them again. The names of FHIR are not among them, so
 * an `Appointment` of the project is its own.
 */
import { Failure, FieldIssues } from '../errors/errors';
import { isRecord } from '../internal/checks';
import { readShape, schemaPlaces } from './bundle';
import type { SchemaAt, SchemaPlace } from './bundle';
import { toContractSchema } from './contract';
import type { TypeBoxType } from './contract';
import * as dates from './dates';
import * as documents from './documents';
import * as fields from './fields';
import * as messages from './messages';
import * as payerCodes from './payer-codes';
import * as payers from './payers';
import { SearchText } from './search-query';

/** A schema that every service shares: whether it has `details`, and what it admits, as text. */
interface SharedSchema {
  readonly hasDetails: boolean;
  readonly shape: string;
}
type SharedSchemas = ReadonlyMap<string, SharedSchema>;

/**
 * What a schema admits once a contract states it, which closes each object that does not say whether it is
 * open.
 */
const readStated = (schema: unknown): string => readShape(toContractSchema(schema as TypeBoxType));

const isNamed = (exported: unknown): exported is TypeBoxType & { readonly $id: string } =>
  isRecord(exported) && typeof exported.$id === 'string';
/** The schemas that Nube exports with a name, read from the modules that make them: a new one is in the list. */
export const sharedSchemas = (): SharedSchemas =>
  new Map(
    [dates, documents, fields, messages, payerCodes, payers, { Failure, FieldIssues, SearchText }]
      .flatMap((exported) => Object.values(exported) as unknown[])
      .filter(isNamed)
      .map((schema) => {
        const { properties = {} } = schema as { properties?: object };
        return [schema.$id, { hasDetails: 'details' in properties, shape: readStated(schema) }];
      }),
  );

/** What a rule says to write in a place, when what is there is another version of Nube's. */
type Rule = (place: SchemaPlace) => string | undefined;

/** A shared name has one shape. */
const nameRule =
  (sharedByName: SharedSchemas): Rule =>
  ({ node }) => {
    const name = isRecord(node) ? String(node.$id) : '';
    const nubes = sharedByName.get(name);
    if (!nubes || nubes.shape === readStated(node)) {
      return undefined;
    }
    const own = nubes.hasDetails
      ? `, and what only this service says in its details: payerMapping(${name}, { details: { … } })`
      : '';
    return `"${name}" is a schema of Nube, the same in every service, and this is another. Write ${name}, of @arbol-ai/nube${own}. What is not one takes a name of its own, such as { $id: 'Clinic${name}' }.`;
  };

/** What a project writes again of what every service shares: what to write there, and each place. */
export const ownVersions = (schemas: readonly SchemaAt[]): Map<string, string[]> => {
  const rules = [nameRule(sharedSchemas())];
  const places = schemas.flatMap(([schema, path]) => schemaPlaces(schema, path));
  const written = new Map<string, string[]>();
  for (const place of places) {
    const instead = rules.map((rule) => rule(place)).find((sentence) => sentence !== undefined);
    if (instead !== undefined) {
      written.getOrInsert(instead, []).push(place.path);
    }
  }
  return written;
};
