/**
 * The names an application gives its routes outside the code: their `operationId` in OpenAPI and their method
 * in the web client. Both are one path, so a client generated from the document and the web client read the
 * same.
 */
import { clientMethod, resourceMethod } from '../http/names';
import { refuse } from '../internal/checks';
import { isPageKind } from '../schemas/pagination';
import type { AppManifest, OperationShape } from './manifest';

/** What says how an application names its routes. */
export type Naming = Pick<AppManifest<never, never, Record<string, OperationShape>>, 'resourceNames'>;

/**
 * Where the web client keeps a route: `['notes', 'list']`, and with `resourceNames` below each resource of
 * its path, `['notes', 'versions', 'get']`. Undefined for an operation without a route.
 */
export const clientPath = (
  { resourceNames }: Naming,
  name: string,
  { http, output }: Pick<OperationShape, 'http' | 'output'>,
): readonly string[] | undefined => {
  if (!http) {
    return undefined;
  }
  if (resourceNames) {
    return resourceMethod(name, http, isPageKind('list', output));
  }
  const { group, method } = clientMethod(name, http.path);
  return [group, method];
};

/**
 * The `operationId` of an operation: its name, or with `resourceNames` its path in the web client,
 * `notes.versions.get`.
 */
export const operationId = (
  application: Naming,
  name: string,
  operation: Pick<OperationShape, 'http' | 'output'>,
): string =>
  (application.resourceNames ? clientPath(application, name, operation)?.join('.') : undefined) ?? name;

/** Refuses two routes with one name by resource, and a method with the name of a resource beside it. */
export const checkResourceNames = (
  application: Naming & { operations: Readonly<Record<string, OperationShape>> },
): void => {
  if (!application.resourceNames) {
    return;
  }
  const named = Object.entries(application.operations).flatMap(([name, op]) =>
    op.http ? [[operationId(application, name, op), name] as const] : [],
  );
  const owners = new Map(named);
  const twice = named.find(([id, name]) => owners.get(id) !== name);
  refuse(
    twice,
    `Operations "${twice?.[1]}" and "${owners.get(twice?.[0] ?? '')}" are both ${twice?.[0]} by resource. Give one of them an operationId of its own.`,
  );
  const resource = named.find(([id]) => named.some(([other]) => other.startsWith(`${id}.`)));
  refuse(
    resource,
    `Operation "${resource?.[1]}": ${resource?.[0]} is also a resource with operations of its own. Give the operation an operationId of its own.`,
  );
};
