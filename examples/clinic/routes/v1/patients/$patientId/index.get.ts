import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { ClinicPatient, PatientId } from '#lib/records';

/** GET /api/v1/patients/{patientId}, also the MCP tool get_patient. */
export default defineHandler({
  description: 'Read one patient.',
  permissions: [Scope.PATIENTS_READ],
  mcp: 'get_patient',
  input: { patientId: PatientId.schema },
  output: ClinicPatient,
  errors: ['PATIENT_NOT_FOUND'],
  async handler({ input, env, auth, errors }) {
    const patient = await env.HEALTH_RECORDS.getByName(auth.organizationId).patient(input.patientId);
    if (!patient) {
      throw errors.PATIENT_NOT_FOUND();
    }
    return patient;
  },
});
