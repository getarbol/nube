/**
 * `@arbol-ai/nube/mcp/oauth`: a service's connection to an external MCP server that asks for OAuth, from the
 * server's URL to a token that stays valid and is revoked on disconnect. The official client SDK does the
 * protocol: discovery (RFC 9728, RFC 8414 and OpenID Connect), client registration (RFC 7591), PKCE, the code
 * and refresh requests. This module adds what a multi-tenant server needs around it: every endpoint is HTTPS,
 * the issuer and the resource are the ones the connection was authorized for, a callback is used once, and a
 * connection can be revoked (RFC 7009). The caller gives `fetch` and the storage, which holds secrets: it
 * encrypts them, scopes them to a tenant and refuses private addresses.
 *
 * No error, and nothing this module does, carries a token, a code or an answer's body.
 */
import {
  checkResourceAllowed,
  discoverAuthorizationServerMetadata,
  discoverOAuthProtectedResourceMetadata,
  exchangeAuthorization,
  extractWWWAuthenticateParams,
  IssuerMismatchError,
  OAuthError,
  OAuthErrorCode,
  refreshAuthorization,
  registerClient,
  RegistrationRejectedError,
  selectClientAuthMethod,
  startAuthorization,
} from '@modelcontextprotocol/client';
import type {
  AuthorizationServerMetadata,
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from '@modelcontextprotocol/client';

/** Why a connection could not be authorized, refreshed or revoked. */
export type McpOAuthErrorCode =
  /** The server publishes no usable protected-resource metadata, or its authorization server none of its own. */
  | 'DISCOVERY_FAILED'
  /** The metadata, or the authorization response, names another issuer than the one it should. */
  | 'ISSUER_MISMATCH'
  /** The metadata describes another resource than the server asked, or a token is for another one. */
  | 'RESOURCE_MISMATCH'
  /** An endpoint is not HTTPS, or the authorization server does not support PKCE with S256. */
  | 'INSECURE_SERVER'
  /** The server takes neither a registered client, a client metadata document nor a new registration. */
  | 'REGISTRATION_FAILED'
  /** The callback names no authorization in progress of that initiator: unknown, used, expired or another's. */
  | 'UNKNOWN_AUTHORIZATION'
  /** The person or the authorization server refused. */
  | 'AUTHORIZATION_DENIED'
  /** No token is usable any longer: the connection has to be authorized again. */
  | 'AUTHORIZATION_REQUIRED'
  /** The authorization server did not answer, or not as OAuth says: what is stored is still good. */
  | 'SERVER_UNAVAILABLE';

/** A refusal or failure, described by its code alone. */
export class McpOAuthError extends Error {
  /** What to branch on: `AUTHORIZATION_REQUIRED` asks the person to connect again, `SERVER_UNAVAILABLE` to wait. */
  readonly code: McpOAuthErrorCode;
  /** The OAuth error code the authorization server answered, such as `access_denied`, when it is one. */
  readonly reason?: string;

  constructor(code: McpOAuthErrorCode, message: string, reason?: string) {
    super(message);
    this.name = 'McpOAuthError';
    this.code = code;
    // An error code is a short token; anything else a server sends in its place is not repeated.
    if (reason && /^[a-z0-9_.:-]{1,64}$/i.test(reason)) {
      this.reason = reason;
    }
  }
}

/** This service as one authorization server knows it. It may hold a client secret. */
export type McpOAuthClientInformation = OAuthClientInformationMixed;

/** The server, resource, issuer and client of a connection: an authorization in progress and a grant hold them. */
export interface McpOAuthConnection {
  /** The MCP server's address, as `authorize` was given it. */
  serverUrl: string;
  /** The resource the tokens are for: they are sent to no other server. */
  resource: string;
  /** The authorization server, as its metadata names itself: an answer of another one is refused. */
  issuer: string;
  /** This service as that issuer knows it, with its secret when it has one. */
  client: McpOAuthClientInformation;
  /** The scopes asked for, separated by spaces; absent when neither the caller nor the server named any. */
  scope?: string;
}

/** An authorization in progress, kept from the redirect to its callback. */
export interface McpPendingAuthorization extends McpOAuthConnection {
  /** The id its grant is stored under once it completes. */
  connection: string;
  /** Who started it, as `authorize` was told: only they complete it. */
  initiator: string;
  /** The PKCE secret that proves the callback answers this very redirect. */
  codeVerifier: string;
  /** The callback it was started with, which the exchange repeats. */
  redirectUrl: string;
  /** When the callback is no longer accepted, in Unix milliseconds. */
  expiresAt: number;
}

/** What a connection was granted: secrets, to be kept encrypted. */
export interface McpOAuthGrant extends McpOAuthConnection {
  /** What the server is called with. Ask `accessToken()` for it, which refreshes it first. */
  accessToken: string;
  /**
   * What gets the next one. Absent when the server gives none: the person then authorizes again once it expires.
   */
  refreshToken?: string;
  /** When the access token expires, in Unix milliseconds; absent when the server does not say. */
  expiresAt?: number;
}

/** Where the caller keeps clients, authorizations in progress and grants. Each holds secrets. */
export interface McpOAuthStorage {
  /** The client to use at an issuer: registered by hand, or kept by `putClient` after a registration. */
  getClient: (issuer: string) => Promise<McpOAuthClientInformation | undefined>;
  /** Keeps the client a registration made, for every later connection at that issuer. */
  putClient: (issuer: string, client: McpOAuthClientInformation) => Promise<void>;
  /** Keeps an authorization until its callback, by the `state` the callback brings. */
  putPending: (state: string, pending: McpPendingAuthorization) => Promise<void>;
  /** Answers the authorization `state` names and deletes it in the same step, so a callback is used once. */
  takePending: (state: string) => Promise<McpPendingAuthorization | undefined>;
  /** The grant of a connection, or undefined when nobody authorized it. */
  getGrant: (connection: string) => Promise<McpOAuthGrant | undefined>;
  /** Replaces the grant of a connection. A refresh token is often good once, so what this loses is lost. */
  putGrant: (connection: string, grant: McpOAuthGrant) => Promise<void>;
  /** Forgets the grant of a connection. */
  deleteGrant: (connection: string) => Promise<void>;
  /** Runs the refreshes and the disconnection of one connection one at a time, wherever they start. */
  exclusive: <T>(connection: string, refresh: () => Promise<T>) => Promise<T>;
}

/** What the OAuth client of a service is made of. */
export interface McpOAuthOptions {
  /** Sends every request: the caller's, which limits where a server's metadata may lead it. */
  fetch: (input: string | URL, init?: RequestInit) => Promise<Response>;
  /** Where they are kept: encrypt what it is given. */
  storage: McpOAuthStorage;
  /** The service's callback, one HTTPS URL, which hands its query to `complete`. */
  redirectUrl: string;
  /** How the service describes itself when it registers: its name and links. */
  clientMetadata: Omit<OAuthClientMetadata, 'redirect_uris'>;
  /**
   * The HTTPS URL of the service's client metadata document, which is its client id at the authorization
   * servers that read one: no registration is made there.
   */
  clientMetadataUrl?: string;
}

/** An MCP server's resource and the authorization server that grants it, both checked. */
export interface McpAuthorizationServer {
  /** The address `discover` was asked about. */
  serverUrl: string;
  /** What its tokens are for, as its metadata names it. */
  resource: string;
  /** The authorization server chosen among those the resource names. */
  issuer: string;
  /** The endpoints and abilities it publishes. */
  metadata: AuthorizationServerMetadata;
  /** The scopes to ask for: those the challenge names, or else those the resource publishes. */
  scope?: string;
}

/** What `authorize` is asked for. */
export interface McpAuthorizeRequest {
  /** The caller's own id for the connection, which its grant is stored under. */
  connection: string;
  /**
   * What ties the callback to the person who starts the authorization, so nobody else's account is connected in
   * their name: their verified actor id when an API call completes it, or a random value kept in an `HttpOnly`
   * cookie of the browser that is redirected.
   */
  initiator: string;
  /** The MCP server's HTTPS address, the one its requests are sent to. */
  serverUrl: string;
  /** The `401` or `403` the server answered, whose challenge names its metadata and the scopes to ask for. */
  challenge?: Response;
  /** The scopes to ask for, instead of those the server names. */
  scope?: string;
  /** One of the resource's authorization servers. Without it, the first one the resource names. */
  issuer?: string;
}

/** The OAuth client of a service, for its connections to external MCP servers. */
export interface McpOAuth {
  /** Finds and checks the resource and the authorization server of an MCP server. */
  discover: (
    request: Pick<McpAuthorizeRequest, 'serverUrl' | 'challenge' | 'scope' | 'issuer'>
  ) => Promise<McpAuthorizationServer>;
  /** Starts an authorization: the URL to send the person to. It is accepted back for ten minutes. */
  authorize: (request: McpAuthorizeRequest) => Promise<{
    /** Where to send the person's browser. */
    authorizationUrl: string;
    /** The one in that URL, by which the callback finds this authorization. */
    state: string;
  }>;
  /**
   * Finishes one from its callback's query: exchanges the code and stores the grant. `initiator` is the value
   * `authorize` took, read again from whoever brings the callback; another one's is refused.
   */
  complete: (
    callback: URLSearchParams,
    initiator: string
  ) => Promise<{
    /** The id `authorize` was given. */
    connection: string;
    /** What was granted, already stored. */
    grant: McpOAuthGrant;
  }>;
  /**
   * The access token of a connection for one request to `serverUrl`, refreshed when it is about to expire.
   * `AUTHORIZATION_REQUIRED` means a person has to authorize it again.
   */
  accessToken: (connection: string, serverUrl: string) => Promise<string>;
  /** Refreshes a connection whose token the server refused before it expired: `refused` is that token. */
  refresh: (connection: string, refused: string) => Promise<string>;
  /**
   * Disconnects: revokes the tokens at the authorization server, when it takes revocations, and deletes the
   * grant either way.
   */
  revoke: (connection: string) => Promise<{
    /** Whether the authorization server accepted it. With `false`, the tokens may still work there until they expire. */
    revoked: boolean;
  }>;
}

/** How long a callback is accepted. */
const PENDING_MS = 10 * 60_000;
/** How long before it expires a token is refreshed. */
const REFRESH_AHEAD_MS = 60_000;

/** `value` as an HTTPS URL without credentials or fragment, or the refusal `code`. */
const secureUrl = (address: string | URL, what: string): URL => {
  const url = URL.parse(String(address));
  if (url?.protocol !== 'https:' || url.username || url.password || url.hash) {
    throw new McpOAuthError('INSECURE_SERVER', `${what} must be an HTTPS URL without credentials`);
  }
  return url;
};

/**
 * What an SDK step answers, or its failure as one of this module's, coded by `codeFor` (`DISCOVERY_FAILED` by
 * default), without the SDK's message, which may repeat an answer's body.
 */
const attempt = async <T>(
  step: Promise<T>,
  message: string,
  codeFor: (error: unknown) => McpOAuthErrorCode = () => 'DISCOVERY_FAILED'
): Promise<T> => {
  try {
    return await step;
  } catch (error) {
    if (error instanceof McpOAuthError) {
      throw error;
    }
    if (error instanceof IssuerMismatchError) {
      throw new McpOAuthError('ISSUER_MISMATCH', 'The authorization server names another issuer');
    }
    const serverCode = error instanceof OAuthError ? error.code : undefined;
    throw new McpOAuthError(codeFor(error), message, serverCode);
  }
};

/** The codes by which a token endpoint says that the grant or the client is no longer good. */
const ENDED_GRANT: ReadonlySet<string> = new Set([
  OAuthErrorCode.InvalidGrant,
  OAuthErrorCode.InvalidClient,
  OAuthErrorCode.UnauthorizedClient,
]);

/** `code` for a token endpoint's answer that the grant ended, and `SERVER_UNAVAILABLE` for any other failure. */
const whenEnded =
  (code: McpOAuthErrorCode) =>
  (error: unknown): McpOAuthErrorCode =>
    error instanceof OAuthError && ENDED_GRANT.has(error.code) ? code : 'SERVER_UNAVAILABLE';

/** Refuses endpoints that are not HTTPS, and a server that does not say it checks PKCE with S256. */
const checkMetadata = (metadata: AuthorizationServerMetadata): void => {
  const endpoints = {
    'The authorization endpoint': metadata.authorization_endpoint,
    'The token endpoint': metadata.token_endpoint,
    'The registration endpoint': metadata.registration_endpoint,
    'The revocation endpoint': revocationEndpoint(metadata),
  };
  for (const [what, endpoint] of Object.entries(endpoints)) {
    if (endpoint !== undefined) {
      secureUrl(endpoint, what);
    }
  }
  if (!metadata.code_challenge_methods_supported?.includes('S256')) {
    throw new McpOAuthError('INSECURE_SERVER', 'The authorization server does not support PKCE with S256');
  }
};

/** Where a server takes revocations (RFC 8414 names it, OpenID Connect documents carry it too). */
const revocationEndpoint = (metadata: AuthorizationServerMetadata): string | undefined => {
  const endpoint = (metadata as { revocation_endpoint?: unknown }).revocation_endpoint;
  return typeof endpoint === 'string' ? endpoint : undefined;
};

/** Whether a client's registration still holds: a secret may expire. */
const usable = (client: McpOAuthClientInformation): boolean => {
  const expiry = 'client_secret_expires_at' in client ? client.client_secret_expires_at : undefined;
  return !expiry || expiry * 1000 > Date.now();
};

/** The grant a token answer makes, with what the previous one had that this one leaves out. */
const grantOf = (base: McpOAuthConnection, tokens: OAuthTokens): McpOAuthGrant => {
  if (tokens.token_type.toLowerCase() !== 'bearer') {
    throw new McpOAuthError('SERVER_UNAVAILABLE', 'The authorization server issued a token of another type');
  }
  const { serverUrl, resource, issuer, client } = base;
  const scope = tokens.scope ?? base.scope;
  const grant: McpOAuthGrant = {
    serverUrl,
    resource,
    issuer,
    client,
    accessToken: tokens.access_token,
    ...(tokens.refresh_token ? { refreshToken: tokens.refresh_token } : {}),
    ...(scope ? { scope } : {}),
    ...(tokens.expires_in === undefined ? {} : { expiresAt: Date.now() + tokens.expires_in * 1000 }),
  };
  return grant;
};

/** A client's credentials on a request the SDK does not make, as RFC 6749 section 2.3 sends them. */
const authenticate = (
  client: McpOAuthClientInformation,
  methods: string[],
  headers: Headers,
  body: URLSearchParams
): void => {
  const method = selectClientAuthMethod(client, methods);
  if (method === 'client_secret_basic' && client.client_secret) {
    const encoded = [client.client_id, client.client_secret].map((part) =>
      new URLSearchParams({ part }).toString().slice('part='.length)
    );
    headers.set('authorization', `Basic ${btoa(encoded.join(':'))}`);
    return;
  }
  body.set('client_id', client.client_id);
  if (method === 'client_secret_post' && client.client_secret) {
    body.set('client_secret', client.client_secret);
  }
};

/**
 * The OAuth client a service connects to external MCP servers with: it finds who authorizes each server, sends the
 * person there, and renews what they allowed.
 *
 * @see [docs/guides/mcp.md](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#connect-to-external-mcp-servers)
 * @example
 * const oauth = createMcpOAuth({ fetch, storage, redirectUrl, clientMetadata: { client_name: 'Notebook' } });
 * // In a route of the person who connects the server, which then sends their browser there:
 * const { authorizationUrl } = await oauth.authorize({ connection, serverUrl, initiator: principal.actorId });
 * // In the route that receives the redirect's query, called with that same person's token:
 * await oauth.complete(callback, principal.actorId);
 * // Before each request to that server:
 * const token = await oauth.accessToken(connection, serverUrl);
 */
export const createMcpOAuth = (options: McpOAuthOptions): McpOAuth => {
  const { fetch: fetchFn, storage, clientMetadata, clientMetadataUrl } = options;
  const redirectUrl = secureUrl(options.redirectUrl, 'The redirect URL').href;
  if (clientMetadataUrl !== undefined) {
    secureUrl(clientMetadataUrl, 'The client metadata document');
  }

  /** The issuer's metadata, whose `issuer` the SDK requires to be the one asked. */
  const authorizationServer = async (issuer: string): Promise<AuthorizationServerMetadata> => {
    secureUrl(issuer, 'The issuer');
    const metadata = await attempt(
      discoverAuthorizationServerMetadata(issuer, { fetchFn }),
      'The authorization server publishes no metadata'
    );
    if (!metadata) {
      throw new McpOAuthError('DISCOVERY_FAILED', 'The authorization server publishes no metadata');
    }
    checkMetadata(metadata);
    return metadata;
  };

  const discover = async ({
    serverUrl,
    challenge,
    scope,
    issuer: chosen,
  }: Parameters<McpOAuth['discover']>[0]): Promise<McpAuthorizationServer> => {
    const server = secureUrl(serverUrl, 'The MCP server');
    const challenged = challenge ? extractWWWAuthenticateParams(challenge) : {};
    const { resourceMetadataUrl } = challenged;
    if (resourceMetadataUrl) {
      secureUrl(resourceMetadataUrl, 'The resource metadata');
    }
    const metadataOptions = resourceMetadataUrl ? { resourceMetadataUrl } : {};
    const published = await attempt(
      discoverOAuthProtectedResourceMetadata(server, metadataOptions, fetchFn),
      'The MCP server publishes no protected-resource metadata'
    );
    const { resource } = published;
    if (!checkResourceAllowed({ requestedResource: server, configuredResource: resource })) {
      throw new McpOAuthError('RESOURCE_MISMATCH', 'The metadata describes another resource');
    }
    const issuers = published.authorization_servers ?? [];
    const issuer = chosen ?? issuers[0];
    if (!issuer || !issuers.includes(issuer)) {
      throw new McpOAuthError('DISCOVERY_FAILED', 'The resource names no such authorization server');
    }
    const metadata = await authorizationServer(issuer);
    const asked = scope ?? challenged.scope ?? published.scopes_supported?.join(' ');
    return { serverUrl: server.href, resource, issuer, metadata, ...(asked ? { scope: asked } : {}) };
  };

  /** The client to use at an issuer: the one kept, the service's metadata document, or a new registration. */
  const clientFor = async (
    issuer: string,
    metadata: AuthorizationServerMetadata,
    scope: string | undefined
  ): Promise<McpOAuthClientInformation> => {
    const kept = await storage.getClient(issuer);
    if (kept && usable(kept)) {
      return kept;
    }
    if (metadata.client_id_metadata_document_supported && clientMetadataUrl) {
      return { client_id: clientMetadataUrl };
    }
    if (!metadata.registration_endpoint) {
      throw new McpOAuthError('REGISTRATION_FAILED', 'The authorization server takes no registrations');
    }
    const registration = registerClient(issuer, {
      metadata,
      clientMetadata: {
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        ...clientMetadata,
        redirect_uris: [redirectUrl],
      },
      ...(scope ? { scope } : {}),
      fetchFn,
    });
    const registered = await attempt(
      registration,
      'The authorization server did not register this service',
      (error) => (error instanceof RegistrationRejectedError ? 'REGISTRATION_FAILED' : 'SERVER_UNAVAILABLE')
    );
    await storage.putClient(issuer, registered);
    return registered;
  };

  const authorize = async (request: McpAuthorizeRequest) => {
    if (!request.initiator) {
      throw new TypeError('authorize needs the initiator that complete will check.');
    }
    const { serverUrl, resource, issuer, metadata, scope } = await discover(request);
    // A server that can issue refresh tokens for offline access only does so when asked.
    const offline = metadata.scopes_supported?.includes('offline_access') ? ['offline_access'] : [];
    const asked = [...new Set([...(scope?.split(' ') ?? []), ...offline])].filter(Boolean).join(' ');
    const client = await clientFor(issuer, metadata, asked || undefined);
    const state = crypto.randomUUID() + crypto.randomUUID();
    const authorization = startAuthorization(issuer, {
      metadata,
      clientInformation: client,
      redirectUrl,
      state,
      resource,
      ...(asked ? { scope: asked } : {}),
    });
    const started = await attempt(authorization, 'The authorization server does not support this flow');
    await storage.putPending(state, {
      connection: request.connection,
      initiator: request.initiator,
      serverUrl,
      resource,
      issuer,
      client,
      codeVerifier: started.codeVerifier,
      redirectUrl,
      ...(asked ? { scope: asked } : {}),
      expiresAt: Date.now() + PENDING_MS,
    });
    return { authorizationUrl: started.authorizationUrl.href, state };
  };

  const complete = async (answer: URLSearchParams, initiator: string) => {
    const state = answer.get('state');
    const pending = state ? await storage.takePending(state) : undefined;
    if (!pending || pending.expiresAt <= Date.now() || pending.initiator !== initiator) {
      throw new McpOAuthError('UNKNOWN_AUTHORIZATION', 'No authorization in progress has this state');
    }
    const iss = answer.get('iss') ?? undefined;
    if (iss !== undefined && iss !== pending.issuer) {
      throw new McpOAuthError('ISSUER_MISMATCH', 'The authorization response names another issuer');
    }
    const code = answer.get('code');
    if (!code) {
      throw new McpOAuthError(
        'AUTHORIZATION_DENIED',
        'The authorization was refused',
        answer.get('error') ?? undefined
      );
    }
    const { serverUrl, resource, issuer, client, scope } = pending;
    const metadata = await authorizationServer(issuer);
    // The SDK checks `iss` again, and requires it of a server that says it sends it.
    const exchange = exchangeAuthorization(issuer, {
      metadata,
      clientInformation: client,
      authorizationCode: code,
      ...(iss === undefined ? {} : { iss }),
      codeVerifier: pending.codeVerifier,
      redirectUri: pending.redirectUrl,
      resource,
      fetchFn,
    });
    const tokens = await attempt(
      exchange,
      'The authorization server did not exchange the code',
      whenEnded('AUTHORIZATION_DENIED')
    );
    const base = { serverUrl, resource, issuer, client, ...(scope ? { scope } : {}) };
    const grant = grantOf(base, tokens);
    await storage.putGrant(pending.connection, grant);
    return { connection: pending.connection, grant };
  };

  /** The connection's grant, or the refusal that asks for a new authorization. */
  const grantFor = async (connection: string): Promise<McpOAuthGrant> => {
    const grant = await storage.getGrant(connection);
    if (!grant) {
      throw new McpOAuthError('AUTHORIZATION_REQUIRED', 'The connection is not authorized');
    }
    return grant;
  };

  /** Refreshes the connection once, unless another call already replaced the token `stale`. */
  const renew = async (connection: string, stale: string): Promise<string> =>
    await storage.exclusive(connection, async () => {
      const grant = await grantFor(connection);
      if (grant.accessToken !== stale) {
        return grant.accessToken;
      }
      if (!grant.refreshToken) {
        throw new McpOAuthError('AUTHORIZATION_REQUIRED', 'The connection has no refresh token');
      }
      const metadata = await authorizationServer(grant.issuer);
      const refresh = refreshAuthorization(grant.issuer, {
        metadata,
        clientInformation: grant.client,
        refreshToken: grant.refreshToken,
        resource: grant.resource,
        fetchFn,
      });
      const tokens = await attempt(
        refresh,
        'The authorization server did not refresh the connection',
        whenEnded('AUTHORIZATION_REQUIRED')
      );
      const renewed = grantOf(grant, tokens);
      await storage.putGrant(connection, renewed);
      return renewed.accessToken;
    });

  const accessToken = async (connection: string, serverUrl: string): Promise<string> => {
    const grant = await grantFor(connection);
    const requestedResource = secureUrl(serverUrl, 'The MCP server');
    // A connection edited to another server never sends it the first one's token.
    if (!checkResourceAllowed({ requestedResource, configuredResource: grant.resource })) {
      throw new McpOAuthError('RESOURCE_MISMATCH', 'The connection is authorized for another server');
    }
    const fresh = grant.expiresAt === undefined || grant.expiresAt - REFRESH_AHEAD_MS > Date.now();
    if (fresh) {
      return grant.accessToken;
    }
    return await renew(connection, grant.accessToken);
  };

  /** Whether the authorization server took the revocation of one of a grant's tokens (RFC 7009), if it has it. */
  const revokeToken = async (
    grant: McpOAuthGrant,
    metadata: AuthorizationServerMetadata,
    endpoint: string,
    hint: 'access_token' | 'refresh_token'
  ): Promise<boolean> => {
    const token = hint === 'access_token' ? grant.accessToken : grant.refreshToken || undefined;
    if (token === undefined) {
      return true;
    }
    const headers = new Headers({ 'content-type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams({ token, token_type_hint: hint });
    const own = (metadata as { revocation_endpoint_auth_methods_supported?: string[] })
      .revocation_endpoint_auth_methods_supported;
    authenticate(grant.client, own ?? metadata.token_endpoint_auth_methods_supported ?? [], headers, body);
    // A redirect is not followed: the token goes to the endpoint the metadata names, or nowhere.
    const answer = await fetchFn(endpoint, { method: 'POST', headers, body, redirect: 'manual' });
    await answer.body?.cancel();
    return answer.ok;
  };

  const revoke = async (connection: string): Promise<{ revoked: boolean }> => {
    // Deleted first: whatever the authorization server answers, the service keeps no token. It waits for a
    // refresh in progress, which would otherwise store the connection's grant again after this.
    const grant = await storage.exclusive(connection, async () => {
      const held = await storage.getGrant(connection);
      await storage.deleteGrant(connection);
      return held;
    });
    if (!grant) {
      return { revoked: false };
    }
    try {
      const metadata = await authorizationServer(grant.issuer);
      const endpoint = revocationEndpoint(metadata);
      if (!endpoint) {
        return { revoked: false };
      }
      // The refresh token first: many servers end the whole grant with it.
      const refreshRevoked = await revokeToken(grant, metadata, endpoint, 'refresh_token');
      const accessRevoked = await revokeToken(grant, metadata, endpoint, 'access_token');
      return { revoked: refreshRevoked && accessRevoked };
    } catch {
      return { revoked: false };
    }
  };

  return { discover, authorize, complete, accessToken, refresh: renew, revoke };
};
