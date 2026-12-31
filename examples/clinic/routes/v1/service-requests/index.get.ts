import { Bounds, defineHandler, List, ListQuery, Moment, sliceList, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { isAskedIn } from '#lib/lab-request-search';
import { LabRequest, ServiceRequestId } from '#lib/records';

/**
 * GET /api/v1/service-requests, also the MCP tool list_lab_requests: `?authoredOn[gte]=2026-12-01` is since
 * that day.
 */
export default defineHandler({
  description: 'List the tests asked of laboratories, newest first.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  mcp: 'list_lab_requests',
  input: ListQuery(ServiceRequestId, { authoredOn: t.Optional(Bounds(Moment)) }),
  output: List(LabRequest, { url: true }),
  async handler({ input, env, auth }) {
    const requests = await env.HEALTH_RECORDS.getByName(auth.organizationId).requests();
    const { authoredOn } = input;
    return sliceList(
      authoredOn ? requests.filter((request) => isAskedIn(request, authoredOn)) : requests,
      input,
    );
  },
});
