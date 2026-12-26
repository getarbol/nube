/**
 * `@arbol-ai/nube/workos`: who signs in, for `verifier.ts`, what they reach, for `policy.ts`, and what their
 * organization connected. It uses WorkOS's HTTP API, without an SDK.
 */
export { workosPolicy } from './policy';
export type { WorkosPolicySettings } from './policy';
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
