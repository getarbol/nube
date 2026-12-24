/**
 * `@arbol-ai/nube/workos`: WorkOS as who signs callers in, for `verifier.ts`, as who decides what they reach, for
 * `access.ts`, and as the record of what their organization connected at another service. It uses WorkOS's HTTP API alone,
 * without an SDK.
 */
export { workosAccess } from './access';
export type { WorkosAccessOptions } from './access';
export type { Secret } from '../core/internal/secrets';
export { credentialOf, workosAuth } from './auth';
export type { WorkosAuthSettings, WorkosCredential } from './auth';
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
