import { Day, defineHandler, t } from '@arbol-ai/nube';
import { IdentityDocument } from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { ClinicPatient, newPatient } from '#lib/records';

const Name = t.String({ minLength: 1, maxLength: 60 });

/** POST /api/v1/patients, also the MCP tool register_patient. */
export default defineHandler({
  description: 'Register a patient, with a document of Colombia or of the United States.',
  permissions: [Scope.PATIENTS_WRITE],
  mcp: 'register_patient',
  input: {
    document: IdentityDocument,
    given: t.Array(Name, { description: 'The first name and any other, in order.', maxItems: 4 }),
    family: t.Array(Name, { description: 'The family name, or both.', minItems: 1, maxItems: 2 }),
    birthDate: t.With(Day, { description: 'The day of birth.' }),
  },
  output: ClinicPatient,
  http: { successStatus: 201 },
  async handler({ input: { given, family, ...person }, env, auth }) {
    const patient = newPatient({ ...person, name: { given, family } });
    await env.HEALTH_RECORDS.getByName(auth.organizationId).save(patient);
    return patient;
  },
});
