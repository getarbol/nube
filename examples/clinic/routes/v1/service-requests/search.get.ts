import { defineHandler, searchOf, searchRange, SearchResult } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { findLabRequests, SearchLabRequests } from '#lib/lab-request-search';
import { LabRequest } from '#lib/records';

/** GET /api/v1/service-requests/search, also the MCP tool search_lab_requests. */
export default defineHandler({
  description: 'Search the tests asked of laboratories by status, patient and day, newest first.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  operationId: 'searchServiceRequests',
  mcp: 'search_lab_requests',
  input: SearchLabRequests,
  output: SearchResult(LabRequest),
  async handler({ input, env, auth }) {
    const requests = await env.HEALTH_RECORDS.getByName(auth.organizationId).requests();
    const found = findLabRequests(requests, input.query);
    const { after, limit } = searchRange(input);
    // Newest first: what comes after a request has a smaller id.
    const rows = found.filter(({ id }) => after === undefined || id < after).slice(0, limit);
    return searchOf(rows, input, {
      totalCount: input.expand.includes('totalCount') ? found.length : undefined,
    });
  },
});
