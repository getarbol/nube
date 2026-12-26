/**
 * Who calls: reads the bearer token of a request, has it checked by the issuer's keys, by a client-credentials issuer or
 * by the project's `defineAuth`, and admits the caller with the scopes the request needs, or says why not.
 */
import type { OperationName } from '../application/manifest';
import { standardErrors } from '../errors/errors';
import type { Failure } from '../errors/errors';
import { err, ok } from '../errors/result';
import type { Result } from '../errors/result';
import { LOOPBACK_HOSTS, publicOrigin } from '../http/origin';
import { isRecord, refuse } from '../internal/checks';
import { reportUnexpected } from '../observability/telemetry';
import type { BackgroundContext } from '../observability/telemetry';
import { refuseMismatch } from '../schemas/issues';
import { checkAccessToken, isJwtShaped, namesIssuer, principalOf } from './access-tokens';
import type { AccessTokenPolicy } from './access-tokens';
import { httpsIdentifier, isScopeToken } from './oauth';
import type { OAuthResource } from './oauth';
import { Refused, TokenPrincipal, isRefused, takesCredential } from './principal';
import type { Admitted, Claims, Credential, Principal } from './principal';
import { matchesScopes, sharedGrants } from './scopes';
import type { ScopeMatch } from './scopes';

export type { Principal, TokenPrincipal } from './principal';
/** What a project's `principal` and `apiKey` see beside the credential: the request it came with. */
export interface TokenResolutionContext<E = unknown> {
  /** The request's environment bindings, as scoped by `aroundOperation` when it wraps the operation. */
  readonly env: E;
  /** The incoming request being admitted. */
  readonly request: Request;
  /** Where the request arrived: `mcp` at a transport's path, such as `/mcp`, else `http`. */
  readonly surface: 'http' | 'mcp';
  /**
   * The operation an HTTP request reaches, by its own name, at a former address of its route too, such as `createNote`; a
   * transport's messages name theirs. A rule about one operation compares this, never `request.url`: a path may be written
   * in several ways.
   */
  readonly operation?: OperationName;
  /**
   * Every scope the application declares (its operations' scopes and conditional scopes, and each transport's
   * scope), for an `apiKey` or `principal` that maps its own grants onto them. They are what the application can grant, never
   * what the caller holds.
   */
  readonly applicationScopes: readonly string[];
  /** Keeps work running after the response, such as the Worker's `ExecutionContext`. */
  readonly background?: BackgroundContext;
}
/** What `accessToken` and `apiKey` see beside the credential: the request, and what the configuration expects of its tokens. */
export interface AccessTokenContext<E = unknown> extends TokenResolutionContext<E> {
  /**
   * The check Nube makes itself without an `accessToken`, `verifyAccessToken(token, context.expected)`: the issuer of
   * `tokens` and the resources this request's token may name, which the service that knows an opaque token answers of it
   * (RFC 7662). Undefined when the configuration names no issuer.
   */
  readonly expected:
    | (AccessTokenPolicy & {
        /** The resources the token may be for: its `aud` names one of them, or another service got it. */
        audience: readonly string[];
      })
    | undefined;
}
/** The token a developer uses while `vp dev` runs, instead of one the issuer signed. */
export interface TokenDevelopment {
  /**
   * The env binding that holds the token, such as `DEVELOPMENT_TOKEN` set in `.dev.vars`, which Nube
   * declares in development alone; at least 32 characters, or it never matches.
   */
  binding: string;
  /**
   * The organization the developer acts in, by letters, digits, `_` and `-`.
   *
   * @default 'local-development'
   */
  organizationId?: string;
}
/** An organization the development caller may act in. */
const LOCAL_ORGANIZATION = /^[a-zA-Z0-9_-]+$/;

/** Explicitly trusted service clients from a separate client-credentials issuer. */
export interface MachineTokenPolicy {
  /**
   * The `iss` of its tokens. It is another one than `tokens.issuer`, so no person's token is ever read as a
   * machine's.
   */
  issuer: string;
  /** Where the issuer publishes its signing keys, when its metadata does not name it. */
  jwksUri?: string;
  /** What `aud` names in the tokens it issues for this service. */
  audience: string;
  /** Each allowed application and the single organization it acts for. */
  clients: readonly {
    /** The `client_id` of the application, which its tokens carry. A client this list lacks is refused. */
    clientId: string;
    /** The organization every call of the client acts in, whatever its token says. */
    organizationId: string;
  }[];
}

/**
 * How an application admits bearer tokens. Any other token is an opaque credential, such as an API key, which
 * `apiKey` checks.
 */
export interface TokenPolicy<E = unknown> {
  /**
   * The resource MCP clients request tokens for, which a token's `aud` names, when it is not the default
   * `<request origin>/mcp`: the origin the request reached, so production and each Worker Preview are resources
   * of their own. State it only to pin MCP to one URL, such as a proxy's that clients reach in its place.
   */
  audience?: string;
  /** The authorization server that issues the access tokens, exactly as their `iss` claim names it. */
  issuer?: string;
  /** Where the issuer publishes its signing keys, when its metadata does not name it. */
  jwksUri?: string;
  /** The issuer's authorization endpoint, as the OpenAPI document states it; `<issuer>/authorize` by default. */
  authorizationUrl?: string;
  /** The issuer's token endpoint, as the OpenAPI document states it; `<issuer>/token` by default. */
  tokenUrl?: string;
  /** Only for scoped HTTP operations that explicitly include the service actor kind. */
  machine?: MachineTokenPolicy;
  /** The token `vp dev` admits in place of a signed one. The generated Worker carries it in development alone. */
  development?: TokenDevelopment;
  /**
   * Reads the caller from the claims of a token the issuer signed, in place of `principalOf`, for an issuer
   * that names its organization, scopes or client in claims of its own; `null` refuses the token, and
   * `{ refused: 'tenant' }` says why in the log.
   */
  principal?: (
    claims: Claims,
    context: TokenResolutionContext<E>
  ) => TokenPrincipal | Refused | null | Promise<TokenPrincipal | Refused | null>;
  /**
   * Verifies a JWT in place of Nube's own check against `issuer`, for a provider whose tokens come from several issuers
   * or that must be asked about each one: it answers the caller, with `claims` its handlers read, or `null` for a token
   * it refuses, or `{ refused: 'azp' }` to say why in the log. It owns the whole check: signature, issuer, audience, expiry
   * and what the caller may do. A throw answers `UPSTREAM_UNAVAILABLE`, as for `apiKey`. It replaces `principal` and
   * `machine`.
   */
  accessToken?: (
    token: string,
    context: AccessTokenContext<E>
  ) => Admitted | Refused | null | Promise<Admitted | Refused | null>;
  /**
   * Checks a bearer credential that is not a JWT, such as an API key or an opaque machine token, with the
   * service that issued it: it answers the caller, with `claims` its handlers read, or `null` for a key it
   * does not know, which answers `UNAUTHORIZED`, or `{ refused: 'revoked' }` to say why in the log. A throw means
   * that service did not answer, which answers `UPSTREAM_UNAVAILABLE`, never `UNAUTHORIZED`. Without it, an opaque
   * credential is refused. A JWT never reaches it: the issuer verifies those.
   */
  apiKey?: (
    key: string,
    context: AccessTokenContext<E>
  ) => Admitted | Refused | null | Promise<Admitted | Refused | null>;
  /**
   * Scopes of the issuer's own that a client asks for beside the operations', such as the one that puts the organization in
   * its token. The metadata and the challenges name them. No caller needs to hold one: that is what an operation's scopes say.
   */
  issuerScopes?: readonly string[];
  /**
   * Refuses, by throwing, scopes that who grants them could not tell apart. `nube check` and the build call it with every
   * scope the operations declare, before any request.
   */
  checkScopes?: (applicationScopes: readonly string[]) => void;
  /**
   * The protected-resource metadata URL a 401 challenge names, `WWW-Authenticate: Bearer
   * resource_metadata="…"`, when it is not the default document below the base path: a URL, a function of the
   * request that answers one, or `null` for a plain `Bearer` challenge. Set it when the API and its OAuth
   * resource have different origins or paths, and whenever `resources` lists any.
   */
  resourceMetadataUrl?: string | null | ((context: TokenResolutionContext<E>) => string | null);
  /** Optional WWW-Authenticate value for a 401 or 403 refusal, including a missing-scope failure. */
  challenge?: (failure: Failure, context: TokenResolutionContext<E>) => string | null;
  /**
   * Protected-resource metadata documents (RFC 9728) to serve instead of the default one, by absolute path at
   * or below `/.well-known/oauth-protected-resource`, one per resource.
   */
  resources?: Readonly<Record<string, OAuthResource<E>>>;
}
/** Whether a value is text with something in it. */
const isFilled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** Whether a value is an HTTPS URL; an `issuer` has neither a query nor a fragment. */
const isHttpsUrl = (value: unknown, issuer = false): boolean =>
  typeof value === 'string' && httpsIdentifier(value, issuer);

/** Refuses a machine policy without an issuer of its own, an audience or a binding for each client. */
const checkMachinePolicy = (machine: MachineTokenPolicy, issuer: string | undefined): void => {
  refuse(
    !machine ||
      !isHttpsUrl(machine.issuer, true) ||
      machine.issuer === issuer ||
      (machine.jwksUri !== undefined && !isHttpsUrl(machine.jwksUri)),
    'tokens.machine needs its own HTTPS issuer and an optional HTTPS jwksUri.'
  );
  const clients: readonly Partial<MachineTokenPolicy['clients'][number]>[] = Array.isArray(machine.clients)
    ? machine.clients
    : [];
  refuse(
    !isFilled(machine.audience) ||
      !clients.length ||
      !clients.every((client) => isFilled(client?.clientId) && isFilled(client.organizationId)) ||
      new Set(clients.map((client) => client.clientId)).size !== clients.length,
    'tokens.machine requires an audience and a unique organization binding for each client.'
  );
};

/**
 * Refuses, with a TypeError, a token policy an application could never serve: no audience, an issuer or key
 * set address that is no HTTPS URL, or a malformed development token.
 */
export const checkTokenPolicy = (policy: TokenPolicy<never>): void => {
  const { audience, issuer, jwksUri, development, machine, issuerScopes = [] } = policy;
  if (machine !== undefined) {
    checkMachinePolicy(machine, issuer);
  }
  refuse(
    policy.apiKey !== undefined && typeof policy.apiKey !== 'function',
    'tokens.apiKey is a function of the key that answers the caller or null.'
  );
  refuse(
    policy.accessToken && (policy.principal || machine),
    'accessToken answers who calls by itself: leave out principal and tokens.machine.'
  );
  refuse(
    !Array.isArray(issuerScopes) || !issuerScopes.every(isScopeToken),
    'issuerScopes lists scopes of who issues the tokens, such as profile, each one without spaces or quotes.'
  );
  // A resource should not name it: a refresh token is between the client and the issuer
  // (modelcontextprotocol.io/specification/2026-07-28/basic/authorization, read 2026-12-25).
  refuse(
    issuerScopes.includes('offline_access'),
    'issuerScopes takes no offline_access: a client asks for it by itself, when the issuer offers it.'
  );
  refuse(
    issuerScopes.length && !issuer && !policy.resources,
    `No client knows whom to ask for ${issuerScopes.join(', ')}, of issuerScopes: state tokens.issuer in nube.config.ts.`
  );
  refuse(
    audience !== undefined && !isHttpsUrl(audience),
    'tokens.audience, when stated, is the HTTPS URL MCP clients reach, without credentials or a fragment; omit it to use <request origin>/mcp.'
  );
  refuse(
    issuer !== undefined && !isHttpsUrl(issuer, true),
    'tokens.issuer is an HTTPS URL without a query or a fragment, as the iss claim names it.'
  );
  for (const [name, url] of Object.entries({
    jwksUri,
    authorizationUrl: policy.authorizationUrl,
    tokenUrl: policy.tokenUrl,
  })) {
    refuse(url !== undefined && !isHttpsUrl(url), `tokens.${name} is an HTTPS URL.`);
  }
  refuse(
    development && !isFilled(development.binding),
    'tokens.development.binding names the env binding that holds the development token, such as DEVELOPMENT_TOKEN.'
  );
  refuse(
    development?.organizationId !== undefined && !LOCAL_ORGANIZATION.test(development.organizationId),
    'tokens.development.organizationId is an id of letters, digits, _ and -.'
  );
};

/** Encodes a token as UTF-8 for its digest. */
const encoder = new TextEncoder();

/** Whether a token is the development token, presented to a local host. */
const isDevelopmentToken = async (
  development: TokenDevelopment,
  token: string,
  request: Request,
  env: unknown
): Promise<boolean> => {
  const expected = isRecord(env) ? env[development.binding] : undefined;
  if (
    typeof expected !== 'string' ||
    expected.length < 32 ||
    !LOOPBACK_HOSTS.has(new URL(request.url).hostname)
  ) {
    return false;
  }
  // Both values hashed to one length, then compared in constant time, as Cloudflare recommends
  // (developers.cloudflare.com/workers/best-practices/): the token's length leaks nothing either.
  const [tokenDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(token)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  // Workers' non-standard extension of Web Crypto (developers.cloudflare.com/workers/runtime-apis/web-crypto/).
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBuffer, b: ArrayBuffer) => boolean;
  };
  if (subtle.timingSafeEqual) {
    return subtle.timingSafeEqual(tokenDigest, expectedDigest);
  }
  // Node, where a project's tests run, has no timingSafeEqual on Web Crypto; two digests compared there
  // reveal nothing about the token.
  const matches = new Uint8Array(tokenDigest).every(
    (byte, index) => byte === new Uint8Array(expectedDigest)[index]
  );
  return matches;
};
/** The longest token admission reads; a longer one is refused unread. */
const MAX_TOKEN_LENGTH = 16_384;
/** The bearer token of a request's `Authorization` header, `Bearer <token>` in any case of the scheme. */
const bearerToken = (request: Request): string | undefined =>
  /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];

/** The token a request presents, unless it is longer than any that is read. */
export const presentedToken = (request: Request) => {
  const token = bearerToken(request);
  return token && token.length <= MAX_TOKEN_LENGTH ? token : undefined;
};

/** Why each credential was refused: for the log alone, since whoever presents one learns only its code. */
const refusals = new WeakMap<Failure, string>();

/**
 * Refuses a credential that names no caller: `missing` for none, `opaque` for one that is no JWT where the application has
 * no `apiKey`, `caller` when it names nobody, and otherwise what its token fails or what the project's own check says.
 */
const refused = (reason: string): Result<never, Failure> => {
  const failure = standardErrors.unauthorized.create();
  refusals.set(failure, reason);
  return err(failure);
};

/**
 * Forbids a request to a caller it knows: `scope` when a scope is missing, and `credential` when the operation takes others,
 * which no scope changes.
 */
export const forbiddenFor = (reason: 'scope' | 'credential'): Failure => {
  const failure = standardErrors.forbidden.create();
  refusals.set(failure, reason);
  return failure;
};

/**
 * Why admission refused a credential, or undefined for a failure of something else. For a missing `scope`, a challenge
 * may name the scopes that would admit the request.
 */
export const refusalReason = (failure: Failure): string | undefined => refusals.get(failure);

/** The callers admitted with a JWT the issuer signed, whose token another service can verify again. */
const issuerTokens = new WeakSet<Admitted>();

/**
 * Whether a caller was admitted with a token the issuer signed: only that token may be forwarded to another
 * service as the caller's. An API key, whatever claims `apiKey` answered with, is never forwarded.
 */
export const isIssuerToken = (admitted: Admitted): boolean => issuerTokens.has(admitted);

/**
 * Admits the caller the application's own `apiKey` or `accessToken` answers: `null`, a refusal and an answer that is not
 * strictly a caller refuse the credential, and a throw answers `UPSTREAM_UNAVAILABLE`, since whoever knows the credential
 * did not answer. The error is logged, so a mistake in the verifier never looks like an outage. The claims it returns
 * reach handlers as a token's do.
 */
const admitAnswered = async (
  answer: () => unknown,
  admit: (outcome: unknown, claims?: Claims) => Result<Admitted, Failure>
): Promise<Result<Admitted, Failure>> => {
  let answered: unknown;
  try {
    answered = await answer();
  } catch (error) {
    reportUnexpected(error, 'admission');
    return err(standardErrors.upstreamUnavailable.create());
  }
  if (!isRecord(answered)) {
    return admit(answered);
  }
  const { claims, ...caller } = answered;
  return claims === undefined || isRecord(claims) ? admit(caller, claims) : refused('caller');
};

/**
 * The resource MCP clients request tokens for at the origin a request reached: `tokens.audience` when the
 * policy pins one, else `<origin>/mcp`.
 */
export const mcpAudience = (policy: Pick<TokenPolicy<never>, 'audience'>, origin: string): string =>
  policy.audience ?? `${origin}/mcp`;

/** The audiences an HTTP operation's token may carry, besides the MCP audience when it has none of its own. */
export interface HttpAudiences {
  /** The REST API's base path, whose `<request origin><basePath>` is its resource, or null when it has none. */
  basePath: string | null;
  /** The fixed audiences `audiences` adds, such as a proxy's address. */
  others: readonly string[];
  /** The configured origin audiences are named at, or undefined to name the origin each request reached. */
  pinned?: string;
}

/**
 * The audiences a token must name on a request: the MCP audience at its origin for MCP and for an API without
 * a resource of its own, else the REST resource at its origin and the fixed others. Each is compared whole.
 */
const expectedAudiences = <E>(
  policy: TokenPolicy<E>,
  http: HttpAudiences,
  request: Request,
  surface: TokenResolutionContext<E>['surface']
): string | string[] => {
  const origin = publicOrigin(new URL(request.url), http.pinned);
  const rest = http.basePath === null ? [] : [`${origin}${http.basePath}`];
  const restAudiences = [...new Set([...rest, ...http.others])];
  if (surface === 'mcp' || !restAudiences.length) {
    return mcpAudience(policy, origin);
  }
  return restAudiences;
};

/**
 * An environment audience can cover many services. Bind the verified client and tenant before
 * project code sees the claims. A custom mapper may narrow the signed OAuth grant only.
 */
const machineGrant = (policy: MachineTokenPolicy, claims: Claims): TokenPrincipal | null => {
  const client = policy.clients.find((entry) => entry.clientId === claims.client_id);
  if (
    !client ||
    claims.sub !== client.clientId ||
    claims.org_id !== client.organizationId ||
    typeof claims.scope !== 'string'
  ) {
    return null;
  }
  return {
    actorKind: 'service',
    actorId: client.clientId,
    clientId: client.clientId,
    organizationId: client.organizationId,
    scopes: claims.scope.split(' ').filter(Boolean),
  };
};

/** A machine token's caller after `principal` mapped it: the same client and organization, with no scope it lacked. */
const narrowMachine = (grant: TokenPrincipal, mapped: TokenPrincipal | Refused | null) => {
  if (isRefused(mapped)) {
    return mapped;
  }
  if (
    mapped?.actorKind !== 'service' ||
    mapped.clientId !== grant.clientId ||
    mapped.actorId !== grant.actorId ||
    mapped.organizationId !== grant.organizationId
  ) {
    return null;
  }
  return { ...mapped, scopes: sharedGrants(mapped.scopes, grant.scopes), credential: 'machine' as const };
};

/** What a request has to grant to be admitted. */
export interface AdmissionRequirement {
  /** The scopes that admit the request, or `false` for an operation any authenticated caller reaches. */
  scope: false | string | readonly string[];
  /** Whether any one of several scopes is enough, the default, or every one is needed. */
  scopeMatch?: ScopeMatch | undefined;
  /** The kinds of principal the operation admits. A machine token needs `service` among them. */
  actorKinds?: readonly Principal['actorKind'][] | undefined;
  /** What a caller may present: any credential when the operation states none. */
  credentials?: readonly Credential[] | undefined;
}

/** Whether a machine token may be used at all: only on a scoped HTTP operation that names services. */
const admitsMachines = (
  { scope, actorKinds }: AdmissionRequirement,
  surface: TokenResolutionContext<unknown>['surface']
): boolean => {
  const scoped = typeof scope === 'string' || (scope !== false && scope.length > 0);
  return surface === 'http' && scoped && actorKinds?.includes('service') === true;
};

/** Whether granted scopes meet a requirement. */
const grants = ({ scope, scopeMatch = 'any' }: AdmissionRequirement, scopes: readonly string[]): boolean =>
  scope === false || matchesScopes(typeof scope === 'string' ? [scope] : scope, scopes, scopeMatch);

/** Admits a caller that meets a requirement. Its credential goes first: no scope would admit another. */
const admitTo = (requirement: AdmissionRequirement, caller: Admitted): Result<Admitted, Failure> => {
  if (!takesCredential(requirement, caller)) {
    return err(forbiddenFor('credential'));
  }
  return grants(requirement, caller.scopes) ? ok(caller) : err(forbiddenFor('scope'));
};

/**
 * Checks a caller strictly, whoever answered it: an issuer's claims, the application's code or a test double. One that is
 * no caller refuses the credential, and the log says which of its fields is wrong: whoever presents it cannot correct it.
 * A refusal is as strict, so a log never holds what is no name.
 */
const strictAdmission =
  (requirement: AdmissionRequirement) =>
  (answered: unknown, claims?: Claims): Result<Admitted, Failure> => {
    if (answered === null || answered === undefined) {
      return refused('caller');
    }
    try {
      if (isRefused(answered)) {
        refuseMismatch('A credential is refused with no name of a reason', Refused, answered);
        return refused(answered.refused);
      }
      refuseMismatch('A verified credential names what is no caller', TokenPrincipal, answered);
    } catch (error) {
      reportUnexpected(error, 'admission');
      return refused('caller');
    }
    const caller = answered as TokenPrincipal;
    return admitTo(requirement, claims ? { ...caller, claims } : caller);
  };

/** Admits callers by the token their request presents: `verify`, for tests, stands in for the issuer's check. */
export const createTokenAuthorization = <E>(
  policy: TokenPolicy<E>,
  verify?: (token: string) => Promise<Claims | null>,
  http: HttpAudiences = { basePath: null, others: [] }
) => {
  /** The local developer, when the request presents the development token to a local host. */
  const developerOf = async (
    request: Request,
    context: TokenResolutionContext<E> | undefined
  ): Promise<TokenPrincipal | undefined> => {
    const { development } = policy;
    const token = presentedToken(request);
    if (!development || !context || !token) {
      return undefined;
    }
    if (!(await isDevelopmentToken(development, token, request, context.env))) {
      return undefined;
    }
    const developer: TokenPrincipal = {
      actorId: 'local-developer',
      actorKind: 'user',
      organizationId: development.organizationId ?? 'local-development',
      scopes: [...context.applicationScopes],
      clientId: 'local-development',
      credential: 'session',
    };
    return developer;
  };

  /** What the configuration expects of the token of a request, or undefined when it names no issuer. */
  const expectedOf = ({ request, surface }: TokenResolutionContext<E>): AccessTokenContext<E>['expected'] => {
    const { issuer, jwksUri } = policy;
    return issuer
      ? {
          issuer,
          audience: [expectedAudiences(policy, http, request, surface)].flat(),
          ...(jwksUri ? { jwksUri } : {}),
        }
      : undefined;
  };

  /** The claims of a token its issuer signed for this service, or what a token it refuses fails. */
  const verifiedClaims = async (
    token: string,
    machine: MachineTokenPolicy | undefined,
    context: TokenResolutionContext<E>
  ): Promise<Result<Claims, string>> => {
    if (verify) {
      const claims = await verify(token);
      return claims ? ok(claims) : err('signature');
    }
    if (machine) {
      return await checkAccessToken(token, machine);
    }
    const expected = expectedOf(context);
    return expected ? await checkAccessToken(token, expected) : err('iss');
  };

  /** The caller verified claims name, by the project's mapping or the standard one, or their refusal. */
  const callerOf = async (
    claims: Claims,
    machine: MachineTokenPolicy | undefined,
    context: TokenResolutionContext<E>
  ): Promise<TokenPrincipal | Refused | null> => {
    if (!machine) {
      return policy.principal ? await policy.principal(claims, context) : principalOf(claims);
    }
    const grant = machineGrant(machine, claims);
    if (!grant) {
      return null;
    }
    return narrowMachine(grant, policy.principal ? await policy.principal(claims, context) : grant);
  };

  /** Admits a token the application's own `accessToken` verifies; another service can verify it again. */
  const admitVerified = async (
    verifier: NonNullable<TokenPolicy<E>['accessToken']>,
    token: string,
    requirement: AdmissionRequirement,
    context: TokenResolutionContext<E>
  ): Promise<Result<Admitted, Failure>> => {
    const admission = await admitAnswered(
      () => verifier(token, { ...context, expected: expectedOf(context) }),
      strictAdmission(requirement)
    );
    if (admission.ok) {
      issuerTokens.add(admission.value);
    }
    return admission;
  };

  /** Admits a token its issuer signed, as the caller its claims name. */
  const admitSigned = async (
    token: string,
    requirement: AdmissionRequirement,
    context: TokenResolutionContext<E>
  ): Promise<Result<Admitted, Failure>> => {
    const machine =
      !verify && policy.machine && namesIssuer(token, policy.machine.issuer) ? policy.machine : undefined;
    if (machine && !admitsMachines(requirement, context.surface)) {
      return refused('caller');
    }
    let checked: Result<Claims, string>;
    try {
      checked = await verifiedClaims(token, machine, context);
    } catch (error) {
      // The issuer's keys could not be read, for every token alike.
      reportUnexpected(error, 'admission');
      return err(standardErrors.upstreamUnavailable.create());
    }
    if (!checked.ok) {
      return refused(checked.error);
    }
    try {
      const admit = strictAdmission(requirement);
      const admission = admit(await callerOf(checked.value, machine, context), checked.value);
      if (admission.ok) {
        issuerTokens.add(admission.value);
      }
      return admission;
    } catch (error) {
      // The project's `principal` answers its refusals, so what it throws is a mistake in it.
      reportUnexpected(error, 'admission');
      return refused('caller');
    }
  };

  /** Admits the caller a request's token names when the token grants what `requirement` asks. */
  return async (
    request: Request,
    requirement: AdmissionRequirement,
    context?: TokenResolutionContext<E>
  ): Promise<Result<Admitted, Failure>> => {
    const { apiKey } = policy;
    const admit = strictAdmission(requirement);
    if (request.headers.has('x-api-key')) {
      return refused('missing');
    }
    const developer = await developerOf(request, context);
    if (developer) {
      return admitTo(requirement, developer);
    }
    const token = presentedToken(request);
    if (!token || !context) {
      return refused('missing');
    }
    // A credential that is not a JWT is an API key or an opaque token: the application's `apiKey` knows it.
    // Without one, a test's stand-in for the issuer still reads it.
    const signed = isJwtShaped(token) || (!apiKey && verify !== undefined);
    if (signed) {
      return policy.accessToken && !verify
        ? await admitVerified(policy.accessToken, token, requirement, context)
        : await admitSigned(token, requirement, context);
    }
    if (!apiKey) {
      return refused('opaque');
    }
    return await admitAnswered(() => apiKey(token, { ...context, expected: expectedOf(context) }), admit);
  };
};
