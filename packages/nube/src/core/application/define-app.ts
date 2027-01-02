/**
 * What `.build()` refuses of an application. Each rule is checked once, so a service that breaks one never
 * starts, and the error says what to write.
 */
import { Type as t } from 'typebox';
import type { TSchema } from 'typebox';

import { featureDefinition } from '../execution/features';
import { definePolicy } from '../execution/policy';
import { createHttpRouteResolver } from '../http/paths';
import { checkTokenPolicy } from '../identity/admission';
import { httpsIdentifier } from '../identity/oauth';
import { isNamespacedScope, isScopeName } from '../identity/scopes';
import { isHttpsOrigin, isToolName, refuse } from '../internal/checks';
import type { BuiltWorker } from '../internal/checks';
import { bundleSchemas, repeatedObjects } from '../schemas/bundle';
import type { SchemaAt } from '../schemas/bundle';
import { ownVersions } from '../schemas/data-standard';
import { refuseWrongFields } from '../schemas/declaration';
import { Value } from '../schemas/typebox';
import { declaredScopes } from './manifest';
import type { AppManifest, McpConfiguration, OperationShape } from './manifest';
import { byteLimit, checkOperation, meterFeature, operationFields } from './operation-rules';
import { checkResourceNames } from './public-names';

/** Whether an icon is a path on the origin or an HTTPS URL, without credentials or a fragment. */
const isIcon = (icon: string): boolean => {
  const isAddress = icon.startsWith('/') ? !icon.startsWith('//') : icon.startsWith('https://');
  // Any origin does: only what the address itself says is read.
  const origin = 'https://origin.invalid';
  if (!isAddress || !URL.canParse(icon, origin)) {
    return false;
  }
  const { hash, username, password } = new URL(icon, origin);
  return !hash && !username && !password;
};

/** What the `type` of a problem may start with: an absolute URI its code can follow. */
const problemStart = () =>
  t.Optional(
    t.Refine(
      t.String({
        description:
          'an address or a URN that a code can follow, ending in /, # or :, such as https://docs.example.com/problems/',
      }),
      (start) => /^\S+[\/#:]$/v.test(start) && URL.canParse(start),
    ),
  );

/** What `nube.config.ts` states of an application, besides its tokens. */
const configurationFields = () => ({
  name: t.String({
    pattern: '^[a-z][a-z0-9-]{1,63}$',
    description: "the service's name, 2 to 64 lowercase letters, digits and hyphens, such as notes-api",
  }),
  namespace: t.String({
    pattern: '^[a-z][a-z0-9-]{1,63}$',
    description:
      "what the service's scopes start with, 2 to 64 lowercase letters, digits and hyphens, such as notes",
  }),
  origin: t.Refine(
    t.String({
      description:
        'the HTTPS address the service answers at, with no path or trailing slash, such as https://notes.example.com',
    }),
    isHttpsOrigin,
  ),
  icon: t.Optional(
    t.Refine(
      t.String({ description: 'a path on the origin, such as /favicon.svg, or an HTTPS URL' }),
      isIcon,
    ),
  ),
  externalScopes: t.Optional(
    t.Array(t.Refine(t.String(), isScopeName), {
      uniqueItems: true,
      description: "a list of other services' scopes, each once, such as ['directory:members:read']",
    }),
  ),
  problemTypes: t.Optional(
    t.Object(
      { standard: problemStart(), project: problemStart() },
      { description: "an object such as { project: 'https://docs.example.com/problems/' }" },
    ),
  ),
  resourceNames: t.Optional(
    t.Boolean({ description: 'true to name routes by resource, such as notes.versions.get' }),
  ),
  maxBodyBytes: byteLimit(),
  maxOutputBytes: byteLimit(),
});

/** The shapes of the options code untyped by TypeScript may give, each checked by one schema. */
const Callable = t.Function([], t.Unknown());
const Switch = t.Optional(t.Union([t.Boolean(), Callable]));
const Filled = t.String({ minLength: 1 });
const Telemetry = t.Object({ traceId: t.Optional(Callable) }, { additionalProperties: false });
const Capture = t.Object({
  enabled: Switch,
  send: Callable,
  payloads: t.Optional(t.Union([t.Literal('all'), t.Literal('none')])),
  dimensions: t.Optional(Callable),
});
const Meter = t.Object(
  {
    send: Callable,
    features: t.Optional(t.Array(meterFeature())),
    enabled: Switch,
    onEvent: t.Optional(Callable),
    check: t.Optional(Callable),
    onCheckError: t.Optional(t.Union([t.Literal('allow'), t.Literal('deny')])),
    queue: t.Optional(t.Object({ binding: Filled, name: Filled })),
  },
  { additionalProperties: false },
);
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

/**
 * Checks an application against every rule `.build()` enforces, then hands it back unchanged. A built Worker
 * carries no checks: its build made them on this very application, and Cloudflare gives it one second of CPU
 * to start.
 */
export const defineApp =
  <Env, C>() =>
  <const Ops extends Record<string, OperationShape>>(manifest: AppManifest<Env, C, Ops>) => {
    if ((globalThis as BuiltWorker).NUBE_APPLICATION_CHECKED !== true) {
      checkApplication(manifest);
    }
    return manifest;
  };

/** The first places that say the same object, for whoever has to name it. */
const summarizePlaces = (places: readonly string[]): string =>
  `${places.slice(0, 3).join(', ')}${places.length > 3 ? ` and ${places.length - 3} more` : ''}`;

/** Every rule, in a fixed order, so an application that breaks several always meets the same refusal first. */
const checkApplication = <Env, C, Ops extends Record<string, OperationShape>>(
  manifest: AppManifest<Env, C, Ops>,
): void => {
  const { namespace, operations, errors, policy, meter, mcp, tokens } = manifest;
  checkConfiguration(manifest);
  const features = declaredFeatures(manifest.features);
  if (policy) {
    definePolicy(policy);
  }
  const externalScopes = new Set(manifest.externalScopes);
  const claimed = {
    routes: new Set<string>(),
    tools: new Map<string, (readonly [name: string, op: OperationShape])[]>(),
  };
  const application = {
    namespace,
    fields: operationFields(),
    errors,
    policy,
    features,
    meter,
    claimed,
    allowsScope: (scope: string) => externalScopes.has(scope) || isNamespacedScope(scope, namespace),
  };
  for (const [name, op] of Object.entries(operations)) {
    checkOperation(name, op, application);
  }
  // Compiling the router refuses ambiguous or overlapping path templates.
  createHttpRouteResolver(Object.values(operations));
  checkResourceNames(manifest);
  const contracts = Object.entries(operations).flatMap(([name, op]) =>
    (['input', 'output', 'events'] as const).map((part) => [op[part], `${name}.${part}`] as const),
  );
  checkSharedSchemas([
    ...contracts,
    ...Object.values(errors.definitions).map(({ code, dataSchema }) => [dataSchema, `${code}.data`] as const),
  ]);
  // A schema reference (TypeBox `Ref` or `Cyclic`) resolves, when the document bundles them, to one definition.
  const schemas = [
    ...Object.entries(operations).flatMap(([name, op]) =>
      (['input', 'output', 'events'] as const).map((part) => [`the ${part} of "${name}"`, op[part]] as const),
    ),
    ...Object.values(errors.definitions).map(
      (error) => [`the data of ${error.code}`, error.dataSchema] as const,
    ),
  ];
  bundleSchemas(
    schemas.map(([, schema]) => schema),
    schemas.map(([name]) => name),
  );
  const repeated = repeatedObjects(contracts);
  refuse(
    repeated.length > 0,
    [
      "Each of these objects is written in several places and has no name, so the OpenAPI document says it whole in each one. Declare it once, with its name: Type.Object({ … }, { $id: 'Patient' }).",
      ...repeated.map(summarizePlaces),
    ].join('\n- '),
  );
  checkGuidance(mcp, claimed.tools);
  checkTokenPolicy(tokens);
  checkMcpSignIn(mcp?.authorizationServer, tokens);
  tokens.checkScopes?.(declaredScopes(Object.values(operations)));
  refuse(
    !admits(Telemetry, manifest.telemetry),
    'Telemetry takes traceId as a function. To keep or drop log lines and traces, set observability in nube.config.ts: Workers Logs and traces observe every call.',
  );
  refuse(
    !admits(Capture, manifest.capture),
    'Capture takes enabled as true, false or a function of env, send as a function of the records and env, payloads as all or none, and dimensions as a function.',
  );
  refuse(
    !admits(Meter, meter),
    'Meter takes send as a function, features as names, enabled as a boolean or a function, onEvent and check as functions, onCheckError as allow or deny, and queue as { binding, name }.',
  );
  // The default discovery document is not served once distinct resources are configured, so a 401
  // challenge would otherwise point clients at a 404.
  refuse(
    Object.keys(tokens.resources ?? {}).length > 0 && tokens.resourceMetadataUrl === undefined,
    'tokens.resources requires tokens.resourceMetadataUrl: name the metadata a 401 challenge points at.',
  );
};

/** Refuses what the project writes again of the schemas that every service shares, every place at once. */
const checkSharedSchemas = (schemas: readonly SchemaAt[]): void => {
  const written = ownVersions(schemas);
  refuse(
    written.size > 0,
    [
      'Every service says these alike, with the schemas of Nube, and this one writes its own:',
      ...[...written].map(
        ([instead, places]) => `- ${summarizePlaces(places.map(({ path }) => path))}: ${instead}`,
      ),
      'The guide of schemas covers this under "One schema in every service".',
    ].join('\n'),
  );
};

/** What `nube.config.ts` states of the application, each field what it takes. */
const checkConfiguration = (manifest: object): void => {
  const fields = configurationFields();
  const stated = Object.entries(manifest).filter(([field]) => Object.hasOwn(fields, field));
  refuseWrongFields('nube.config.ts', Object.fromEntries(stated), fields);
};

/** The slugs `features.ts` declares with `defineFeatures`, or undefined for an application without features. */
const declaredFeatures = (features: unknown): readonly string[] | undefined => {
  const definition = features === undefined ? undefined : featureDefinition(features);
  refuse(
    features !== undefined && !definition,
    'features takes the object defineFeatures returns: export const Feature = defineFeatures({ features, resolve }) in features.ts.',
  );
  return definition?.features;
};

/** The guides and skills the MCP server lists beside its tools, and the tool that reads the skills. */
const checkGuidance = (
  mcp: McpConfiguration<never> | undefined,
  tools: ReadonlyMap<string, unknown>,
): void => {
  const { guides = [], skills = [], skillsBucket, skillTool } = mcp ?? {};
  refuse(
    !distinct(guides.map((guide) => guide.name)) || !guides.every((guide) => Value.Check(Guide, guide)),
    'Guides require unique safe names.',
  );
  refuse(
    !distinct(skills.map((skill) => skill.name)) || !skills.every((skill) => Value.Check(Skill, skill)),
    'Skills require unique Agent Skills names, a one-line description and instructions.',
  );
  checkMcpResourceNames(mcp);
  refuse(
    !admits(Filled, skillsBucket),
    "mcp.skillsBucket takes the name of an R2 binding of env, such as 'SKILLS'.",
  );
  const hasSkills = skills.length > 0 || skillsBucket !== undefined;
  refuse(
    skillTool !== undefined && (!hasSkills || !isToolName(skillTool) || tools.has(skillTool)),
    'A skill tool requires skills, of mcp/skills/ or of mcp.skillsBucket, and a safe name no operation uses.',
  );
};

/** Where an MCP client signs a person in: an HTTPS address, which the metadata that Nube writes names. */
const checkMcpSignIn = (server: string | undefined, { resources }: { resources?: unknown }): void => {
  refuse(
    server !== undefined && !(typeof server === 'string' && httpsIdentifier(server, true)),
    'mcp.authorizationServer takes the HTTPS address where an MCP client signs a person in, such as https://mcp.example.com.',
  );
  refuse(
    server !== undefined && resources !== undefined,
    'mcp.authorizationServer goes unread beside resources: name it in the authorizationServers of the MCP one.',
  );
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
      `MCP resource name ${name} is taken: guides and skills need names of their own, and openapi-json and openapi-yaml name the OpenAPI document.`,
    );
    taken.add(name);
  }
};
