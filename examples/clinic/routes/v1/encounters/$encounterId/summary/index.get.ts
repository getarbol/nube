import { defineHandler } from '@arbol-ai/nube';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import { Scope } from '#auth';
import { getEncounterSummary } from '#lib/encounters/encounters';
import { EncounterId } from '#lib/encounters/schemas';

/** GET /api/v1/encounters/{encounterId}/summary. One that lacks something answers 409 RECORD_INCOMPLETE. */
export default defineHandler({
  description: "Read the summary of an encounter as Colombia's Ministry of Health asks for it.",
  permissions: [Scope.ENCOUNTERS_READ],
  openapi: true,
  input: { encounterId: EncounterId.schema },
  output: AmbulatoryRDA,
  errors: ['ENCOUNTER_NOT_FOUND'],
  handler: ({ input, ...context }) => getEncounterSummary(context, input.encounterId),
});
