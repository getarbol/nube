import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { LabRequest, ServiceRequestId } from '#lib/records';

/** GET /api/v1/service-requests/{serviceRequestId}, also the MCP tool get_lab_request. */
export default defineHandler({
  description: 'Read one request and where it is.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  mcp: 'get_lab_request',
  input: { serviceRequestId: ServiceRequestId.schema },
  output: LabRequest,
  errors: ['SERVICE_REQUEST_NOT_FOUND'],
  async handler({ input, env, auth, errors }) {
    const records = env.HEALTH_RECORDS.getByName(auth.organizationId);
    const request = await records.request(input.serviceRequestId);
    if (!request) {
      throw errors.SERVICE_REQUEST_NOT_FOUND();
    }
    return request;
  },
});
