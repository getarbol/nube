/**
 * The documents that say how to reach a service: its index, OpenAPI, protected-resource metadata (RFC 9728),
 * `llms.txt`, a page for each operation and the MCP Server Card. Each names the origin the request reached.
 */
import { isPublishedOperation, operationScopes } from '../application/manifest';
import type { AppManifest, OperationShape } from '../application/manifest';
import { standardErrors } from '../errors/errors';
import type { Failure } from '../errors/errors';
import { hasCurrentCopy } from '../http/entity-tags';
import type { NativePaths, Transports } from '../http/routes';
import { mcpAudience } from '../identity/admission';
import { protectedResourceMetadata } from '../identity/oauth';
import { refuse } from '../internal/checks';
import { sha256Hex } from '../internal/identifiers';
import { keepLatest } from '../internal/latest';
import { createOpenApi } from './openapi';
import { operationDocs } from './operation-docs';

/** Where the web app's OAuth Client ID Metadata Document is served; its URL is the client's `client_id`. */
export const CLIENT_METADATA_PATH = '/oauth/client.json';
/** The Server Card schema a card states in `$schema`. */
const SERVER_CARD_SCHEMA = 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json';
/** The media type of a Server Card. */
const SERVER_CARD_TYPE = 'application/mcp-server-card+json';
/** Where OAuth clients look for the protected-resource metadata (RFC 9728). */
export const METADATA_PATH = '/.well-known/oauth-protected-resource';

/** What the discovery documents read of an application. */
export interface DiscoveredService {
  name: string;
  title: string;
  description?: string;
  version: string;
  origin: string;
  /** A path on the origin, such as `/favicon.svg`, or an HTTPS URL. */
  icon?: string;
}

/** The web app's OAuth client: the paths its sign-in returns to. */
export interface OAuthClientOptions {
  /**
   * The paths the authorization server may send the person back to, such as `/callback`. Each is a redirect
   * URI at the origin the request reached, so production and each Worker Preview name their own.
   */
  redirectPaths: readonly string[];
}

/** Which discovery documents a handler serves besides OAuth protected-resource metadata. */
export interface DiscoveryOptions {
  /** The web app's OAuth client, published at `/oauth/client.json`; none by default. */
  oauthClient?: OAuthClientOptions;
  /** The other documents, each on where it applies. */
  discovery?: {
    /**
     * The MCP Server Card at `/mcp/server-card`, when the handler serves MCP.
     *
     * @default true
     */
    serverCard?: boolean;
    /**
     * `/llms.txt` and the pages it lists, which tell an agent how to call the API.
     *
     * @default true
     */
    llmsTxt?: boolean;
  };
}

/** The media type of an icon, by its file extension. */
const ICON_TYPES: Readonly<Record<string, string>> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  ico: 'image/x-icon',
};

/** The service's icon as MCP and the Server Card name one: its absolute URL and, when known, its type. */
export const describeIcon = (service: Pick<DiscoveredService, 'icon' | 'origin'>) => {
  if (!service.icon) {
    return undefined;
  }
  const src = new URL(service.icon, service.origin).href;
  const extension = new URL(src).pathname.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = ICON_TYPES[extension];
  return { src, ...(mimeType ? { mimeType } : {}), sizes: ['any'] };
};

/** A JSON value as `/openapi.yaml` serves it: YAML 1.2 is a superset of JSON, so indented JSON is YAML. */
export const yamlText = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

/** Whether redirect paths are a nonempty list of paths on the origin, without a query or a fragment. */
const validRedirectPaths = (paths: unknown): boolean => {
  if (!Array.isArray(paths) || paths.length === 0) {
    return false;
  }
  const everyPathValid = paths.every(
    (path) =>
      typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !/[?#\\\s]/v.test(path),
  );
  return everyPathValid;
};

/**
 * The OAuth Client ID Metadata Document of the web app. Its URL is its `client_id`, so an authorization
 * server that supports them needs no registration.
 */
const clientMetadata = (service: DiscoveredService, client: OAuthClientOptions) => ({
  client_id: `${service.origin}${CLIENT_METADATA_PATH}`,
  client_name: service.title,
  client_uri: service.origin,
  ...(service.icon ? { logo_uri: new URL(service.icon, service.origin).href } : {}),
  redirect_uris: client.redirectPaths.map((path) => `${service.origin}${path}`),
  grant_types: ['authorization_code', 'refresh_token'],
  response_types: ['code'],
  token_endpoint_auth_method: 'none',
});

/** Text cut to at most `max` characters on a word boundary. */
const clip = (text: string, max: number): string => {
  const flat = text.replaceAll(/\s+/gv, ' ').trim();
  if (flat.length <= max) {
    return flat;
  }
  const cut = flat.slice(0, max - 1);
  const clipped = cut.slice(0, Math.max(cut.lastIndexOf(' '), 1));
  return `${clipped}…`;
};

/**
 * The MCP Server Card: the server's identity and its one streamable HTTP endpoint, named by the origin's host
 * reversed and the service (`com.example.notes/notes`). It lists no tools and carries nothing private.
 */
const serverCard = (service: DiscoveredService, mcpPath: string) => {
  const icon = describeIcon(service);
  const host = new URL(service.origin).hostname.split('.').toReversed().join('.');
  const card = {
    $schema: SERVER_CARD_SCHEMA,
    name: `${host}/${service.name}`,
    version: service.version,
    title: clip(service.title, 100),
    description: clip(service.description ?? `${service.title} over MCP.`, 100),
    websiteUrl: service.origin,
    ...(icon ? { icons: [icon] } : {}),
    remotes: [{ type: 'streamable-http', url: `${service.origin}${mcpPath}` }],
  };
  return card;
};

/** A public document's text and the entity tag a digest of it gives, computed once per origin. */
interface PublicText {
  body: string;
  etag: string;
}

/** A public document: cacheable for an hour, readable from any origin, answered `304` when current. */
const publicDocument = (request: Request, { body, etag }: PublicText, type: string): Response => {
  const headers = new Headers({
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET',
    'access-control-allow-headers': 'Content-Type, If-None-Match',
    'access-control-expose-headers': 'ETag',
    'cache-control': 'public, max-age=3600',
    etag,
  });
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }
  if (hasCurrentCopy(request, etag)) {
    return new Response(null, { status: 304, headers });
  }
  headers.set('content-type', type);
  return new Response(body, { headers });
};

/** A text document of the given media type. */
const textDocument = (body: string, type: string): Response =>
  new Response(body, { headers: { 'content-type': type } });

/** Metadata readable from any origin, as OAuth clients fetch it. */
const metadataDocument = (metadata: object): Response =>
  Response.json(metadata, { headers: { 'access-control-allow-origin': '*' } });

/** Whether an operation has an HTTP route. */
const servesOverHttp = (op: OperationShape) => Boolean(op.http);
/** Whether an operation is an MCP tool. */
const isTool = (op: OperationShape) => Boolean(op.mcp);

/** What the metadata of a protected resource says besides its address. */
interface DescribedResource {
  /** Whether the resource serves an operation, whose scopes a client then asks for. */
  served: (op: OperationShape) => boolean;
  /** Where a client signs a person in, when the application says it. */
  server: string | undefined;
  /** The scopes a client asks for besides those of the operations. */
  extra?: readonly string[];
}

/** The OpenAPI document's native paths, by the format each serves. */
const OPENAPI_FORMATS: Readonly<Record<string, 'json' | 'yaml'>> = {
  '/openapi.json': 'json',
  '/openapi.yaml': 'yaml',
  '/openapi.yml': 'yaml',
};

/** How many origins' OpenAPI texts a handler keeps: production, a few Previews and a development server. */
const CONTRACT_TEXTS_KEPT = 8;

/**
 * The discovery documents of one handler, each named at the public origin a request reached: what does not
 * depend on the origin is built once on first use.
 */
export const createDiscovery = <E, C, O extends Record<string, OperationShape>>(
  manifest: AppManifest<E, C, O>,
  paths: NativePaths<E>,
  { transports, transportScopes }: { transports: Transports; transportScopes: string[] },
  options: DiscoveryOptions,
) => {
  refuse(
    options.oauthClient && !validRedirectPaths(options.oauthClient.redirectPaths),
    'oauthClient.redirectPaths lists at least one path on the origin, such as /callback, without a query or a fragment.',
  );
  const operations = Object.entries(manifest.operations);
  const mcpTransport = transports.mcp;
  const publishesOpenApi = operations.some(([, op]) => isPublishedOperation(op));
  /** The OpenAPI document's URL at an origin, which protected-resource metadata names when it publishes one. */
  const resourceDocumentation = (origin: string) =>
    publishesOpenApi ? { resource_documentation: `${origin}${paths.mount('/openapi.json')}` } : {};
  const cardPath =
    mcpTransport && options.discovery?.serverCard !== false
      ? `${mcpTransport.path === '/' ? '' : mcpTransport.path}/server-card`
      : null;
  const servesReferences = options.discovery?.llmsTxt !== false;
  let document: Record<string, unknown> | undefined;
  // Each text by its format and origin, the oldest dropped first: a Worker reached at many hosts, such as
  // through a wildcard route, keeps a bounded few.
  const texts = new Map<string, string>();
  let references: Record<string, string> | undefined;
  // Each public document's text and entity tag by its path and origin, built and digested once, the oldest
  // dropped first like the OpenAPI texts.
  const publicTexts = new Map<string, PublicText>();

  /** The public document at `path` and `origin`, as `build` writes it, with its entity tag. */
  const publicText = async (path: string, origin: string, build: () => object): Promise<PublicText> => {
    const key = `${path} ${origin}`;
    const kept = publicTexts.get(key);
    if (kept) {
      return kept;
    }
    const body = JSON.stringify(build());
    const digest = await sha256Hex(body);
    return keepLatest(publicTexts, CONTRACT_TEXTS_KEPT * 2, key, { body, etag: `"${digest.slice(0, 32)}"` });
  };

  /** The service as an origin names it: what the OAuth client and the Server Card describe. */
  const serviceAt = (origin: string): DiscoveredService => ({ ...manifest, origin });

  /** The OpenAPI document at an origin: the document built once, with the origin and base path as its server. */
  const contract = (origin: string) => {
    document ??= createOpenApi(manifest);
    const served: Record<string, unknown> = { ...document, servers: [{ url: `${origin}${paths.base}` }] };
    return served;
  };
  /** The OpenAPI document at an origin as the text one of its URLs serves. */
  const contractText = (format: 'json' | 'yaml', origin: string) => {
    const key = `${format} ${origin}`;
    const kept = texts.get(key);
    if (kept !== undefined) {
      return kept;
    }
    const text = format === 'json' ? JSON.stringify(contract(origin)) : yamlText(contract(origin));
    return keepLatest(texts, CONTRACT_TEXTS_KEPT, key, text);
  };
  /**
   * RFC 9728 metadata of one resource at an origin: where a client signs a person in, and the scopes of the
   * operations it serves, the transports' and the issuer's.
   */
  const metadata = (origin: string, resource: string, { served, server, extra = [] }: DescribedResource) => ({
    resource,
    resource_name: manifest.title,
    ...(server ? { authorization_servers: [server] } : {}),
    bearer_methods_supported: ['header'],
    scopes_supported: [
      ...new Set([
        ...operations.filter(([, op]) => served(op)).flatMap(([, op]) => operationScopes(op)),
        ...extra,
        ...(manifest.tokens.issuerScopes ?? []),
      ]),
    ],
    ...resourceDocumentation(origin),
  });

  /** A document at the origin's root that keeps its own caching: the Server Card and the OAuth client. */
  const publicAt = async (request: Request, path: string, origin: string): Promise<Response | null> => {
    if (request.method !== 'GET' && request.method !== 'OPTIONS') {
      return null;
    }
    if (path === CLIENT_METADATA_PATH && options.oauthClient) {
      const { oauthClient } = options;
      const text = await publicText(path, origin, () => clientMetadata(serviceAt(origin), oauthClient));
      return publicDocument(request, text, 'application/json');
    }
    if (mcpTransport && path === cardPath) {
      const text = await publicText(path, origin, () => serverCard(serviceAt(origin), mcpTransport.path));
      return publicDocument(request, text, SERVER_CARD_TYPE);
    }
    return null;
  };

  /** Whether a caller reaches an operation over HTTP or, with an MCP server, as a tool. */
  const isServed = (op: OperationShape) => Boolean(op.http || (op.mcp && mcpTransport));
  /**
   * What the resource at `/mcp` serves. Beside an API with a resource of its own it is the tools alone, so a
   * client never asks a person for a permission that no tool uses.
   */
  const servesAtMcp = mcpTransport && paths.restMetadata !== null ? isTool : isServed;

  /** The metadata of the protected resource (RFC 9728) `path` describes, or null when it describes none. */
  const resourceAt = (path: string, env: E, origin: string): Response | Failure | null => {
    const resource = paths.resources.get(path);
    if (resource) {
      return metadataDocument(protectedResourceMetadata(resource, env, manifest.title));
    }
    const describesRest = path === paths.restMetadata;
    const local = belowBase(path);
    if (!describesRest && local !== METADATA_PATH && local !== `${METADATA_PATH}/mcp`) {
      return null;
    }
    // A token policy with resources of its own serves those alone.
    if (manifest.tokens.resources !== undefined) {
      return standardErrors.notFound.create();
    }
    const { issuer } = manifest.tokens;
    if (describesRest) {
      const rest = metadata(origin, `${origin}${paths.base}`, { served: servesOverHttp, server: issuer });
      return metadataDocument(rest);
    }
    const tools = metadata(origin, mcpAudience(manifest.tokens, origin), {
      served: servesAtMcp,
      server: manifest.mcp?.authorizationServer ?? issuer,
      extra: transportScopes,
    });
    return metadataDocument(tools);
  };

  /** `path` below the base path: discovery answers at the origin's root and keeps its own. */
  const belowBase = (path: string): string | null =>
    path.startsWith('/.well-known/') ? path : paths.local(path);

  /** One of the Markdown references for agents, or null when `local` names none this Worker serves. */
  const referenceAt = (local: string): Response | null => {
    if (!servesReferences || !(local === '/llms.txt' || local.startsWith('/operations/'))) {
      return null;
    }
    references ??= operationDocs(manifest, paths.base);
    const page = references[local];
    if (!page) {
      return null;
    }
    const format = local.endsWith('.md') ? 'markdown' : 'plain';
    return textDocument(page, `text/${format}; charset=utf-8`);
  };

  /** The OpenAPI document in the format `local` names, or null when it names none. */
  const openApiAt = (local: string, origin: string): Response | Failure | null => {
    const format = OPENAPI_FORMATS[local];
    if (format === undefined) {
      return null;
    }
    if (!publishesOpenApi) {
      return standardErrors.notFound.create();
    }
    const type = format === 'json' ? 'application/json' : 'application/yaml; charset=utf-8';
    return textDocument(contractText(format, origin), type);
  };

  /** One of the API's GET documents by its absolute path, at the origin the request reached. */
  const documentAt = (path: string, env: E, origin: string): Response | Failure | null => {
    const resource = resourceAt(path, env, origin);
    const local = belowBase(path);
    if (resource || local === null) {
      return resource;
    }
    if (local === '/') {
      const index = Response.json({
        name: manifest.title,
        ...(publishesOpenApi ? { openapi: paths.mount('/openapi.json') } : {}),
        ...(mcpTransport ? { mcp: mcpTransport.path } : {}),
      });
      return index;
    }
    return referenceAt(local) ?? openApiAt(local, origin);
  };

  return { contract, contractText, publicAt, documentAt };
};
