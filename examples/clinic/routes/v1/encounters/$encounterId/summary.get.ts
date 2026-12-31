import { defineHandler } from '@arbol-ai/nube';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import { Scope } from '#auth';
import { EncounterId, getVisit } from '#lib/visits';

/**
 * GET /api/v1/encounters/{encounterId}/summary: the visit as Colombia's RDA. One that lacks something answers
 * 409 RECORD_INCOMPLETE, with each field to correct.
 */
export default defineHandler({
  description: "Read the summary of a visit as Colombia's Ministry of Health asks for it.",
  permissions: [Scope.ENCOUNTERS_READ],
  input: { encounterId: EncounterId.schema },
  output: AmbulatoryRDA,
  errors: ['ENCOUNTER_NOT_FOUND'],
  handler({ input, auth, errors }) {
    const visit = getVisit(auth.organizationId, input.encounterId);
    if (!visit) {
      throw errors.ENCOUNTER_NOT_FOUND();
    }
    return visit;
  },
});
