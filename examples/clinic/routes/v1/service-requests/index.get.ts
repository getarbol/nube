import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { LabRequests, ListLabRequests } from '#lib/service-requests/schemas';
import { listLabRequests } from '#lib/service-requests/service-requests';

/** GET /api/v1/service-requests, also the MCP tool list_lab_requests. */
export default defineHandler({
  description: 'List the tests asked of laboratories, newest first.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  openapi: true,
  mcp: 'list_lab_requests',
  input: ListLabRequests,
  output: LabRequests,
  handler: ({ input, ...context }) => listLabRequests(context, input),
});
