/**
 * OAuth protected-resource metadata (RFC 9728): the resources an application publishes and the document
 * that describes each one.
 */
import { refuse } from '../internal/checks';

/**
 * One OAuth protected resource an application publishes (`tokens.resources`), described by its
 * configuration and never by the request's host.
 */
export interface OAuthResource<E = unknown> {
  /**
   * The resource identifier clients request tokens for, an HTTPS URL, or a function of the env that answers
   * it.
   */
  audience: string | ((env: E) => string);
  /** The name a person reads for the resource, its `resource_name`: the application's title by default. */
  name?: string;
  /**
   * The authorization servers that issue tokens for the resource, HTTPS URLs without a query, or a function
   * of the env that answers them. Publishing them changes nothing about how tokens are verified.
   */
  authorizationServers: readonly string[] | ((env: E) => readonly string[]);
  /** The scopes the document lists as `scopes_supported`, which may differ from the operations' scopes. */
  scopes: readonly string[];
}

/** A scope token as RFC 6749 defines it: printable ASCII without spaces, quotes or backslashes. */
const SCOPE = /^[\u0021\u0023-\u005B\u005D-\u007E]+$/;

/** Whether a text is one scope, which the metadata and a challenge can name. */
export const isScopeToken = (scope: string): boolean => SCOPE.test(scope);

/** Whether a value is an HTTPS URL without credentials or a fragment, and, for an issuer, without a query. */
export const httpsIdentifier = (identifier: string, issuer: boolean): boolean => {
  try {
    const url = new URL(identifier);
    return (
      url.protocol === 'https:' && !url.username && !url.password && !url.hash && (!issuer || !url.search)
    );
  } catch {
    return false;
  }
};

/**
 * The RFC 9728 document of one resource: its `resource`, `resource_name` (the application's `title` unless it has a
 * name), `authorization_servers`, `bearer_methods_supported` (`header`) and `scopes_supported`, read from
 * configuration and the env, never from the request. It throws a TypeError when the audience or an issuer is not an
 * HTTPS URL without credentials or a fragment (an issuer also without a query), when no issuer is named, or when a
 * scope is malformed.
 */
export const protectedResourceMetadata = <E>(resource: OAuthResource<E>, env: E, title: string) => {
  const audience = typeof resource.audience === 'function' ? resource.audience(env) : resource.audience;
  const servers =
    typeof resource.authorizationServers === 'function'
      ? resource.authorizationServers(env)
      : resource.authorizationServers;
  refuse(
    !httpsIdentifier(audience, false) ||
      !servers.length ||
      servers.some((server) => !httpsIdentifier(server, true)) ||
      !resource.scopes.every(isScopeToken),
    'OAuth discovery requires HTTPS resource and issuer identifiers and valid scopes.'
  );
  const authorizationServers = [...new Set(servers)];
  const scopesSupported = [...new Set(resource.scopes)];
  return {
    resource: audience,
    resource_name: resource.name ?? title,
    authorization_servers: authorizationServers,
    bearer_methods_supported: ['header'],
    scopes_supported: scopesSupported,
  };
};
