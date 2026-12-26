import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { LabRequest, newLabRequest, PatientId } from '#lib/records';

/** POST /api/v1/service-requests, also the MCP tool request_lab_test: keeps the request and starts its run. */
export default defineHandler({
  description:
    'Ask a laboratory for a test of a patient. The payer is asked first whether it covers the person.',
  permissions: [Scope.SERVICE_REQUESTS_WRITE],
  mcp: 'request_lab_test',
  meter: 'lab_requests',
  input: {
    patientId: PatientId.schema,
    code: t.String({ description: 'The LOINC code of the test.', examples: ['2339-0'], maxLength: 10 }),
    name: t.String({ description: 'What the test is called.', examples: ['Glucose'], maxLength: 80 }),
  },
  output: LabRequest,
  http: { successStatus: 201 },
  errors: ['PATIENT_NOT_FOUND'],
  async handler({ input: { patientId, ...test }, env, auth, background, errors }) {
    const { organizationId } = auth;
    const records = env.HEALTH_RECORDS.getByName(organizationId);
    if (!(await records.patient(patientId))) {
      throw errors.PATIENT_NOT_FOUND();
    }
    const request = newLabRequest(patientId, test);
    await records.save(request);
    // The run takes the request's id, so the result that arrives later finds it.
    await env.PROCESS_LAB_REQUEST.create({
      id: request.id,
      params: { organizationId, patientId, serviceRequestId: request.id },
    });
    // After the response: the nightly summary counts the organizations it finds here.
    background?.waitUntil(env.SUMMARIES.put(`organizations/${organizationId}`, 'active'));
    // Which test, and never whose.
    env.ACTIVITY.writeDataPoint({ indexes: [organizationId], blobs: [test.code], doubles: [1] });
    return request;
  },
});
