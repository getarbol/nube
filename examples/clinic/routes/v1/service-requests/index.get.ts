import { defineHandler, List, ListQuery, sliceList } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { LabRequest, ServiceRequestId } from '#lib/records';

/** GET /api/v1/service-requests, also the MCP tool list_lab_requests. */
export default defineHandler({
  description: 'List the tests asked of laboratories, newest first.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  mcp: 'list_lab_requests',
  input: ListQuery(ServiceRequestId),
  output: List(LabRequest),
  async handler({ input, env, auth }) {
    return sliceList(await env.HEALTH_RECORDS.getByName(auth.organizationId).requests(), input);
  },
});
