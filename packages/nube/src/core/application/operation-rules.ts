/**
 * What `.build()` refuses of one operation. Each refusal names the operation and the field, and says what to
 * write.
 */
import { Type as t } from 'typebox';
import type { TSchema } from 'typebox';

import type { ErrorCatalog } from '../errors/errors';
import { findStatedResource } from '../execution/policy';
import type { PolicyConfig } from '../execution/policy';
import { MAX_TASK_TTL_MS } from '../execution/tasks';
import { isAttachmentSchema } from '../http/binary';
import { isInputHeaderName, operationPathParameters } from '../http/paths';
import { checkQueryFields, queryKind, readsSingleFields } from '../http/query';
import { pathParameterSchemas } from '../http/routes';
import { CREDENTIALS, usableCredentials } from '../identity/principal';
import { isRecord, isToolName, refuse } from '../internal/checks';
import { schemaIds, schemaPlaces } from '../schemas/bundle';
import { refuseMisplaced } from '../schemas/contract';
import { refuseWrongFields } from '../schemas/declaration';
import { expandFields, expandScopes } from '../schemas/expand';
import type { SchemaKeywords } from '../schemas/json-schema';
import { refuseWrongRules } from '../schemas/rules';
import { holdsSecrets } from '../schemas/secrets';
import { hasCodec } from '../schemas/typebox';
import { hidesWriter, holdsWriter } from '../schemas/writer';
import { checkToolInput } from '../tools/input';
import { checkToolOutput } from '../tools/output';
import { MAX_BODY_BYTES_CEILING, occasionalScopes, operationScopes, STANDARD_CODES } from './manifest';
import type { OperationShape } from './manifest';

/** What the rules of one operation read of its application. */
export interface OperationApplication {
  namespace: string;
  /** What each field of an operation takes, as `operationFields()` builds it once for all of them. */
  fields: ReturnType<typeof operationFields>;
  errors: ErrorCatalog;
  policy: PolicyConfig | undefined;
  /** The features `features.ts` declares, if any. */
  features: readonly string[] | undefined;
  meter: { features?: readonly string[]; check?: unknown } | undefined;
  /** The routes and tool names earlier operations took. */
  claimed: { routes: Set<string>; tools: Map<string, (readonly [name: string, op: OperationShape])[]> };
  /** Whether a scope is one the application may require. */
  allowsScope: (scope: string) => boolean;
}

/** A text that says something. */
const text = (description: string) => t.String({ pattern: '\\S', description });
/** A list of different texts, with one at least. */
const names = (description: string) => t.Array(t.String(), { minItems: 1, uniqueItems: true, description });
/** A choice of a tool's hints. */
const flag = () => t.Optional(t.Boolean({ description: 'true or false' }));
/** A function of a call's output and input. */
const callable = () => t.Optional(t.Function([], t.Unknown()));
/** A limit of a body or an answer, wherever a declaration states one. */
export const byteLimit = () =>
  t.Optional(
    t.Integer({
      minimum: 1,
      maximum: MAX_BODY_BYTES_CEILING,
      description: 'a whole number of bytes, up to 16 MiB',
    }),
  );
/** The name of a feature the meter bills. */
export const meterFeature = () => t.String({ pattern: '^[A-Za-z][\\w.:-]{0,63}$' });

/**
 * What each field of an operation takes. It is a function so that a deployed Worker, which checks nothing,
 * never builds it.
 */
export const operationFields = () =>
  ({
    title: text("a short name for people, such as 'List notes'"),
    description: text('a sentence that says what the operation does, for people and agents'),
    group: t.Optional(text("the name of its tag in OpenAPI, such as 'Notes'")),
    effect: t.Enum(['read', 'write', 'delete'], { description: "'read', 'write' or 'delete'" }),
    input: t.Unknown(),
    output: t.Unknown(),
    events: t.Unknown(),
    scope: t.Unknown(),
    scopeMatch: t.Unknown(),
    conditionalScopes: t.Optional(
      names('a list of the scopes its handler checks itself, each once, such as [Scope.NOTES_MANAGE]'),
    ),
    actorKinds: t.Optional(
      t.Array(t.Enum(['user', 'service']), {
        minItems: 1,
        uniqueItems: true,
        description: "a list with 'user', 'service' or both",
      }),
    ),
    credentials: t.Optional(
      t.Array(t.Enum([...CREDENTIALS]), {
        minItems: 1,
        uniqueItems: true,
        description:
          "a list of what a caller may present, each once: 'session', 'consent', 'machine' or 'api_key'",
      }),
    ),
    requires: t.Optional(
      names(
        'a feature, such as Feature.CALENDAR_SYNC, or a list of different ones, all of which must be enabled',
      ),
    ),
    access: t.Optional(
      t.Object(
        {
          action: text("what the caller does to the resource, such as 'edit'"),
          resource: text("a resource policy.ts names, such as 'project'"),
          id: text("the input field that identifies the resource, such as 'projectId'"),
        },
        { description: "an object such as { action: 'edit', resource: 'project', id: 'projectId' }" },
      ),
    ),
    errors: t.Optional(
      t.Array(t.String(), {
        uniqueItems: true,
        description: "a list of codes of errors.ts, each once, such as ['NOTE_LOCKED']",
      }),
    ),
    http: t.Optional(
      t.Object(
        {
          method: t.Unknown(),
          path: t.Unknown(),
          body: t.Optional(t.Literal('bytes', { description: "'bytes', or nothing for a JSON body" })),
          headers: t.Optional(
            t.Record(t.String(), t.String(), {
              description: "the header that fills each input field, such as { checksum: 'x-checksum' }",
            }),
          ),
          response: t.Optional(
            t.Literal('attachment', { description: "'attachment', or nothing for a JSON answer" }),
          ),
          successStatus: t.Optional(t.Enum([200, 201, 202], { description: '200, 201 or 202' })),
        },
        { description: 'an object with any of body, headers, response and successStatus' },
      ),
    ),
    openapi: t.Optional(t.Boolean({ description: 'true, to publish the route, or false' })),
    mcp: t.Optional(
      t.Object(
        {
          name: text("the tool's name, as in mcp: 'get_note' or mcp: { name: 'get_note' }"),
          idempotent: flag(),
          openWorld: flag(),
          unless: t.Optional(text('the feature it is not offered with, such as Feature.CALENDAR_SYNC')),
        },
        { description: "the tool's name, such as 'get_note', or an object with it" },
      ),
    ),
    task: t.Optional(
      t.Union(
        [
          t.Literal(true),
          t.Object(
            { ttlMs: t.Integer({ minimum: 1, maximum: MAX_TASK_TTL_MS }) },
            { additionalProperties: false },
          ),
        ],
        { description: 'true, or { ttlMs } with a whole number of milliseconds, up to a day' },
      ),
    ),
    invalidates: t.Optional(
      t.Array(t.String(), { description: "a list of groups of the web client, such as ['notes']" }),
    ),
    meter: t.Optional(
      t.Union(
        [
          meterFeature(),
          t.Object(
            {
              feature: meterFeature(),
              when: callable(),
              value: callable(),
              properties: callable(),
              check: t.Optional(t.Union([t.Literal(true), callable()])),
            },
            { additionalProperties: false },
          ),
        ],
        {
          description:
            "a feature's name, or { feature, when, value, properties, check }: functions of its output and input, and check as true or a function of its input",
        },
      ),
    ),
    maxBodyBytes: byteLimit(),
    maxOutputBytes: byteLimit(),
    undescribedFields: t.Optional(t.Literal(true, { description: 'true, or nothing' })),
    became: t.Unknown(),
    execute: t.Unknown(),
    pipeline: t.Unknown(),
  }) satisfies Record<keyof OperationShape, TSchema>;

/**
 * Why a schema is not an object with fields, a map or a union of them, and what to write instead; nothing for
 * one that is.
 */
const rootFault = (node: SchemaKeywords, place: 'input' | 'output' | 'events'): string | undefined => {
  // A TypeBox Cyclic is the definition its reference names.
  const schema = (node.$ref === undefined ? undefined : node.$defs?.[node.$ref]) ?? node;
  if (schema.type === 'object') {
    // Any resource of FHIR says in `resourceType` which type declares the rest of its fields.
    const isResource = place === 'output' && schema.required?.includes('resourceType');
    return schema.additionalProperties === false || isResource
      ? undefined
      : 'admits fields it does not declare. Give them one of their own, such as { labels: t.Record(t.String(), t.String()) }';
  }
  if (schema.type === 'array') {
    const page = place === 'output' ? ', or answer a page of it, List(Note)' : '';
    return `is a list. Give it a field, such as { notes: t.Array(Note) }${page}`;
  }
  if (Array.isArray(schema.allOf)) {
    return 'is an intersection. Write one object with the fields of each, { ...Note.properties, ...Audit.properties }';
  }
  if (Array.isArray(schema.anyOf)) {
    return schema.anyOf.some((member) => Array.isArray(member.anyOf))
      ? 'is a union that holds another. List every object in one t.Union'
      : schema.anyOf.map((member) => rootFault(member, place)).find((fault) => fault !== undefined);
  }
  return 'is no object. Give the value a field, such as { title: t.String() }';
};

/** The schemas of an operation, each one throughout, with an object at its root. */
const checkSchemas = (name: string, op: OperationShape): void => {
  const { input, output, events, http } = op;
  const schemas = { input, output, ...(events === undefined ? {} : { events }) };
  refuseMisplaced(`Operation "${name}"`, schemas);
  refuseWrongRules(`Operation "${name}"`, schemas);
  for (const [place, schema] of Object.entries(schemas) as [keyof typeof schemas, TSchema][]) {
    const fault = place === 'output' && isAttachmentSchema(schema) ? undefined : rootFault(schema, place);
    refuse(fault, `Operation "${name}": its ${place} ${fault}.`);
  }
  refuse(
    readsSingleFields(http) && (input as SchemaKeywords).anyOf,
    `Operation "${name}": its input is a union, and a query string carries the fields of one object. Write one, with t.Optional around the fields that vary.`,
  );
  refuse(
    events !== undefined && (!http || http.response === 'attachment'),
    `Operation "${name}": only a route with a JSON answer sends events, and this is ${http ? 'a route that answers a file' : 'an MCP tool'}. Remove events.`,
  );
  refuse(
    holdsWriter(input),
    `Operation "${name}": its input holds a guide, such as AmbulatoryRDA, which says how a record goes out and reads none. Take what another system sends as FHIR has it, such as a Bundle.`,
  );
  const places = Object.entries(schemas).flatMap(([place, schema]) => schemaPlaces(schema, place));
  const hidden = places.find(({ node }) => isRecord(node) && hidesWriter(node));
  refuse(
    hidden,
    `Operation "${name}": ${hidden?.path} holds a guide, such as AmbulatoryRDA, in a union or a map, where a value does not say which guide writes it. Give each guide a field or a route of its own, or answer Bundle and write it yourself: Value.Encode(AmbulatoryRDA, visit).`,
  );
  // A $id names the schema's type in OpenAPI and every SDK.
  const misnamed = [...schemaIds(Object.values(schemas))].filter((id) => !/^[A-Z][A-Za-z0-9]*$/v.test(id));
  refuse(
    misnamed.length,
    `Operation "${name}": the schema name ${misnamed.map((id) => `"${id}"`).join(', ')} is not PascalCase. A $id names the schema's type in OpenAPI and every SDK: name it as a type, such as { $id: "Note" }, "NoteList" or "CreateNote".`,
  );
};

/** An operation's scopes: the application's own or one it lists of another service, each asked in one place. */
const checkScopes = (
  name: string,
  op: OperationShape,
  { namespace, allowsScope }: OperationApplication,
): void => {
  const required = operationScopes(op);
  const conditional = op.conditionalScopes ?? [];
  const foreign = [...required, ...occasionalScopes(op)].find((scope) => !allowsScope(scope));
  refuse(
    foreign !== undefined,
    `Operation "${name}": "${foreign}" is no scope of this service. Write "${namespace}:<resource>:<action>", or list another service's in externalScopes of nube.config.ts.`,
  );
  const repeated = conditional.find((scope) => required.includes(scope));
  refuse(
    repeated !== undefined,
    `Operation "${name}": conditionalScopes lists "${repeated}", which permissions already requires. Keep one of them.`,
  );
};

/**
 * Whether an output has the field a path names, through its lists and its choices. One behind a `$ref` is
 * taken as there.
 */
const hasField = (schema: SchemaKeywords | undefined, path: readonly string[]): boolean => {
  const [name, ...rest] = path;
  if (!schema || name === undefined || schema.$ref !== undefined) {
    return schema !== undefined;
  }
  const members = [schema.items ?? [], schema.anyOf ?? [], schema.allOf ?? []].flat();
  return hasField(schema.properties?.[name], rest) || members.some((member) => hasField(member, path));
};

/**
 * What a caller may expand: fields of the output, asked by a field of the input itself, the only place where
 * execution looks for the scopes they need.
 */
const checkExpand = (name: string, { input, output }: OperationShape): void => {
  const fields = expandFields(input);
  const nested = schemaPlaces(input, 'input').find(
    ({ node, path }) => expandScopes(node) && !fields.some(([field]) => path === `input.${field}`),
  );
  refuse(
    nested,
    `Operation "${name}": ${nested?.path} is an Expand inside another schema, where nobody would ask for its scopes. Make it a field of the input: { expand: Expand({ … }) }.`,
  );
  const missing = fields
    .flatMap(([, scopes]) => Object.keys(scopes))
    .find((path) => !hasField(output, path.split('.')));
  refuse(
    missing !== undefined,
    `Operation "${name}": a caller may expand "${missing}", which its output does not have. Name a field of the output: in a List or a SearchResult it begins with data., such as data.author.`,
  );
};

/** Who may call: a caller of the kinds an operation admits presents one of the credentials it takes. */
const checkCallers = (name: string, op: OperationShape): void => {
  // Both kinds together present every credential, so what nobody can call admits one of them alone.
  const [whose, admitted, theirs] = op.actorKinds?.includes('service')
    ? ["a person's", 'services', "'machine' or 'api_key'"]
    : ["a service's", 'people', "'session', 'consent' or 'api_key'"];
  refuse(
    usableCredentials(op).length === 0,
    `Operation "${name}": its credentials are ${whose} and its actorKinds admit ${admitted} alone, so nobody could call it. Remove actorKinds, since its credentials already say who calls, or list ${theirs} in credentials.`,
  );
};

/** An operation's `errors`: domain codes of the catalog. */
const checkFailures = (name: string, op: OperationShape, errors: ErrorCatalog): void => {
  const definitions = Object.values(errors.definitions);
  const unknown = op.errors?.find(
    (code) => STANDARD_CODES.has(code) || !definitions.some((definition) => definition.code === code),
  );
  refuse(
    unknown !== undefined,
    `Operation "${name}": ${unknown} is not an error of errors.ts. Declare it there; the standard ones are allowed without listing them.`,
  );
};

/**
 * The features an operation requires and the one its tool is not offered with, each one `features.ts`
 * declares.
 */
const checkFeatures = (
  name: string,
  { mcp, requires = [] }: OperationShape,
  declared: readonly string[] | undefined,
): void => {
  refuse(
    requires.length > 0 && !declared,
    `Operation "${name}" requires "${requires[0]}", but the application declares no features: add features.ts with \`export const Feature = defineFeatures({ features, resolve })\`.`,
  );
  const unknown = requires.find((slug) => !declared?.includes(slug));
  refuse(
    unknown !== undefined,
    `Operation "${name}" requires "${unknown}", which features.ts does not declare; the declared features are ${declared?.join(', ')}.`,
  );
  const unless = mcp?.unless;
  refuse(
    unless !== undefined && !declared?.includes(unless),
    `Operation "${name}": its MCP tool names the feature "${unless}" in unless, which features.ts does not declare.`,
  );
  refuse(
    unless !== undefined && requires.includes(unless),
    `Operation "${name}" requires "${unless}" and its MCP tool is not offered with it, so nobody would be: keep one of them.`,
  );
};

/** Whether a field is text a handler receives as it was sent: a string, or one of several. */
const isPlainText = (schema: unknown): boolean => {
  if (!isRecord(schema) || hasCodec(schema as TSchema)) {
    return false;
  }
  if (Array.isArray(schema.anyOf)) {
    return schema.anyOf.length > 0 && schema.anyOf.every(isPlainText);
  }
  return schema.type === 'string';
};

/**
 * An operation's `access`: an action `policy.ts` declares, on the resource a required text field of its input
 * names.
 */
const checkAccessRule = (
  name: string,
  { access, input }: OperationShape,
  declared: PolicyConfig | undefined,
): void => {
  if (access === undefined) {
    return;
  }
  const { action, resource, id } = access;
  refuse(
    !declared,
    `Operation "${name}" asks access to ${resource}, but the application declares none: add policy.ts with \`export default definePolicy({ resources, provider })\`.`,
  );
  refuse(
    !findStatedResource(declared?.resources ?? {}, resource)?.actions.includes(action),
    `Operation "${name}" asks to ${action} a ${resource}, which policy.ts does not declare.`,
  );
  const { required, properties }: SchemaKeywords = input;
  refuse(
    !required?.includes(id) || !isPlainText(properties?.[id]),
    `Operation "${name}": access reads the resource's id from ${id}, which must be a required text field of the input, never null and with no codec of its own.`,
  );
};

/** The headers that fill input fields of a byte body, one each. */
const checkInputHeaders = (
  name: string,
  { input }: OperationShape,
  http: NonNullable<OperationShape['http']>,
): void => {
  const headers = Object.entries(http.headers ?? {});
  refuse(
    headers.length > 0 && http.body !== 'bytes',
    `Operation "${name}": http.headers is for a byte body, which has no place for other fields. Take them in the JSON body or the query, or state http.body: 'bytes'.`,
  );
  const { properties = {} }: SchemaKeywords = input;
  const inPath = operationPathParameters(http.path);
  const wires = headers.map(([, wire]) => wire.toLowerCase());
  const wrong = headers.find(
    ([field, wire], index) =>
      !Object.hasOwn(properties, field) ||
      queryKind(properties[field]) === 'bounds' ||
      inPath.includes(field) ||
      !isInputHeaderName(wire) ||
      wires.indexOf(wire.toLowerCase()) !== index,
  );
  refuse(
    wrong,
    `Operation "${name}": http.headers cannot fill ${wrong?.[0]} from ${wrong?.[1]}. Name an input field that is one value or a list and is not in the path, and a header that no other field reads and that is not authorization, cookie, host, content-length or content-encoding.`,
  );
};

/** Byte bodies and files, which one HTTP call carries and nothing else. */
const checkBinary = (name: string, op: OperationShape): void => {
  const { http, output, mcp, task } = op;
  const answersFile = isAttachmentSchema(output);
  const carriesBytes = answersFile || http?.body === 'bytes';
  refuse(
    carriesBytes && (!http || mcp),
    `Operation "${name}": an MCP tool neither takes bytes nor answers a file. Keep them on a route without mcp, and answer the file's address from the tool.`,
  );
  refuse(
    carriesBytes && task,
    `Operation "${name}": a task keeps JSON, neither bytes nor a file. Remove task.`,
  );
  refuse(
    !answersFile && http?.response === 'attachment',
    `Operation "${name}": http.response is 'attachment', and its output is JSON. Write output: Attachment, which says it alone.`,
  );
};

/** What a method lets a route do: a GET only reads, a DELETE does something, and neither has a body. */
const checkMethod = (
  name: string,
  { effect, maxBodyBytes }: OperationShape,
  { method, body }: NonNullable<OperationShape['http']>,
): void => {
  const isGet = method === 'GET';
  refuse(
    isGet && effect !== 'read',
    `Operation "${name}": a GET only reads, and its effect is '${effect}'. Name its file after another method, such as index.post.ts.`,
  );
  refuse(
    method === 'DELETE' && effect === 'read',
    `Operation "${name}": a DELETE changes something, so its effect is 'delete' or 'write'.`,
  );
  refuse(
    (isGet || method === 'DELETE') && (body !== undefined || maxBodyBytes !== undefined),
    `Operation "${name}": a ${method} has no body. Remove ${body === undefined ? 'maxBodyBytes' : 'http.body'}, or name its file after another method, such as index.post.ts.`,
  );
};

/** The route itself: one no other operation answers, whose method, path, query and headers its contract fits. */
const checkRoute = (name: string, op: OperationShape, routes: Set<string>): void => {
  const { http, input } = op;
  if (!http) {
    return;
  }
  checkMethod(name, op, http);
  for (const parameter of operationPathParameters(http.path)) {
    pathParameterSchemas(name, input, parameter);
  }
  checkInputHeaders(name, op, http);
  checkQueryFields(name, op);
  const route = `${http.method} ${http.path}`;
  refuse(routes.has(route), `Operation "${name}": another operation answers ${route}.`);
  routes.add(route);
};

/** A task keeps its result until it expires, which marks nothing secret. */
const checkTask = (name: string, op: OperationShape): void =>
  refuse(
    op.task && holdsSecrets(op.output),
    `Operation "${name}": a task keeps its result until it expires, so its output marks nothing secret: true.`,
  );

/** Whether an organization offered one tool is not offered the other. */
const hides = ({ requires = [] }: OperationShape, { mcp }: OperationShape): boolean =>
  mcp?.unless !== undefined && requires.includes(mcp.unless);

/** Whether no organization is offered both tools: a feature one of them requires hides the other. */
const areAlternatives = (one: OperationShape, other: OperationShape): boolean =>
  hides(one, other) || hides(other, one);

/**
 * The MCP tool an operation is: a name every host takes and no other tool has, and what agents and models can
 * use.
 */
const checkTool = (name: string, op: OperationShape, { claimed }: OperationApplication): void => {
  const { mcp } = op;
  const { tools } = claimed;
  if (!mcp) {
    return;
  }
  refuse(
    !isToolName(mcp.name),
    `Operation "${name}": "${mcp.name}" is not a tool name every host takes. Use up to 64 letters, digits and underscores, the first a lowercase letter, such as get_note.`,
  );
  const namesakes = tools.get(mcp.name) ?? [];
  const rival = namesakes.find(([, namesake]) => !areAlternatives(namesake, op));
  refuse(
    rival !== undefined,
    `Operations "${rival?.[0]}" and "${name}" are both the MCP tool ${mcp.name}. Give one of them a name of its own, mcp: 'another_name'. Two share a name only when one requires a feature and the other is not offered with it: mcp: { name: '${mcp.name}', unless: Feature.… }.`,
  );
  tools.set(mcp.name, [...namesakes, [name, op]]);
  // An MCP client sends only a token issued for this very server, which a session in a web app is not: "Token Handling",
  // https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization (read on 2026-12-25).
  refuse(
    usableCredentials(op).every((credential) => credential === 'session'),
    `Operation "${name}": no MCP client presents a session, so nobody could call the tool ${mcp.name}. Add 'consent' to its credentials, for the applications a person allowed, or keep it on a route without mcp.`,
  );
  checkToolInput(name, mcp.name, op.input);
  checkToolOutput(name, mcp.name, op.input, op.output);
};

/**
 * An operation's `meter`: a feature the application lists, alone or with functions of its output and input
 * and a `check`; and the application's meter, with a `check` when the operation asks one.
 */
const checkMeter = (
  name: string,
  { meter }: OperationShape,
  application: OperationApplication['meter'],
): void => {
  if (meter === undefined) {
    return;
  }
  // The feature's name alone is one unit per successful call.
  const { feature, check = undefined } = typeof meter === 'string' ? { feature: meter } : meter;
  refuse(
    application === undefined,
    `Operation "${name}": meter sends usage to the application's meter; declare it in meter.ts with defineMeter.`,
  );
  refuse(
    application?.features && !application.features.includes(feature),
    `Operation "${name}": meter feature ${feature} is not one meter.ts lists in features.`,
  );
  refuse(
    check !== undefined && typeof application?.check !== 'function',
    `Operation "${name}": meter.check asks the meter's check before the call runs; state check in meter.ts.`,
  );
};

/** Every rule one operation keeps. Its fields and its schemas come first: the rest read them. */
export const checkOperation = (name: string, op: OperationShape, application: OperationApplication): void => {
  const { fields, errors, features, policy, claimed, meter } = application;
  refuse(
    !/^[a-z][a-zA-Z0-9]{0,99}$/v.test(name),
    `Operation "${name}": the name of an operation is camelCase, up to 100 letters and digits, such as operationId: 'listNotes'.`,
  );
  refuseWrongFields(`Operation "${name}"`, op, fields);
  checkBinary(name, op);
  checkSchemas(name, op);
  checkScopes(name, op, application);
  checkExpand(name, op);
  checkCallers(name, op);
  checkFailures(name, op, errors);
  checkFeatures(name, op, features);
  checkAccessRule(name, op, policy);
  checkRoute(name, op, claimed.routes);
  checkTask(name, op);
  checkTool(name, op, application);
  checkMeter(name, op, meter);
};
