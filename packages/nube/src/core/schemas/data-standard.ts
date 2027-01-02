/**
 * What every service says alike has one name and one shape: the schemas that Nube exports with a name, and
 * what the build refuses of a project that writes one of them again. The names of FHIR are not among them, so
 * an `Appointment` of the project is its own.
 */
import { Failure, FieldIssues } from '../errors/errors';
import { isRecord, readList } from '../internal/checks';
import { NAMED_FROM, readShape, schemaPlaces } from './bundle';
import type { SchemaAt, SchemaPlace } from './bundle';
import { onlyText } from './choices';
import { toContractSchema } from './contract';
import type { TypeBoxType } from './contract';
import * as dates from './dates';
import * as documents from './documents';
import * as fields from './fields';
import * as messages from './messages';
import { isDerived } from './named';
import * as payerCodes from './payer-codes';
import * as payers from './payers';
import { SearchText } from './search-query';

/** A schema that every service shares: its name, the names of its fields and what it admits, as text. */
interface SharedSchema {
  readonly name: string;
  readonly fields: readonly string[];
  readonly shape: string;
}

/**
 * What a schema admits once a contract states it, which closes each object that does not say whether it is
 * open.
 */
const readStated = (schema: unknown): string => readShape(toContractSchema(schema as TypeBoxType));

/** The names of the fields of an object, in order; none for anything else. */
const fieldNames = (schema: unknown): string[] =>
  isRecord(schema) && isRecord(schema.properties) ? Object.keys(schema.properties).toSorted() : [];

const isNamed = (exported: unknown): exported is TypeBoxType & { readonly $id: string } =>
  isRecord(exported) && typeof exported.$id === 'string';
/** The schemas that Nube exports with a name, read from the modules that make them: a new one is in the list. */
export const sharedSchemas = (): SharedSchema[] =>
  [dates, documents, fields, messages, payerCodes, payers, { Failure, FieldIssues, SearchText }]
    .flatMap((exported) => Object.values(exported) as unknown[])
    .filter(isNamed)
    .map((schema) => ({ name: schema.$id, fields: fieldNames(schema), shape: readStated(schema) }));

/** What a rule says to write in a place, when what is there is another version of Nube's. */
type Rule = (place: SchemaPlace) => string | undefined;

/** Where a project says what only it has, for a schema with `details`. */
const sayOwn = ({ name, fields: names }: SharedSchema): string =>
  names.includes('details')
    ? `, and what only this service says in its details: payerMapping(${name}, { details: { … } })`
    : '';

/** A shared name has one shape. */
const nameRule = (known: readonly SharedSchema[]): Rule => {
  const byName = new Map(known.map((schema) => [schema.name, schema]));
  return ({ node }) => {
    const nubes = byName.get(isRecord(node) ? String(node.$id) : '');
    return nubes && nubes.shape !== readStated(node)
      ? `"${nubes.name}" is a schema of Nube, the same in every service, and this is another. Write ${nubes.name}, of @arbol-ai/nube${sayOwn(nubes)}. What is not one takes a name of its own, such as { $id: 'Clinic${nubes.name}' }.`
      : undefined;
  };
};

/** An object with the shape of a shared one is that one, whatever its name. */
const copyRule = (known: readonly SharedSchema[]): Rule => {
  const byFields = new Map(
    known
      .filter(({ fields: names }) => names.length >= NAMED_FROM)
      .map((schema) => [schema.fields.join(','), schema]),
  );
  return ({ node }) => {
    const nubes = byFields.get(fieldNames(node).join(','));
    if (!nubes || !isRecord(node) || node.$id === nubes.name || nubes.shape !== readStated(node)) {
      return undefined;
    }
    // What `payerMapping` gives a payer that only describes the fields has the shape of Nube's, and no name.
    if (node.$id === undefined && isDerived(node)) {
      return undefined;
    }
    const written = node.$id === undefined ? 'with no name' : `under the name ${JSON.stringify(node.$id)}`;
    return `This is ${nubes.name}, a schema of Nube, written again ${written}. Write ${nubes.name}, of @arbol-ai/nube.`;
  };
};

/** The answers that say what they are in `object`, so that whoever reads one knows its fields. */
const ANSWERS = [payers.Affiliation, payers.Authorization];
/**
 * The fields in which an object is not Nube's: one that only it has, one that Nube's always has and it may
 * lack, and one that admits something else. What is in `details` is the service's own.
 */
const otherFields = (schema: unknown, nubes: unknown, path = ''): string[] => {
  if (readShape(schema) === readShape(nubes)) {
    return [];
  }
  if (!isRecord(schema) || !isRecord(nubes)) {
    return [path];
  }
  if (isRecord(nubes.items)) {
    return otherFields(schema.items, nubes.items, `${path}[]`);
  }
  const { properties: stated } = schema;
  const { properties: known } = nubes;
  if (!isRecord(stated) || !isRecord(known)) {
    return [path];
  }
  const within = (name: string) => (path ? `${path}.${name}` : name);
  const always = new Set(readList(schema.required));
  const lacks = readList(nubes.required).filter((name) => !always.has(name));
  const differs = Object.entries(stated).flatMap(([name, held]) =>
    name === 'details' ? [] : otherFields(held, known[name], within(name)),
  );
  return [...new Set([...lacks.map((name) => within(String(name))), ...differs])];
};
/** An answer that says it is an affiliation or an authorization is made from Nube's. */
const answerRule: Rule = ({ node }) => {
  const { object: kind } = isRecord(node) && isRecord(node.properties) ? node.properties : {};
  const answer = ANSWERS.find(({ properties }) => properties.object.const === onlyText(kind));
  const { $id: name } = { ...answer } as { $id?: string };
  // One of its name has its shape, by `nameRule`, and what `payerMapping` makes is made from it.
  if (!answer || !isRecord(node) || node.$id === name || isDerived(node)) {
    return undefined;
  }
  const others = otherFields(node, toContractSchema(answer));
  return others.length > 0
    ? `An object that says object: '${answer.properties.object.const}' is ${name}, a schema of Nube. This one differs in ${others.join(', ')}. Write payerMapping(${name}, { … }).schema, of @arbol-ai/nube, with what only this service says in its details.`
    : undefined;
};

/** What a project writes again of what every service shares: each place, by what to write there. */
export const ownVersions = (schemas: readonly SchemaAt[]): Map<string, { readonly path: string }[]> => {
  const known = sharedSchemas();
  const rules = [nameRule(known), copyRule(known), answerRule];
  const places = schemas.flatMap(([schema, path]) => schemaPlaces(schema, path));
  const written = places.flatMap((place) => {
    const instead = rules.map((rule) => rule(place)).find((sentence) => sentence !== undefined);
    return instead === undefined ? [] : [{ path: place.path, instead }];
  });
  return Map.groupBy(written, ({ instead }) => instead);
};
