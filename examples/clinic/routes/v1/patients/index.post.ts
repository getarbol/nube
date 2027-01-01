import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { createPatient } from '#lib/patients/patients';
import { ClinicPatient, CreatePatient } from '#lib/patients/schemas';

/** POST /api/v1/patients, also the MCP tool create_patient. */
export default defineHandler({
  description: 'Create a patient, with a document of Colombia or of the United States.',
  permissions: [Scope.PATIENTS_WRITE],
  openapi: true,
  mcp: 'create_patient',
  input: CreatePatient,
  output: ClinicPatient,
  http: { successStatus: 201 },
  handler: ({ input, ...context }) => createPatient(context, input),
});
