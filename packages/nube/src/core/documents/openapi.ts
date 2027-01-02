/**
 * An application's OpenAPI 3.1 document. Everything has a name, so a generated client reads `createNote(body:
 * CreateNoteBody): Note`. `x-requires` and `x-access` carry what OpenAPI cannot say.
 */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';

import {
  BODY_CODES,
  isPublishedOperation,
  occasionalScopes,
  operationScopes,
  STANDARD_CODES,
} from '../application/manifest';
import type { AppManifest, OperationShape } from '../application/manifest';
import { operationId } from '../application/public-names';
import type { Naming } from '../application/public-names';
import {
  answeredData,
  correctsFields,
  INTEGRATION_ERRORS,
  isIntegrationError,
  MAX_FIELD_ISSUES,
} from '../errors/errors';
import type { ErrorCatalog, ErrorDefinition } from '../errors/errors';
import { STANDARD_ERRORS } from '../errors/standard';
import { TASK_GROUP, TASK_GROUP_DESCRIPTION } from '../execution/tasks';
import { routeGroup } from '../http/names';
import { operationPathParameters } from '../http/paths';
import { problemType } from '../http/problems';
import type { ProblemOwner } from '../http/problems';
import { queryKind, readsSingleFields } from '../http/query';
import { pathParameterSchemas } from '../http/routes';
import type { TokenPolicy } from '../identity/admission';
import { refuse } from '../internal/checks';
import { bundleSchemas, schemaIds } from '../schemas/bundle';
import { discriminated } from '../schemas/choices';
import { wireInput } from '../schemas/input';
import type { SchemaKeywords } from '../schemas/json-schema';
import { holdsWriter } from '../schemas/writer';
import { ComponentSchemas, EMPTY_OBJECT, generatedNames, pascalCase } from './openapi-components';
import type { SchemaReference } from './openapi-components';

/** The standard errors only routing answers, before a request reaches any operation's route. */
const ROUTING_CODES: ReadonlySet<string> = new Set(['NOT_FOUND', 'HTTP_METHOD_NOT_ALLOWED']);

/** The headers every answer, and a failure that asks for a wait, carry, as the document's components. */
const HEADERS = {
  RequestId: { description: 'Request correlation identifier.', schema: { type: 'string' } },
  RetryAfter: { description: 'Seconds before another attempt.', schema: { type: 'integer', minimum: 0 } },
};

/** A reference to one of `HEADERS`. */
const headerReference = (name: keyof typeof HEADERS): { $ref: string } => ({
  $ref: `#/components/headers/${name}`,
});

/** An operation's route, as its contract states it. */
type HttpBinding = NonNullable<OperationShape['http']>;

/** Whether an object schema holds no field at all, so that `{}` is its one value. */
const isEmptyObject = (schema: SchemaKeywords): boolean =>
  schema.type === 'object' &&
  Object.keys(schema.properties ?? {}).length === 0 &&
  schema.patternProperties === undefined &&
  schema.additionalProperties === false;

/** A request body without the fields its path carries, in each member of a union. */
const bodyWithoutPathParameters = (input: SchemaKeywords, names: ReadonlySet<string>): SchemaKeywords => {
  if (input.type !== 'object') {
    const { $id: _id, ...union } = input;
    const branches = (input.anyOf ?? []).map((schema) => bodyWithoutPathParameters(schema, names));
    return {
      ...union,
      anyOf: branches,
    };
  }
  const carried = Object.keys(input.properties ?? {}).filter((name) => names.has(name)).length;
  if (!carried) {
    return input;
  }
  const { $id: _id, minProperties, maxProperties, ...parameters } = input;
  const properties = Object.fromEntries(
    Object.entries(input.properties ?? {}).filter(([name]) => !names.has(name)),
  );
  const required = (input.required ?? []).filter((name) => !names.has(name));
  return {
    ...parameters,
    properties,
    required,
    ...(typeof minProperties === 'number' && minProperties > carried
      ? { minProperties: minProperties - carried }
      : {}),
    ...(typeof maxProperties === 'number' ? { maxProperties: maxProperties - carried } : {}),
  } as TSchema;
};

/**
 * The document at `/openapi.json`: every route that says `openapi: true`, one tag for each group. A schema
 * with an `$id` is a component of that name, and an `$id` the document needs for itself throws a TypeError.
 */
export const createOpenApi = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
): Record<string, unknown> =>
  // A JSON round trip, last: before the schemas are bundled it would write each named one in every place that uses it.
  // It leaves out each field that is undefined.
  // eslint-disable-next-line unicorn/prefer-structured-clone
  JSON.parse(JSON.stringify(bundledDocument(manifest))) as Record<string, unknown>;

/**
 * The document with its `$id`-named schemas bundled into components, every component in name order, after the
 * names it publishes are checked.
 */
const bundledDocument = <E, C, O extends Record<string, OperationShape>>(manifest: AppManifest<E, C, O>) => {
  const document = openApiDocument(manifest);
  const own = Object.entries(document.components.schemas);
  const sources = [document.paths, ...own.map(([, schema]) => schema)];
  checkComponentNames(
    own.map(([name]) => name),
    schemaIds(sources),
    Object.keys(manifest.operations),
  );
  const bundled = bundleSchemas(sources);
  const [paths, ...schemas] = bundled.values;
  const named = {
    ...Object.fromEntries(own.map(([name], index) => [name, schemas[index]])),
    ...bundled.components,
  };
  // In name order, so that the document's text changes only where its schemas do.
  const sortedSchemas = Object.fromEntries(
    Object.entries(named).toSorted(([a], [b]) => (a < b ? -1 : Number(a > b))),
  );
  return {
    ...document,
    paths: discriminated(paths, named),
    components: {
      ...document.components,
      schemas: discriminated(sortedSchemas, named),
    },
  };
};

/** Refuses the names a document cannot publish. */
const checkComponentNames = (
  own: readonly string[],
  ids: ReadonlySet<string>,
  operations: readonly string[],
) => {
  const taken = new Set(own);
  for (const id of ids) {
    refuse(
      taken.has(id),
      `The schema $id "${id}" is the name of a component the OpenAPI document writes for its bodies, answers or failures; rename the schema.`,
    );
  }
  const generated = new Map(
    operations.flatMap((operation) => generatedNames(operation).map((name) => [name, operation])),
  );
  for (const name of [...own, ...ids]) {
    const operation = generated.get(name);
    refuse(
      operation,
      `The OpenAPI component ${name} takes the name a generated client gives operation "${operation}"'s own types; rename the schema or the operation.`,
    );
  }
};

/** What the document says of one route: its text, who may call it, its input and what it answers. */
const operationObject = (
  { name, op, http }: { name: string; op: OperationShape; http: HttpBinding },
  parts: SharedParts,
) => ({
  operationId: operationId(parts.application, name, op),
  summary: op.title,
  // A route that says no more than its title documents none.
  description: op.description || undefined,
  security: operationSecurity(op, parts.application.tokens),
  // The features the organization must have enabled.
  'x-requires': op.requires?.length ? op.requires : undefined,
  // The access the caller must have to the resource one of the parameters or fields names.
  'x-access': op.access,
  ...requestContract(name, op, http, parts.components),
  responses: {
    [http.successStatus ?? 200]: successResponse(name, op, http, parts.components),
    ...failureResponses(op, parts),
  },
});

/** The document `createOpenApi` builds, before its `$id`-named schemas are bundled. */
const openApiDocument = <E, C, O extends Record<string, OperationShape>>(manifest: AppManifest<E, C, O>) => {
  // Each public operation that declares a route, at that route, in its group.
  const entries = Object.entries(manifest.operations).flatMap(([name, op]) => {
    if (!op.http || !isPublishedOperation(op)) {
      return [];
    }
    const group = op.group ?? routeGroup(op.http.path) ?? manifest.title;
    return [{ name, op, http: op.http, group }];
  });
  const scopes = Object.fromEntries(
    entries.flatMap(({ op }) =>
      [...operationScopes(op), ...occasionalScopes(op)].map((scope) => [scope, scopeDescription(scope)]),
    ),
  );
  const parts: SharedParts = { application: manifest, components: new ComponentSchemas(), responses: {} };
  const paths: Record<string, Record<string, unknown>> = {};
  for (const { group, ...entry } of entries) {
    (paths[entry.http.path] ??= {})[entry.http.method.toLowerCase()] = {
      ...operationObject(entry, parts),
      tags: [group],
    };
  }
  const groups = [...new Set(entries.map(({ group }) => group))];
  // Each group `groups` describes is a public route's.
  const undescribed = Object.keys(manifest.groups ?? {}).find((group) => !groups.includes(group));
  refuse(
    undescribed !== undefined,
    `groups describes "${undescribed}", which no public route has as its group; the groups are ${groups.join(', ') || 'none'}.`,
  );
  const mayAskToWait = Object.values(manifest.errors.definitions).some(
    ({ retryAfter, status }) => (retryAfter ?? 0) > 0 || status === 429,
  );
  return {
    openapi: '3.1.0',
    info: {
      title: manifest.title,
      version: manifest.version,
      description: manifest.description || undefined,
    },
    servers: [{ url: manifest.origin }],
    tags: groups.map((group) => {
      const description = manifest.groups?.[group] ?? (group === TASK_GROUP && TASK_GROUP_DESCRIPTION);
      return { name: group, description: description || undefined };
    }),
    paths,
    components: {
      responses: Object.keys(parts.responses).length > 0 ? parts.responses : undefined,
      schemas: parts.components.schemas,
      ...(entries.length > 0
        ? {
            headers: mayAskToWait ? HEADERS : { RequestId: HEADERS.RequestId },
            securitySchemes: securitySchemes(scopes, manifest.tokens),
          }
        : {}),
    },
  };
};

/** A scope as people read it: `notes:notes:read` reads notes, `notes:task-lists:write` writes task lists. */
const scopeDescription = (scope: string): string => {
  const [namespace, resource, action, ...deeper] = scope.split(':');
  if (namespace === undefined || resource === undefined || deeper.length > 0) {
    return scope;
  }
  const words = resource.replaceAll('-', ' ');
  if (action === 'read') {
    return `Read ${words}.`;
  }
  if (action === 'write') {
    return `Create, change and delete ${words}.`;
  }
  return scope;
};

/** A parameter, described on the parameter itself, where generators read it. */
const parameter = ({
  name,
  location,
  required,
  schema,
  style = {},
}: {
  name: string;
  location: 'path' | 'query' | 'header';
  required: boolean;
  schema: SchemaKeywords;
  /** How a value that is no scalar is written. */
  style?: object;
}): object => {
  const words = name
    .replaceAll(/([a-z0-9])([A-Z])/gv, '$1 $2')
    .replaceAll(/[_\-]+/gv, ' ')
    .toLowerCase();
  const description = typeof schema.description === 'string' ? schema.description : `The ${words}.`;
  return { name, in: location, required, description, ...style, schema };
};

/** A file's bytes, in the form OpenAPI 3.0 gave them, which every generator still reads. */
const BYTES = { schema: { type: 'string', format: 'binary' } };

/** The media types a field that reads `Content-Type` lists; nothing for one that takes a pattern or any text. */
const listedTypes = ({
  anyOf,
  enum: listed,
  const: only,
}: SchemaKeywords): readonly unknown[] | undefined => {
  if (anyOf) {
    const types = anyOf.map(listedTypes);
    return types.includes(undefined) ? undefined : types.flat();
  }
  return only === undefined ? listed : [only];
};

/**
 * An upload's body, of the media types its contract lists. The field that reads `Content-Type` stays a
 * parameter too, which OpenAPI has tools ignore: some generators do not, and their clients ask the caller for
 * the type.
 */
const byteBody = (contentType: SchemaKeywords | undefined): object => {
  const types = (contentType && listedTypes(contentType)) ?? ['application/octet-stream'];
  return { required: true, content: Object.fromEntries(types.map((type) => [String(type), BYTES])) };
};

/**
 * How a client writes a field in the query string: a list as one comma-separated value, `tags=a,b`, the form
 * that every generator has, and a range as a key for each bound, `createdAt[gte]=2026-01-01`.
 */
const queryStyle = (schema: unknown): object => {
  const kind = queryKind(schema);
  if (kind === 'bounds') {
    return { style: 'deepObject', explode: true };
  }
  return kind === 'list' ? { style: 'form', explode: false } : {};
};

/**
 * Where an operation's input travels: its path parameters, then a byte body's query and header metadata, a
 * GET's query, or a JSON body without the fields the path carries.
 */
const requestContract = (
  name: string,
  op: OperationShape,
  http: HttpBinding,
  components: ComponentSchemas,
): object => {
  // As callers send it: a field with a default is optional.
  const input: SchemaKeywords = wireInput(op.input);
  const pathNames = new Set(operationPathParameters(http.path));
  const pathParameters = [...pathNames].map((pathName) => {
    const schemas = pathParameterSchemas(name, input, pathName);
    const schema = schemas.length === 1 && schemas[0] ? schemas[0] : Type.Union(schemas);
    return parameter({ name: pathName, location: 'path', required: true, schema });
  });
  if (!readsSingleFields(http)) {
    const body = pathNames.size > 0 ? bodyWithoutPathParameters(input, pathNames) : input;
    return {
      parameters: pathNames.size > 0 ? pathParameters : undefined,
      requestBody: {
        required: true,
        content: { 'application/json': { schema: namedSchema(name, 'Body', body, components) } },
      },
    };
  }
  const { properties = {}, required = [] } = input;
  const { headers = {} } = http;
  const typeField = Object.keys(headers).find((field) => headers[field]?.toLowerCase() === 'content-type');
  const fields = Object.entries(properties).filter(([field]) => !pathNames.has(field));
  const fieldParameters = fields.map(([field, schema]) => {
    const header = Object.hasOwn(headers, field) ? headers[field] : undefined;
    return parameter({
      name: header ?? field,
      location: header ? 'header' : 'query',
      required: required.includes(field),
      schema,
      style: header ? {} : queryStyle(schema),
    });
  });
  return {
    parameters: [...pathParameters, ...fieldParameters],
    requestBody: http.body === 'bytes' ? byteBody(typeField ? properties[typeField] : undefined) : undefined,
  };
};

/**
 * A JSON body or result: `Empty` without fields (it still travels as `{}`), its own `$id`, else
 * `<Name><suffix>`.
 */
const namedSchema = (
  name: string,
  suffix: 'Body' | 'Result',
  schema: SchemaKeywords,
  components: ComponentSchemas,
): TSchema | SchemaReference => {
  if (isEmptyObject(schema)) {
    return components.add('Empty', EMPTY_OBJECT);
  }
  if (typeof schema.$id === 'string') {
    return schema;
  }
  return components.add(`${pascalCase(name)}${suffix}`, schema);
};

/** What an operation that sends events says of them. */
const EVENTS =
  "With `Accept: text/event-stream`, a call that sends events answers them as Server-Sent Events: each message's data is one event, and the last event, named `result` or `error`, carries the resource or problem.";

/**
 * What an operation that declares `task` says of it: words, for a second success would be every caller's to
 * read.
 */
const LONG_CALL =
  'With `Prefer: respond-async`, a call that outlasts a short wait answers `202` with its task, which `GET /v1/operation-tasks/{taskId}` reads at its `Location`.';

/** The success response: the resource or problem, or a validated attachment's bytes and headers. */
const successResponse = (
  name: string,
  op: OperationShape,
  http: HttpBinding,
  components: ComponentSchemas,
): object => {
  const headers = { 'X-Request-Id': headerReference('RequestId') };
  if (http.response !== 'attachment') {
    return {
      description: ['Successful operation.', op.events && EVENTS, op.task && LONG_CALL]
        .filter(Boolean)
        .join(' '),
      headers,
      content: {
        'application/json': { schema: namedSchema(name, 'Result', op.output, components) },
        'text/event-stream': op.events && {
          schema: components.add(`${pascalCase(name)}Event`, op.events),
        },
      },
    };
  }
  return {
    description: 'Successful operation.',
    // Of any media type: the file's own is in `Content-Type`.
    content: { '*/*': BYTES },
    headers: {
      ...headers,
      'Content-Type': { schema: { type: 'string' }, description: 'Validated attachment media type.' },
      'Content-Length': {
        schema: { type: 'integer', minimum: 0 },
        description: 'Exact attachment byte length.',
      },
      'Content-Disposition': {
        schema: { type: 'string' },
        description: 'Attachment filename in ASCII and RFC 5987 UTF-8 forms.',
      },
    },
  };
};

/** The response of one status that is a failure. */
type FailureResponse = {
  description: string;
  headers: Record<string, unknown>;
  content: Record<string, unknown>;
};
/** What every operation of a document writes to: its components and its failures' responses, by name. */
interface SharedParts {
  application: ProblemOwner &
    Naming & { tokens: DocumentedTokens; errors: Pick<ErrorCatalog, 'definitions'> };
  components: ComponentSchemas;
  responses: Record<string, FailureResponse>;
}
/**
 * The failures an operation documents, one response for each status: the standard ones its route can meet,
 * and the ones it declares, or all of them when it declares none.
 */
const failureResponses = (op: OperationShape, parts: SharedParts): Record<number, unknown> => {
  const documented = Object.values(parts.application.errors.definitions).filter((definition) =>
    documentsFailure(op, definition),
  );
  const byStatus = Map.groupBy(documented, ({ status }) => status);
  return Object.fromEntries(
    [...byStatus].map(([status, failures]) => [status, failureResponse(status, failures, parts)]),
  );
};

/** The shared errors an operation answers without listing them: what it writes by a guide may lack something. */
const impliedErrors = ({ output }: OperationShape): string[] =>
  holdsWriter(output) ? [INTEGRATION_ERRORS.RECORD_INCOMPLETE.code] : [];

/** Whether an operation's document lists a failure, as `failureResponses` describes. */
export const documentsFailure = (op: OperationShape, definition: ErrorDefinition): boolean => {
  const { code } = definition;
  if (ROUTING_CODES.has(code)) {
    return false;
  }
  // A `GET` never carries a body, nor a `DELETE`.
  if (BODY_CODES.has(code)) {
    return op.http !== undefined && (op.http.body === 'bytes' || !readsSingleFields(op.http));
  }
  // Only an operation that meters its calls answers that its organization has no usage left.
  if (code === STANDARD_ERRORS.usageLimitReached.code) {
    return op.meter !== undefined;
  }
  // Only an operation that requires features answers that its organization has not enabled one.
  if (code === STANDARD_ERRORS.featureNotEnabled.code) {
    return Boolean(op.requires?.length);
  }
  return (
    STANDARD_CODES.has(code) ||
    impliedErrors(op).includes(code) ||
    (op.errors?.includes(code) ?? !isIntegrationError(definition))
  );
};

/** The errors an application may answer: one that integrations share, only when an operation lists it. */
export const answeredErrors = (
  { definitions }: Pick<ErrorCatalog, 'definitions'>,
  operations: Readonly<Record<string, OperationShape>>,
): ErrorDefinition[] => {
  const listed = new Set(
    Object.values(operations).flatMap((op) => [...(op.errors ?? []), ...impliedErrors(op)]),
  );
  return Object.values(definitions).filter(
    (definition) => !isIntegrationError(definition) || listed.has(definition.code),
  );
};

/** What every problem has: the component each failure's own schema extends. */
const PROBLEM = {
  type: 'object',
  description:
    'RFC 9457 problem details. Branch on `code`, which says what happened: whoever shows it to people words it.',
  required: ['type', 'status', 'code', 'retryable', 'requestId'],
  properties: {
    type: {
      type: 'string',
      format: 'uri',
      description: 'Names the failure by its code.',
    },
    status: { type: 'integer', minimum: 400, maximum: 599 },
    code: { type: 'string', description: 'The failure code, stable across releases.' },
    retryable: { type: 'boolean', description: 'Whether repeating the same request may succeed.' },
    requestId: {
      type: 'string',
      format: 'uuid',
      description: 'The id `X-Request-Id` repeats, which the service logs carry.',
    },
  },
};

/** The `errors` of a failure that says which fields to correct. */
const CORRECTIONS = {
  type: 'array',
  maxItems: MAX_FIELD_ISSUES,
  items: {
    type: 'object',
    required: ['pointer', 'detail'],
    properties: {
      pointer: { type: 'string', maxLength: 256 },
      detail: { type: 'string', maxLength: 256 },
      code: { type: 'string' },
    },
  },
};

/** The `features` of `FEATURE_NOT_ENABLED`. */
const MISSING_FEATURES = {
  type: 'array',
  minItems: 1,
  items: { type: 'string', maxLength: 64 },
  description:
    'The required features the organization has not enabled. An administrator of the organization enables them.',
};

/** The component that describes one failure: a problem with its own `type`, `status`, `code` and data. */
const problemSchema = (failure: ErrorDefinition, { application, components }: SharedParts) => {
  const { code, status, retryable = false } = failure;
  const type = problemType(application, code);
  const corrects = correctsFields(failure);
  const lacksFeatures = code === STANDARD_ERRORS.featureNotEnabled.code;
  const answered = answeredData(failure);
  const own = {
    type: 'object',
    properties: {
      type: { const: type },
      status: { const: status },
      code: { const: code },
      errors: corrects ? CORRECTIONS : undefined,
      data: answered,
      features: lacksFeatures ? MISSING_FEATURES : undefined,
    },
    required: answered && ['data'],
  };
  const example = {
    type,
    status,
    code,
    retryable,
    requestId: '0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a',
    errors: corrects ? [{ pointer: '/name', detail: 'must be a string' }] : undefined,
    features: lacksFeatures ? ['calendar_sync'] : undefined,
  };
  return components.add(`${pascalCase(code)}Problem`, {
    allOf: [components.add('Problem', PROBLEM), own],
    // One that has data of its own gets no example, since only its service knows what it holds.
    examples: answered ? undefined : [example],
  });
};

/**
 * The response of one status. One failure is a component every operation that answers it shares; several are
 * one of them, in the operation itself.
 */
const failureResponse = (status: number, failures: ErrorDefinition[], parts: SharedParts) => {
  const headers: Record<string, unknown> = { 'X-Request-Id': headerReference('RequestId') };
  if (status === 429 || failures.some((failure) => failure.retryAfter)) {
    headers['Retry-After'] = headerReference('RetryAfter');
  }
  if (status === 401) {
    headers['WWW-Authenticate'] = {
      schema: { type: 'string' },
      description: 'Bearer challenge and resource metadata.',
    };
  }
  const schemas = failures.map((failure) => problemSchema(failure, parts));
  const [only, ...others] = failures;
  const mapping = Object.fromEntries(failures.map(({ code }, index) => [code, schemas[index]?.$ref]));
  const schema =
    others.length > 0 ? { oneOf: schemas, discriminator: { propertyName: 'code', mapping } } : schemas[0];
  const response: FailureResponse = {
    description: failures.map(({ code }) => code).join(', '),
    headers,
    content: { 'application/problem+json': { schema } },
  };
  if (!only || others.length > 0) {
    return response;
  }
  const name = pascalCase(only.code);
  parts.responses[name] = response;
  return { $ref: `#/components/responses/${name}` };
};

/** How a caller proves who they are, by the names gateways and generators read: each is an alternative. */
type SchemeName = 'oauth2' | 'apiKey' | 'bearer';

/** The credentials the application admits; `bearer` alone while it names no issuer and verifies no key. */
const schemeNames = ({ issuer, machine, apiKey }: DocumentedTokens): SchemeName[] => {
  const names: SchemeName[] = [
    ...(issuer || machine ? ['oauth2' as const] : []),
    ...(apiKey ? ['apiKey' as const] : []),
  ];
  return names.length > 0 ? names : ['bearer'];
};

/** What the document says of the token policy. */
type DocumentedTokens = Pick<
  TokenPolicy<never>,
  'issuer' | 'machine' | 'apiKey' | 'authorizationUrl' | 'tokenUrl'
>;

/**
 * Whether an operation admits a scheme of the document, by its `credentials`. One that states none admits
 * every scheme, and a key is of a service: one for people alone (`actorKinds: ['user']`) does not list it.
 */
const admitsScheme = ({ credentials, actorKinds }: OperationShape, name: SchemeName): boolean => {
  if (credentials) {
    return credentials.some((credential) => (credential === 'api_key') === (name === 'apiKey'));
  }
  return name !== 'apiKey' || !actorKinds || actorKinds.includes('service');
};

/** Each scope that is enough, or all of them together, under each credential the operation admits. */
const operationSecurity = (op: OperationShape, tokens: DocumentedTokens) => {
  const scopes = [...operationScopes(op)];
  const alternatives =
    op.scopeMatch === 'all' || scopes.length === 0 ? [scopes] : scopes.map((scope) => [scope]);
  const schemes = schemeNames(tokens);
  const names = schemes.length > 1 ? schemes.filter((name) => admitsScheme(op, name)) : schemes;
  return alternatives.flatMap((group) => names.map((name) => ({ [name]: group })));
};

/**
 * The credentials the document names. `oauth2` lists what each scope allows; the issuer's own metadata says
 * where its endpoints are.
 */
const securitySchemes = (scopes: Record<string, string>, tokens: DocumentedTokens) => {
  const issuer = (tokens.issuer ?? tokens.machine?.issuer ?? '').replace(/\/$/v, '');
  const schemes: Record<SchemeName, object> = {
    oauth2: {
      type: 'oauth2',
      description: `An access token issued by ${issuer} that grants the scopes the operation lists.`,
      flows: {
        authorizationCode: {
          authorizationUrl: tokens.authorizationUrl ?? `${issuer}/authorize`,
          tokenUrl: tokens.tokenUrl ?? `${issuer}/token`,
          scopes,
        },
      },
    },
    apiKey: {
      type: 'http',
      scheme: 'bearer',
      description: 'An API key that grants the scopes the operation lists.',
    },
    bearer: {
      type: 'http',
      scheme: 'bearer',
      description: 'An access token that grants the scopes the operation lists.',
    },
  };
  return Object.fromEntries(schemeNames(tokens).map((name) => [name, schemes[name]]));
};
