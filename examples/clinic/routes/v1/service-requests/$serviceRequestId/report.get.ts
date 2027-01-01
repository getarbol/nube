import { Attachment, defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { ServiceRequestId } from '#lib/service-requests/schemas';
import { getLabReport } from '#lib/service-requests/service-requests';

/** GET /api/v1/service-requests/{serviceRequestId}/report. */
export default defineHandler({
  description: 'Download the report of a completed request.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  openapi: true,
  input: { serviceRequestId: ServiceRequestId.schema },
  output: Attachment,
  errors: ['REPORT_NOT_READY'],
  handler: ({ input, ...context }) => getLabReport(context, input.serviceRequestId),
});
