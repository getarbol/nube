import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { getPatient } from '#lib/patients/patients';
import { ClinicPatient, PatientId } from '#lib/patients/schemas';

/** GET /api/v1/patients/{patientId}, also the MCP tool get_patient. */
export default defineHandler({
  description: 'Read one patient.',
  permissions: [Scope.PATIENTS_READ],
  openapi: true,
  mcp: 'get_patient',
  input: { patientId: PatientId.schema },
  output: ClinicPatient,
  errors: ['PATIENT_NOT_FOUND'],
  handler: ({ input, ...context }) => getPatient(context, input.patientId),
});
