/**
 * An operation's input from its HTTP request. Each field comes from one place: the path, the query, the
 * headers of a byte body or a JSON body.
 */
import type { OperationShape } from '../application/manifest';
import { standardErrors } from '../errors/errors';
import type { Failure } from '../errors/errors';
import { err, ok } from '../errors/result';
import type { Result } from '../errors/result';
import { isRecord } from '../internal/checks';
import { jsonPointer } from '../schemas/issues';
import type { SchemaKeywords } from '../schemas/json-schema';
import { mediaType } from './json';
import type { HttpRouteMatch } from './paths';
import { fieldOfKey, queryInput, readsSingleFields } from './query';
import type { QueryKey, RefusedField } from './query';

/**
 * An operation the origin serves over REST: its name, declaration, exposure and how each key of its query is
 * read.
 */
export interface ServedRoute {
  name: string;
  op: OperationShape;
  http: OperationShape['http'];
  query: ReadonlyMap<string, QueryKey>;
}

/** The `INVALID_INPUT` of a request whose body, as a whole, is not what the operation reads. */
export const refusedBody = (message: string): Failure =>
  standardErrors.invalidInput.create({ issues: [{ path: '', message }] });

/** The `INVALID_INPUT` of one field, unless its name is too long to repeat. */
const refusedField = ({ path: segments, message }: RefusedField): Failure => {
  const path = jsonPointer(segments);
  return standardErrors.invalidInput.create(path.length > 256 ? {} : { issues: [{ path, message }] });
};

/** Whether an input, or a member of its union, declares a field. */
const declaresField = ({ properties = {}, anyOf = [] }: SchemaKeywords, field: string): boolean =>
  Object.hasOwn(properties, field) || anyOf.some((member) => declaresField(member, field));

/** Where a field sent in the query string goes instead, or undefined when the query is its place or nobody's. */
const properPlace = (
  { definition: { op }, parameters }: HttpRouteMatch<ServedRoute>,
  field: string,
): string | undefined => {
  if (Object.hasOwn(parameters, field)) {
    return 'the path';
  }
  const headers = op.http?.headers ?? {};
  if (Object.hasOwn(headers, field)) {
    return `the ${headers[field]} header`;
  }
  return !readsSingleFields(op.http) && declaresField(op.input, field) ? 'the body' : undefined;
};

/** The input a JSON body states. */
const jsonBodyInput = (request: Request, bodyText: string): Result<unknown, Failure> => {
  // An absent body is the empty input: `fetch(url, { method: 'POST' })` reaches the input schema.
  if (bodyText === '' && !request.headers.has('content-type')) {
    return ok({});
  }
  if (mediaType(request.headers.get('content-type')) !== 'application/json') {
    return err(standardErrors.unsupportedMedia.create());
  }
  try {
    const parsed: unknown = JSON.parse(bodyText);
    return ok(parsed);
  } catch {
    return err(refusedBody('must be valid JSON'));
  }
};

/** The fields a byte body's headers carry, as a query string would: a header's list may space its commas. */
const headerFields = ({ op, query }: ServedRoute, request: Request): [string, string][] =>
  Object.entries(op.http?.headers ?? {}).flatMap(([field, header]) => {
    const text = request.headers.get(header);
    if (text === null) {
      return [];
    }
    const isList = query.get(field)?.list;
    // Trimmed part by part: one expression for the spaces around a comma takes time by the square of a long run of them.
    const sent = isList
      ? text
          .split(',')
          .map((part) => part.trim())
          .join(',')
      : text;
    return [[field, sent]];
  });

/** An operation's input from its request before the path parameters. */
const requestInput = (
  route: ServedRoute,
  request: Request,
  params: URLSearchParams,
  bodyText: string,
): Result<unknown, Failure> => {
  if (!readsSingleFields(route.http)) {
    return jsonBodyInput(request, bodyText);
  }
  // What it says would be lost, such as the version a deletion expects. The web client of an earlier release sends `{}`.
  if (route.http?.method === 'DELETE' && !['', '{}'].includes(bodyText)) {
    return err(refusedBody('must be empty: a DELETE reads its fields from its path and its query string'));
  }
  const sent = new URLSearchParams([...params, ...headerFields(route, request)]);
  const fields = queryInput(route.query, sent);
  return fields.ok ? fields : err(refusedField(fields.error));
};

/**
 * An operation's input, with the path parameters. A field in the wrong place is refused, never ignored; a
 * query key that is no field, such as `utm_source`, passes.
 */
export const operationInput = (
  route: HttpRouteMatch<ServedRoute>,
  request: Request,
  params: URLSearchParams,
  bodyText: string,
): Result<unknown, Failure> => {
  for (const key of params.keys()) {
    const field = fieldOfKey(key);
    const place = properPlace(route, field);
    if (place) {
      return err(refusedField({ path: [field], message: `must be sent in ${place}` }));
    }
  }
  const input = requestInput(route.definition, request, params, bodyText);
  const names = Object.keys(route.parameters);
  if (!input.ok || names.length === 0) {
    return input;
  }
  if (!isRecord(input.value)) {
    return err(refusedBody('must be object'));
  }
  const fields = input.value;
  const repeated = names.find((name) => Object.hasOwn(fields, name));
  if (repeated !== undefined) {
    return err(refusedField({ path: [repeated], message: 'must be sent in the path' }));
  }
  return ok({ ...fields, ...route.parameters });
};
