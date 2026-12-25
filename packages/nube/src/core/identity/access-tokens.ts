/**
 * OAuth 2.0 access tokens that are JWTs (RFC 9068): verified against the keys their issuer publishes, and
 * read as the caller they name. Nothing here knows an identity provider: the issuer is configuration.
 */
import { createRemoteJWKSet, decodeJwt, decodeProtectedHeader, errors, jwtVerify } from 'jose';

import { err, ok } from '../errors/result';
import type { Result } from '../errors/result';
import { readBodyText } from '../http/read-body';
import { ProjectError, isRecord, refuseMistake } from '../internal/checks';
import type { Claims, TokenPrincipal } from './principal';

/** Who issues the tokens a verification accepts, and what they must be issued for. */
export interface AccessTokenPolicy {
  /** The authorization server, exactly as the tokens' `iss` claim names it: an HTTPS URL. */
  issuer: string;
  /** The resources the token may be issued for: its `aud` claim must name one of them. */
  audience?: string | readonly string[];
  /** Where the issuer publishes its signing keys (RFC 7517). */
  jwksUri?: string;
}

/** One segment of a compact JWS: base64url characters, at least one. */
const BASE64URL_SEGMENT = /^[A-Za-z0-9_-]+$/;

/**
 * Whether a bearer credential is shaped like a JWT (RFC 7519's compact form): three non-empty base64url
 * segments, the first a JSON object with a string `alg`, as `jose` decodes it. It says nothing about the
 * signature: a JWT-shaped token is verified against the issuer, and anything else is an opaque credential, such
 * as an API key.
 */
export const isJwtShaped = (token: string): boolean => {
  const segments = token.split('.');
  if (segments.length !== 3 || !segments.every((segment) => BASE64URL_SEGMENT.test(segment))) {
    return false;
  }
  try {
    return typeof decodeProtectedHeader(token).alg === 'string';
  } catch {
    return false;
  }
};

/**
 * Select between configured verifiers. This unverified hint can never supply a URL or a principal.
 * The selected verifier checks the issuer again together with signature, expiry and audience.
 */
export const namesIssuer = (token: string, issuer: string): boolean => {
  try {
    return decodeJwt(token).iss === issuer;
  } catch {
    return false;
  }
};

/** The signature algorithms accepted: asymmetric ones only, so no shared secret ever verifies a token. */
const ALGORITHMS = ['RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384', 'ES512', 'EdDSA'];
/** The longest metadata document read from an issuer. */
const MAX_METADATA_BYTES = 65_536;
/** How long an issuer has to answer its metadata. */
const METADATA_TIMEOUT_MS = 5000;

/** Where an issuer's metadata may be, in the order RFC 8414 and OpenID Connect Discovery give. */
const metadataUrls = (issuer: string): string[] => {
  const { origin, pathname } = new URL(issuer);
  const path = pathname.replace(/\/$/, '');
  return [
    `${origin}/.well-known/oauth-authorization-server${path}`,
    ...(path ? [`${origin}/.well-known/openid-configuration${path}`] : []),
    `${origin}${path}/.well-known/openid-configuration`,
  ];
};

/** The `jwks_uri` of the first metadata document that names this issuer; it throws when none does. */
const discoverJwksUri = async (issuer: string): Promise<string> => {
  for (const url of metadataUrls(issuer)) {
    const signal = AbortSignal.timeout(METADATA_TIMEOUT_MS);
    const response = await fetch(url, { headers: { accept: 'application/json' }, signal });
    if (!response.ok) {
      await response.body?.cancel();
      continue;
    }
    const body = await readBodyText(response, { maxBytes: MAX_METADATA_BYTES, signal });
    if (!body.ok) {
      continue;
    }
    let metadata: unknown;
    try {
      metadata = JSON.parse(body.value);
    } catch {
      continue;
    }
    if (isRecord(metadata) && metadata.issuer === issuer && typeof metadata.jwks_uri === 'string') {
      return metadata.jwks_uri;
    }
  }
  throw new ProjectError(
    `No metadata of ${issuer} names its signing keys. Write the issuer exactly as its tokens' iss does, or its jwksUri.`
  );
};

/** The signing keys of one issuer. */
type KeySet = ReturnType<typeof createRemoteJWKSet>;
/** Each issuer's keys for the isolate's life: jose caches them and reads them again when they rotate. */
const keySets = new Map<string, KeySet>();

/**
 * The issuer's key set. Only a discovered one is kept, never a pending discovery: a request does not wait on
 * another request's I/O, and a failed discovery is tried again by the next token.
 */
const keysOf = async (issuer: string, jwksUri: string | undefined): Promise<KeySet> => {
  const id = `${issuer}\n${jwksUri ?? ''}`;
  const known = keySets.get(id);
  if (known) {
    return known;
  }
  const uri = new URL(jwksUri ?? (await discoverJwksUri(issuer)));
  refuseMistake(uri.protocol !== 'https:', 'An issuer publishes its signing keys over HTTPS.');
  const keys = createRemoteJWKSet(uri);
  keySets.set(id, keys);
  return keys;
};

/** The jose errors that refuse a token; any other failure is the issuer's keys, which could not be read. */
const REFUSALS = [
  errors.JWTExpired,
  errors.JWTClaimValidationFailed,
  errors.JWTInvalid,
  errors.JWSInvalid,
  errors.JWSSignatureVerificationFailed,
  errors.JWKSNoMatchingKey,
  errors.JWKSMultipleMatchingKeys,
  errors.JOSEAlgNotAllowed,
  errors.JOSENotSupported,
];

/**
 * Checks an access token as `verifyAccessToken` does. A refusal says what the token fails, which is for a log and never
 * for its caller: the claim that is wrong or missing, such as `aud`, or its `signature`.
 */
export const checkAccessToken = async (
  token: string,
  policy: AccessTokenPolicy
): Promise<Result<Claims, Lowercase<string>>> => {
  const keys = await keysOf(policy.issuer, policy.jwksUri);
  try {
    const { payload } = await jwtVerify(token, keys, {
      issuer: policy.issuer,
      ...(policy.audience === undefined
        ? {}
        : { audience: typeof policy.audience === 'string' ? policy.audience : [...policy.audience] }),
      algorithms: ALGORITHMS,
      requiredClaims: ['exp', 'sub'],
    });
    return ok(payload);
  } catch (error) {
    if (!REFUSALS.some((refusal) => error instanceof refusal)) {
      throw error;
    }
    if (error instanceof errors.JWTClaimValidationFailed || error instanceof errors.JWTExpired) {
      // The claims jose checks are the registered ones, whose names are lowercase.
      return err(error.claim as Lowercase<string>);
    }
    // The signature is checked first, and an issuer's keys sign no token of another: its `iss` is what is wrong.
    return err(namesIssuer(token, policy.issuer) ? 'signature' : 'iss');
  }
};

/**
 * Verifies an access token: its signature against the issuer's published keys, by an asymmetric algorithm,
 * its `iss`, its `aud` when the policy names any, its expiry and that it names a subject. It throws when the
 * issuer's metadata or keys cannot be read, which is an unavailable dependency and never a refusal.
 */
export const verifyAccessToken = async (
  /** The bearer, without `Bearer `. */
  token: string,
  /** Who may have signed it, and for whom. */
  policy: AccessTokenPolicy
): Promise<Claims | null> => {
  const checked = await checkAccessToken(token, policy);
  return checked.ok ? checked.value : null;
};

/** A claim's text, when it is a nonempty string. */
const text = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/** The scopes a claim grants: a space-separated string (RFC 8693) or a list of strings. */
const granted = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return value.split(' ').filter(Boolean);
  }
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((scope): scope is string => typeof scope === 'string');
};

/**
 * The caller a verified token's claims name, by the claims issuers agree on. A subject that is its own client is a
 * `machine` (RFC 9068, section 2.2). Of a person nothing says whether they signed in here or allowed an application.
 */
export const principalOf = (claims: Claims): TokenPrincipal | null => {
  const actorId = text(claims.sub);
  const clientId = text(claims.client_id) ?? text(claims.azp);
  if (!actorId || !clientId) {
    return null;
  }
  const organizationId = text(claims.org_id) ?? actorId;
  const scopes = [
    ...new Set([...granted(claims.scope), ...granted(claims.scp), ...granted(claims.permissions)]),
  ];
  const isMachine = actorId === clientId;
  return {
    actorId,
    actorKind: isMachine ? 'service' : 'user',
    organizationId,
    scopes,
    clientId,
    ...(isMachine ? { credential: 'machine' as const } : {}),
  };
};
