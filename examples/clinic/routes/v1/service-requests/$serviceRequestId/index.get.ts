import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { LabRequest, ServiceRequestId } from '#lib/service-requests/schemas';
import { getLabRequest } from '#lib/service-requests/service-requests';

/** GET /api/v1/service-requests/{serviceRequestId}, also the MCP tool get_lab_request. */
export default defineHandler({
  description: 'Read one request and where it is.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  openapi: true,
  mcp: 'get_lab_request',
  input: { serviceRequestId: ServiceRequestId.schema },
  output: LabRequest,
  errors: ['SERVICE_REQUEST_NOT_FOUND'],
  handler: ({ input, ...context }) => getLabRequest(context, input.serviceRequestId),
});
