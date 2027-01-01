import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { FoundLabRequests, SearchLabRequests } from '#lib/service-requests/schemas';
import { searchLabRequests } from '#lib/service-requests/search';

/** GET /api/v1/service-requests/search, also the MCP tool search_lab_requests. */
export default defineHandler({
  description: 'Search the tests asked of laboratories by status, patient and day, newest first.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  openapi: true,
  mcp: 'search_lab_requests',
  input: SearchLabRequests,
  output: FoundLabRequests,
  handler: ({ input, ...context }) => searchLabRequests(context, input),
});
