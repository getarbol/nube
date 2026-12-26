/**
 * `@arbol-ai/nube/workos`: WorkOS as who signs callers in, for `verifier.ts`, as who decides what they reach, for
 * `access.ts`, and as the record of what their organization connected at another service. It uses WorkOS's HTTP API alone,
 * without an SDK.
 */
export { workosAccess } from './access';
export type { WorkosAccessSettings } from './access';
export type { Secret } from '../core/internal/secrets';
export { workosAuth } from './auth';
export type { WorkosAuthSettings } from './auth';
export { ConnectionId, workosConnections, workosLogins } from './connections';
export type {
  Connection,
  ConnectionErrors,
  OrganizationConnections,
  OrganizationLogins,
  SealedLogin,
  VerifiedLogin,
  WorkosConnectionsOptions,
  WorkosLogins,
  WorkosLoginsOptions,
} from './connections';
