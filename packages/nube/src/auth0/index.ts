/**
 * `@arbol-ai/nube/auth0`: Auth0 as who signs callers in, for `verifier.ts`, and Auth0 FGA as who decides what they reach,
 * for `access.ts`. It uses their HTTP APIs alone, without an SDK. Auth0 is not AuthZEN, OpenID's standard for asking who
 * may do what, which `/access/authzen` speaks.
 */
export { auth0Access } from './access';
export type { Auth0AccessSettings } from './access';
export { auth0Auth } from './auth';
export type { Auth0AuthSettings } from './auth';
export type { Secret } from '../core/internal/secrets';
