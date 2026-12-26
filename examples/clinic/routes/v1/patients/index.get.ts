import { defineHandler, List, ListQuery, sliceList } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { ClinicPatient, PatientId } from '#lib/records';

/** GET /api/v1/patients, also the MCP tool list_patients: the organization's patients, a page at a time. */
export default defineHandler({
  description: "List the organization's patients, newest first.",
  permissions: [Scope.PATIENTS_READ],
  mcp: 'list_patients',
  input: ListQuery(PatientId),
  output: List(ClinicPatient),
  async handler({ input, env, auth }) {
    return sliceList(await env.HEALTH_RECORDS.getByName(auth.organizationId).patients(), input);
  },
});
