import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { listPatients } from '#lib/patients/patients';
import { ClinicPatients, ListPatients } from '#lib/patients/schemas';

/** GET /api/v1/patients, also the MCP tool list_patients. */
export default defineHandler({
  description: "List the organization's patients, newest first.",
  permissions: [Scope.PATIENTS_READ],
  openapi: true,
  mcp: 'list_patients',
  input: ListPatients,
  output: ClinicPatients,
  handler: ({ input, ...context }) => listPatients(context, input),
});
