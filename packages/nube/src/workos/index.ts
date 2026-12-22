/**
 * `@arbol-ai/nube/workos`: WorkOS as who signs callers in, for `verifier.ts`, and as who decides what they reach, for
 * `access.ts`. It uses WorkOS's HTTP API alone, without an SDK.
 */
export { workosAccess } from './access';
export type { WorkosAccessOptions } from './access';
export type { Secret } from './api';
export { workosAuth } from './auth';
export type { WorkosAuthSettings } from './auth';
