import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { listEncounterSummaryIssues } from '#lib/encounters/encounters';
import { EncounterId, EncounterSummaryIssues } from '#lib/encounters/schemas';

/** GET /api/v1/encounters/{encounterId}/summary/issues, also the MCP tool check_encounter_summary. */
export default defineHandler({
  description: 'Say what an encounter lacks before its summary can go out.',
  permissions: [Scope.ENCOUNTERS_READ],
  openapi: true,
  mcp: 'check_encounter_summary',
  input: { encounterId: EncounterId.schema },
  output: EncounterSummaryIssues,
  errors: ['ENCOUNTER_NOT_FOUND'],
  handler: ({ input, ...context }) => listEncounterSummaryIssues(context, input.encounterId),
});
