import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { CreateLabRequest, LabRequest } from '#lib/service-requests/schemas';
import { createLabRequest } from '#lib/service-requests/service-requests';

/** POST /api/v1/service-requests, also the MCP tool request_lab_test. */
export default defineHandler({
  description:
    'Ask a laboratory for a test of a patient. The payer is asked first whether it covers the person.',
  permissions: [Scope.SERVICE_REQUESTS_WRITE],
  openapi: true,
  mcp: 'request_lab_test',
  meter: 'lab_requests',
  input: CreateLabRequest,
  output: LabRequest,
  http: { successStatus: 201 },
  errors: ['PATIENT_NOT_FOUND'],
  handler: ({ input, ...context }) => createLabRequest(context, input),
});
