/**
 * What `.build()` refuses. Every rule an application must keep is checked once, at construction, so a
 * service that breaks one never starts: each refusal is a TypeError whose message names the rule, and most
 * of the rules about one operation also name that operation.
 */
import { Type as t } from 'typebox';
import type { TSchema } from 'typebox';

import type { ErrorCatalog } from '../errors/errors';
import { defineAccess } from '../execution/access';
import type { AccessConfig } from '../execution/access';
import { featureDefinition } from '../execution/features';
import { MAX_TASK_TTL_MS } from '../execution/tasks';
import { isAttachmentSchema } from '../http/binary';
import { createHttpRouteResolver, isInputHeaderName, operationPathParameters } from '../http/paths';
import { checkQueryFields, readsSingleFields } from '../http/query';
import { pathParameterSchemas } from '../http/routes';
import { checkTokenPolicy } from '../identity/admission';
import { isNamespacedScope, isScopeName } from '../identity/scopes';
import { isRecord, isToolName, refuse } from '../internal/checks';
import { bundleSchemas, schemaIds } from '../schemas/bundle';
import type { SchemaKeywords } from '../schemas/json-schema';
import { holdsSecrets } from '../schemas/secrets';
import { HasCodec, Value } from '../schemas/typebox';
import { checkToolInput } from '../tools/input';
import { checkToolOutput } from '../tools/output';
import { MAX_BODY_BYTES_CEILING, STANDARD_CODES, operationScopes } from './manifest';
import type { AppManifest, McpConfiguration, OperationShape } from './manifest';

/** Names a Worker entrypoint already uses, or that would break a class or a promise. */
const RESERVED_NAMES = new Set([
  'fetch',
  'connect',
  'constructor',
  'then',
  'scheduled',
  'queue',
  'alarm',
  '__proto__',
  'prototype',
]);
/** Every field an operation has: any other, such as a misspelled one, would do nothing. */
const OPERATION_FIELDS: ReadonlySet<string> = new Set(
  Object.keys({
    actorKinds: true,
    http: true,
    openapi: true,
    mcp: true,
    task: true,
    scope: true,
    scopeMatch: true,
    events: true,
    conditionalScopes: true,
    requires: true,
    access: true,
    errors: true,
    invalidates: true,
    title: true,
    description: true,
    group: true,
    effect: true,
    input: true,
    output: true,
    maxBodyBytes: true,
    maxOutputBytes: true,
    undescribedFields: true,
    meter: true,
    execute: true,
    pipeline: true,
  } satisfies Record<keyof OperationShape, true>)
);

/** The shapes of the options code untyped by TypeScript may give, each checked by one schema. */
const Callable = t.Function([], t.Unknown());
const Switch = t.Optional(t.Union([t.Boolean(), Callable]));
const FeatureName = t.String({ pattern: '^[A-Za-z][\\w.:-]{0,63}$' });
const Filled = t.String({ minLength: 1 });
const BodyLimit = t.Integer({ minimum: 1, maximum: MAX_BODY_BYTES_CEILING });
const Telemetry = t.Object({ traceId: t.Optional(Callable) }, { additionalProperties: false });
const Capture = t.Object({
  enabled: Switch,
  send: Callable,
  payloads: t.Optional(t.Union([t.Literal('all'), t.Literal('none')])),
  dimensions: t.Optional(Callable),
});
const ApplicationMeter = t.Object(
  {
    send: Callable,
    features: t.Optional(t.Array(FeatureName)),
    enabled: Switch,
    onEvent: t.Optional(Callable),
    check: t.Optional(Callable),
    onCheckError: t.Optional(t.Union([t.Literal('allow'), t.Literal('deny')])),
    queue: t.Optional(t.Object({ binding: Filled, name: Filled })),
  },
  { additionalProperties: false }
);
const OperationMeter = t.Object(
  {
    feature: FeatureName,
    when: t.Optional(Callable),
    value: t.Optional(Callable),
    properties: t.Optional(Callable),
    check: t.Optional(t.Union([t.Literal(true), Callable])),
  },
  { additionalProperties: false }
);
const Task = t.Union([
  t.Literal(true),
  t.Object({ ttlMs: t.Integer({ minimum: 1, maximum: MAX_TASK_TTL_MS }) }, { additionalProperties: false }),
]);
const Guide = t.Object({ name: t.String({ pattern: '^[a-z][a-z0-9-]{0,63}$' }) });
const Skill = t.Object({
  name: t.String({ maxLength: 64, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' }),
  description: t.String({ maxLength: 1024, pattern: '^[^\\r\\n]*\\S[^\\r\\n]*$' }),
  text: t.String({ pattern: '\\S' }),
});

/** Whether an optional value is absent or matches its schema. */
const admits = (schema: TSchema, value: unknown) => value === undefined || Value.Check(schema, value);
/** Whether a list names each item once. */
const distinct = (list: readonly unknown[]) => new Set(list).size === list.length;

/** What Nube's plugin writes into the bundle `vp build` makes of a project's Worker, and nothing else sets. */
type BuiltWorker = { NUBE_APPLICATION_CHECKED?: boolean };

/**
 * Checks an application against every rule `.build()` enforces, then hands it back unchanged. A built Worker carries
 * no checks: its build made them on this very application, and Cloudflare gives it one second of CPU to start.
 */
export const defineApp =
  <Env, C>() =>
  <const Ops extends Record<string, OperationShape>>(manifest: AppManifest<Env, C, Ops>) => {
    if ((globalThis as BuiltWorker).NUBE_APPLICATION_CHECKED !== true) {
      checkApplication(manifest);
    }
    return manifest;
  };

/** Every rule, in a fixed order, so an application that breaks several always meets the same refusal first. */
const checkApplication = <Env, C, Ops extends Record<string, OperationShape>>(
  manifest: AppManifest<Env, C, Ops>
): void => {
  const { mcp, operations } = manifest;
  refuse(!/^[a-z][a-z0-9-]{1,63}$/.test(manifest.namespace), 'A scope namespace is required.');
  // The name identifies the service in every observation, analytics event and MCP server listing.
  refuse(
    !/^[a-z][a-z0-9-]{1,63}$/.test(manifest.name),
    'An application name is a lowercase kebab-case word of 2 to 64 characters.'
  );
  refuse(
    manifest.icon !== undefined && !validIcon(manifest.icon, manifest.origin),
    'An application icon is a path on its origin, such as /favicon.svg, or an HTTPS URL.'
  );
  const declaredScopes = manifest.externalScopes ?? [];
  refuse(
    !Array.isArray(declaredScopes) || !declaredScopes.every(isScopeName) || !distinct(declaredScopes),
    'externalScopes lists each well-formed scope once.'
  );
  const externalScopes = new Set(declaredScopes);
  const allowsScope = (scope: string) =>
    externalScopes.has(scope) || isNamespacedScope(scope, manifest.namespace);
  checkDeclaredFailures(operations, manifest.errors);
  const declaredFeatures = checkFeatures(manifest.features);
  if (manifest.access) {
    defineAccess(manifest.access);
  }
  for (const [name, op] of Object.entries(operations)) {
    checkRequiredFeatures(name, op.requires, declaredFeatures);
    checkToolFeature(name, op, declaredFeatures);
    checkAccessRule(name, op, manifest.access);
  }
  const claimed = { routes: new Set<string>(), tools: new Map<string, OperationShape[]>() };
  for (const [name, op] of Object.entries(operations)) {
    checkOperation(name, op, { ...manifest, claimed, allowsScope });
  }
  // Compiling the router refuses ambiguous or overlapping path templates.
  createHttpRouteResolver(Object.values(operations));
  // A schema reference (TypeBox `Ref` or `Cyclic`) resolves, when the document bundles them, to one definition.
  bundleSchemas([
    ...Object.values(operations).flatMap((op) => [op.input, op.output]),
    ...Object.values(manifest.errors.definitions).map((definition) => definition.dataSchema),
  ]);
  const leaking = Object.values(manifest.errors.definitions).find(
    ({ dataSchema, publicData }) => publicData && dataSchema && holdsSecrets(dataSchema)
  );
  refuse(leaking, `${leaking?.code}: the caller receives its data, so it marks nothing secret: true.`);
  const guides = mcp?.guides ?? [];
  const skills = mcp?.skills ?? [];
  refuse(
    !distinct(guides.map((guide) => guide.name)) || !guides.every((guide) => Value.Check(Guide, guide)),
    'Guides require unique safe names.'
  );
  refuse(
    !distinct(skills.map((skill) => skill.name)) || !skills.every((skill) => Value.Check(Skill, skill)),
    'Skills require unique Agent Skills names, a one-line description and instructions.'
  );
  checkMcpResourceNames(mcp);
  const skillTool = mcp?.skillTool;
  refuse(
    skillTool !== undefined && (!skills.length || !isToolName(skillTool) || claimed.tools.has(skillTool)),
    'A skill tool requires skills and a safe name no operation uses.'
  );
  refuse(
    !admits(BodyLimit, manifest.maxBodyBytes),
    'The application body limit is a positive integer up to 16 MiB.'
  );
  refuse(
    !admits(BodyLimit, manifest.maxOutputBytes),
    'The application output limit is a positive integer up to 16 MiB.'
  );
  const origin = new URL(manifest.origin);
  refuse(origin.protocol !== 'https:', 'Application origin must use HTTPS.');
  refuse(
    origin.origin !== manifest.origin,
    `Application origin is a bare origin, such as ${origin.origin}: no path, query or trailing slash.`
  );
  checkTokenPolicy(manifest.tokens);
  refuse(
    !admits(Telemetry, manifest.telemetry),
    'Telemetry takes traceId as a function. To keep or drop log lines and traces, set observability in nube.config.ts: Workers Logs and traces observe every call.'
  );
  refuse(
    !admits(Capture, manifest.capture),
    'Capture takes enabled as true, false or a function of env, send as a function of the records and env, payloads as all or none, and dimensions as a function.'
  );
  refuse(
    !admits(ApplicationMeter, manifest.meter),
    'Meter takes send as a function, features as names, enabled as a boolean or a function, onEvent and check as functions, onCheckError as allow or deny, and queue as { binding, name }.'
  );
  // The default discovery document is not served once distinct resources are configured, so a 401
  // challenge would otherwise point clients at a 404.
  refuse(
    Object.keys(manifest.tokens.resources ?? {}).length > 0 &&
      manifest.tokens.resourceMetadataUrl === undefined,
    'tokens.resources requires tokens.resourceMetadataUrl: name the metadata a 401 challenge points at.'
  );
};

/**
 * An operation's `meter`: a feature the application lists, alone or with functions of its output and input and
 * a `check`; and the application's meter, with a `check` when the operation asks one.
 */
const checkOperationMeter = (
  name: string,
  declared: unknown,
  application: { meter?: { features?: readonly string[]; check?: unknown } }
): void => {
  if (declared === undefined) {
    return;
  }
  // The feature's name alone is one unit per successful call.
  const meter = typeof declared === 'string' ? { feature: declared } : declared;
  refuse(
    !Value.Check(OperationMeter, meter),
    `Operation "${name}": meter is a feature's name, or { feature, when?, value?, properties?, check? }: the feature a billable call uses, functions of its output and input, and check as true or a function of its input.`
  );
  const { feature, check } = meter as { feature: string; check?: unknown };
  refuse(
    application.meter === undefined,
    `Operation "${name}": meter sends usage to the application's meter; declare it in meter.ts with defineMeter.`
  );
  refuse(
    application.meter?.features && !application.meter.features.includes(feature),
    `Operation "${name}": meter feature ${feature} is not one meter.ts lists in features.`
  );
  refuse(
    check !== undefined && typeof application.meter?.check !== 'function',
    `Operation "${name}": meter.check asks the meter's check before the call runs; state check in meter.ts.`
  );
};

/** The application's `features`: absent, or what `defineFeatures` returns. Answers the declared slugs. */
const checkFeatures = (features: unknown): readonly string[] | undefined => {
  if (features === undefined) {
    return undefined;
  }
  const definition = featureDefinition(features);
  refuse(
    !definition,
    'features takes the object defineFeatures returns: export const Feature = defineFeatures({ features, resolve }) in features.ts.'
  );
  return definition?.features;
};

/** An operation's `requires`: a nonempty list of distinct slugs, each one the application's features declare. */
const checkRequiredFeatures = (
  name: string,
  requires: unknown,
  declared: readonly string[] | undefined
): void => {
  if (requires === undefined) {
    return;
  }
  refuse(
    !Array.isArray(requires) ||
      !requires.length ||
      !requires.every((slug) => typeof slug === 'string') ||
      !distinct(requires),
    `Operation "${name}": requires names a feature, such as requires: Feature.CALENDAR_SYNC, or a list of distinct features, each of which must be enabled.`
  );
  const slugs = requires as string[];
  refuse(
    !declared,
    `Operation "${name}" requires "${slugs[0]}", but the application declares no features: add features.ts with \`export const Feature = defineFeatures({ features, resolve })\`.`
  );
  const unknown = slugs.find((slug) => !declared?.includes(slug));
  refuse(
    unknown !== undefined,
    `Operation "${name}" requires "${unknown}", which features.ts does not declare; the declared features are ${declared?.join(', ')}.`
  );
};

/** A tool's `unless`: one feature the application declares, and none the operation requires. */
const checkToolFeature = (
  name: string,
  { mcp, requires }: OperationShape,
  declared: readonly string[] | undefined
): void => {
  const unless = mcp?.unless;
  if (unless === undefined) {
    return;
  }
  refuse(
    !declared?.includes(unless),
    `Operation "${name}": its MCP tool names the feature "${unless}" in unless, which features.ts does not declare.`
  );
  refuse(
    requires?.includes(unless),
    `Operation "${name}" requires "${unless}" and its MCP tool is not offered with it, so nobody would be: keep one of them.`
  );
};

/** Whether an organization offered one tool is not offered the other. */
const hides = ({ requires = [] }: OperationShape, { mcp }: OperationShape): boolean =>
  mcp?.unless !== undefined && requires.includes(mcp.unless);

/** Whether no organization is offered both tools: a feature one of them requires hides the other. */
const areAlternatives = (one: OperationShape, other: OperationShape): boolean =>
  hides(one, other) || hides(other, one);

/** Whether a field is text a handler receives as it was sent: a string, or one of several. */
const isPlainText = (schema: unknown): boolean => {
  if (!isRecord(schema) || HasCodec(schema as TSchema)) {
    return false;
  }
  if (Array.isArray(schema.anyOf)) {
    return schema.anyOf.length > 0 && schema.anyOf.every(isPlainText);
  }
  return schema.type === 'string';
};

/** An operation's `access`: an action `access.ts` declares, on the resource a required text field of its input names. */
const checkAccessRule = (name: string, op: OperationShape, declared: AccessConfig | undefined): void => {
  const { access } = op;
  if (access === undefined) {
    return;
  }
  const { action, resource, id } = access;
  refuse(
    Object.keys(access).length !== 3 || [action, resource, id].some((field) => typeof field !== 'string'),
    `Operation "${name}": access states an action, a resource and the input field with its id, such as { action: 'edit', resource: 'project', id: 'projectId' }.`
  );
  refuse(
    !declared,
    `Operation "${name}" asks access to ${resource}, but the application declares none: add access.ts with \`export default defineAccess({ resources, provider })\`.`
  );
  refuse(
    !Object.hasOwn(declared?.resources ?? {}, resource) || !declared?.resources[resource]?.includes(action),
    `Operation "${name}" asks to ${action} a ${resource}, which access.ts does not declare.`
  );
  const input: SchemaKeywords = op.input;
  refuse(
    !input.required?.includes(id) || !isPlainText(input.properties?.[id]),
    `Operation "${name}": access reads the resource's id from ${id}, which must be a required text field of the input, never null and with no codec of its own.`
  );
};

/** An operation's `errors` name domain codes of the catalog, each once. */
const checkDeclaredFailures = (
  operations: Readonly<Record<string, OperationShape>>,
  errors: ErrorCatalog
): void => {
  const domainCodes = new Set(
    Object.values(errors.definitions)
      .map(({ code }) => code)
      .filter((code) => !STANDARD_CODES.has(code))
  );
  for (const [name, { errors: declared }] of Object.entries(operations)) {
    const unknown = declared?.find((code) => !domainCodes.has(code));
    refuse(
      unknown !== undefined,
      `Operation "${name}": ${unknown} is not an error of errors.ts. Declare it there; the standard ones are allowed without listing them.`
    );
    refuse(declared && !distinct(declared), `Operation "${name}": errors lists each code once.`);
  }
};

/** What the rules of one operation read of its application. */
interface OperationApplication {
  namespace: string;
  errors: ErrorCatalog;
  meter?: { features?: readonly string[]; check?: unknown };
  /** The routes and tool names earlier operations took. */
  claimed: { routes: Set<string>; tools: Map<string, OperationShape[]> };
  /** Whether a scope is one the application may require. */
  allowsScope: (scope: string) => boolean;
}

/** Every rule one operation keeps, in the order a definition is usually written. */
const checkOperation = (name: string, op: OperationShape, application: OperationApplication): void => {
  const { claimed, allowsScope } = application;
  checkOperationContract(name, op, application);
  // A $id names the schema's type in OpenAPI and every SDK.
  const misnamed = [...schemaIds([op.input, op.output, op.events])].filter(
    (id) => !/^[A-Z][A-Za-z0-9]*$/.test(id)
  );
  refuse(
    misnamed.length,
    `Operation "${name}": the schema name ${misnamed.map((id) => `"${id}"`).join(', ')} is not PascalCase. A $id names the schema's type in OpenAPI and every SDK: name it as a type, such as { $id: "Note" }, "NoteList" or "CreateNote".`
  );
  refuse(
    op.undescribedFields !== undefined && op.undescribedFields !== true,
    `Operation "${name}": undescribedFields is true, or absent for an operation that describes every field.`
  );
  checkHttpExposure(name, op, claimed.routes);
  const { conditionalScopes, mcp } = op;
  refuse(
    conditionalScopes &&
      (!conditionalScopes.length ||
        !distinct(conditionalScopes) ||
        conditionalScopes.some((scope) => operationScopes(op).includes(scope) || !allowsScope(scope))),
    `Operation "${name}": conditional scopes require unique namespaced declarations distinct from the admission scope.`
  );
  if (mcp) {
    refuse(
      !isToolName(mcp.name),
      `Operation "${name}": "${mcp.name}" is not a tool name every host takes. Use up to 64 letters, digits and underscores, the first a lowercase letter, such as get_note.`
    );
    const namesakes = claimed.tools.get(mcp.name) ?? [];
    refuse(
      !namesakes.every((namesake) => areAlternatives(namesake, op)),
      `Operation "${name}": another operation is the MCP tool ${mcp.name}. Two share a name only when one requires a feature and the other is not offered with it: mcp: { name: '${mcp.name}', unless: Feature.… }.`
    );
    claimed.tools.set(mcp.name, [...namesakes, op]);
    checkToolInput(name, mcp.name, op.input);
    checkToolOutput(name, mcp.name, op.input, op.output);
  }
  checkOperationMeter(name, op.meter, application);
};

/** The operation's fields, name, scopes, eligible actors and schemas. */
const checkOperationContract = (
  name: string,
  op: OperationShape,
  { namespace, errors, allowsScope }: OperationApplication
): void => {
  const safety = 'Use safe operation names, namespaced scopes and strict object schemas.';
  const unknown = Object.keys(op).find((field) => !OPERATION_FIELDS.has(field));
  refuse(unknown !== undefined, `Operation "${name}": "${unknown}" is not an operation field.`);
  refuse(
    op.scopeMatch !== undefined && op.scopeMatch !== 'any' && op.scopeMatch !== 'all',
    `Operation "${name}": scopeMatch must be any or all.`
  );
  refuse(
    op.actorKinds &&
      (!op.actorKinds.length ||
        !distinct(op.actorKinds) ||
        op.actorKinds.some((kind) => kind !== 'user' && kind !== 'service')),
    `Operation "${name}": actorKinds must explicitly name eligible users or services.`
  );
  refuse(
    !/^[a-z][a-zA-Z0-9]{0,99}$/.test(name) || RESERVED_NAMES.has(name),
    `Operation "${name}": use a camelCase name of up to 100 characters that is not a reserved Worker method. ${safety}`
  );
  refuse(
    op.events !== undefined &&
      (!isStrictObject(op.events as SchemaKeywords, true) || !op.http || op.http.response === 'attachment'),
    `Operation "${name}": events is the schema of one event, a strict object or a union of strict objects, on an HTTP route that does not answer an attachment.`
  );
  const scopes = operationScopes(op);
  refuse(
    op.scope !== false &&
      (!scopes.length || !distinct(scopes) || scopes.some((scope) => !allowsScope(scope))),
    `Operation "${name}": every scope is "${namespace}:<resource>:<action>", listed once. ${safety}`
  );
  refuse(
    !isStrictObject(op.input, !readsSingleFields(op.http)) ||
      !(isAttachmentSchema(op.output) || isStrictObject(op.output, true)),
    `Operation "${name}": input and output are strict objects or unions of strict objects; the input of a GET or of a byte body is one strict object, whose fields travel in the query string. ${safety}`
  );
  refuse(
    looseRecord(op.input) || looseRecord(op.output),
    `Operation "${name}": a record whose keys follow a pattern takes additionalProperties: false, t.Record(key, value, { additionalProperties: false }), or a key outside the pattern passes unchecked.`
  );
  refuse(
    !admits(Task, op.task),
    `Operation "${name}": task is true or { ttlMs }, a positive integer of milliseconds up to a day.`
  );
  refuse(
    op.task && holdsSecrets(op.output),
    `Operation "${name}": a task keeps its result until it expires, so its output marks nothing secret: true.`
  );
  // The store keeps a failure as it keeps an output, and getOperationTask answers it under the generic
  // failure schema, which carries no mark: capture could not leave a marked field of its data out.
  const answerable = Object.values(errors.definitions).filter(
    ({ code }) => op.errors === undefined || STANDARD_CODES.has(code) || op.errors.includes(code)
  );
  refuse(
    op.task && answerable.some(({ dataSchema }) => dataSchema !== undefined && holdsSecrets(dataSchema)),
    `Operation "${name}": a task keeps its failure until it expires, so the data of every failure it may answer marks nothing secret: true.`
  );
};

/** Refuses headers that do not each fill one field of a byte body's metadata, or that carry authority. */
const checkInputHeaders = (
  name: string,
  op: OperationShape,
  http: NonNullable<OperationShape['http']>
): void => {
  const pathFields = new Set(operationPathParameters(http.path));
  const headers = Object.entries(http.headers ?? {});
  const input: SchemaKeywords = op.input;
  refuse(
    http.body !== 'bytes' ||
      input.type !== 'object' ||
      !distinct(headers.map(([, wire]) => wire.toLowerCase())) ||
      headers.some(
        ([field, wire]) =>
          !Object.hasOwn(input.properties ?? {}, field) || pathFields.has(field) || !isInputHeaderName(wire)
      ),
    `Operation "${name}": byte operation headers must name unique, non-authority metadata fields.`
  );
};

/** Refuses byte bodies and attachments that anything but one HTTP call would have to carry. */
const checkBinaryContract = (name: string, op: OperationShape): void => {
  const { http } = op;
  refuse(
    (http?.body !== undefined && http.body !== 'bytes') ||
      (http?.response !== undefined && http.response !== 'attachment'),
    `Operation "${name}": unsupported HTTP binary contract.`
  );
  const binary = http?.body === 'bytes';
  const attachment = isAttachmentSchema(op.output);
  refuse(
    (binary || attachment) && (!http || op.mcp || op.task),
    `Operation "${name}": byte bodies and attachments are HTTP-only and never tasks.`
  );
  refuse(
    (http?.response === 'attachment') !== attachment || (binary && http?.method === 'GET'),
    `Operation "${name}": declare matching attachment output and non-GET byte bodies.`
  );
  if (http?.headers) {
    checkInputHeaders(name, op, http);
  }
};

/**
 * Refuses a route another operation took, a GET that changes something, path fields its input lacks and query fields no
 * query string carries.
 */
const checkRoute = (
  name: string,
  op: OperationShape,
  http: NonNullable<OperationShape['http']>,
  routes: Set<string>
): void => {
  for (const parameter of operationPathParameters(http.path)) {
    pathParameterSchemas(name, op.input, parameter);
  }
  checkQueryFields(name, op);
  const route = `${http.method} ${http.path}`;
  refuse(
    routes.has(route) || (op.effect !== 'read' && http.method === 'GET'),
    `Operation "${name}": use unique versioned routes; mutations cannot use GET.`
  );
  routes.add(route);
};

/** How the operation is published, its limits, its binary contract and the route itself. */
const checkHttpExposure = (name: string, op: OperationShape, routes: Set<string>): void => {
  const { http } = op;
  refuse(
    op.openapi !== undefined && typeof op.openapi !== 'boolean',
    `Operation "${name}": openapi is true to publish the route, or false.`
  );
  refuse(
    op.openapi === true && !http,
    `Operation "${name}": openapi publishes an HTTP route, and this operation has none; an MCP tool is listed by its mcp name.`
  );
  checkBinaryContract(name, op);
  refuse(!admits(BodyLimit, op.maxOutputBytes), `Operation "${name}": invalid output byte limit.`);
  refuse(
    http?.successStatus !== undefined && ![200, 201, 202].includes(http.successStatus),
    `Operation "${name}": invalid success status; use 200, 201 or 202.`
  );
  refuse(
    !admits(BodyLimit, op.maxBodyBytes) || (op.maxBodyBytes !== undefined && http?.method === 'GET'),
    `Operation "${name}": an operation body limit is a positive integer up to 16 MiB, on a non-GET route.`
  );
  if (http) {
    checkRoute(name, op, http, routes);
  }
};

/**
 * Guides and skills name MCP resources beside the OpenAPI document's, so each name stands for one resource: a
 * guide and a skill never share one, and neither takes `openapi-json` or `openapi-yaml`.
 */
export const checkMcpResourceNames = (mcp: Pick<McpConfiguration, 'guides' | 'skills'> | undefined): void => {
  const taken = new Set(['openapi-json', 'openapi-yaml']);
  for (const { name } of [...(mcp?.guides ?? []), ...(mcp?.skills ?? [])]) {
    refuse(
      taken.has(name),
      `MCP resource name ${name} is taken: guides and skills need names of their own, and openapi-json and openapi-yaml name the OpenAPI document.`
    );
    taken.add(name);
  }
};

/** The key patterns of `t.Record(t.String(), value)`, which every key matches, so every value is checked. */
const ANY_KEYS: ReadonlySet<string> = new Set(['^.*$', '^(.*)$']);

/** Whether a schema holds, at any depth, a record whose keys follow a pattern but that admits other keys. */
const looseRecord = (schema: unknown): boolean => {
  if (!schema || typeof schema !== 'object') {
    return false;
  }
  const node = schema as Record<string, unknown>;
  const patterns = node.patternProperties;
  if (
    patterns &&
    typeof patterns === 'object' &&
    node.additionalProperties !== false &&
    Object.keys(patterns).some((pattern) => !ANY_KEYS.has(pattern))
  ) {
    return true;
  }
  // An array's values are its items.
  return Object.values(node).some(looseRecord);
};

/** A strict object (`additionalProperties: false`), or, when `unions` is true, a union of strict objects. */
const isStrictObject = (node: SchemaKeywords, unions: boolean): boolean => {
  // A TypeBox Cyclic is the definition its reference names.
  const schema = (node.$ref === undefined ? undefined : node.$defs?.[node.$ref]) ?? node;
  if (schema.type === 'object') {
    return schema.additionalProperties === false;
  }
  const members = (schema as { anyOf?: unknown }).anyOf;
  const strictUnion =
    unions &&
    Array.isArray(members) &&
    members.length > 0 &&
    members.every((member) => isStrictObject(member as SchemaKeywords, false));
  return strictUnion;
};

/** Whether an icon is a path on the origin or an HTTPS URL, without credentials or a fragment. */
const validIcon = (icon: unknown, origin: string): boolean => {
  if (
    typeof icon !== 'string' ||
    !(icon.startsWith('/') ? !icon.startsWith('//') : icon.startsWith('https://'))
  ) {
    return false;
  }
  if (!URL.canParse(icon, origin)) {
    return false;
  }
  const url = new URL(icon, origin);
  return !url.hash && !url.username && !url.password;
};
