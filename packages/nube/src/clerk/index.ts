/**
 * `@arbol-ai/nube/clerk`: Clerk as who signs callers in, for `auth.ts`. It uses Clerk's HTTP API alone,
 * without an SDK.
 */
export type { Secret } from '../core/internal/secrets';
export { clerkAuth } from './auth';
export type { ClerkAuthSettings } from './auth';
export { organizationFeatures } from './permissions';
