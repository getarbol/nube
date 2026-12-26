import { Attachment, defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { ServiceRequestId } from '#lib/records';

/** GET /api/v1/service-requests/{serviceRequestId}/report: the file the Workflow left in R2, streamed. */
export default defineHandler({
  description: 'Download the report of a completed request.',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  input: { serviceRequestId: ServiceRequestId.schema },
  output: Attachment,
  errors: ['REPORT_NOT_READY'],
  async handler({ input: { serviceRequestId }, env, auth, errors }) {
    const report = await env.REPORTS.get(`${auth.organizationId}/${serviceRequestId}.txt`);
    if (!report) {
      throw errors.REPORT_NOT_READY();
    }
    return {
      body: report.body,
      contentType: 'text/plain',
      filename: `${serviceRequestId}.txt`,
      byteLength: report.size,
    };
  },
});
