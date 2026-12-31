import { defineTool, FieldIssues } from '@arbol-ai/nube';
import { guideIssues } from '@arbol-ai/nube/fhir';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import { Scope } from '#auth';
import { EncounterId, getVisit } from '#lib/visits';

/** The MCP tool check_visit_summary: what to ask the clinic for before the summary goes out. */
export default defineTool({
  description: "Say what a visit lacks for the summary that Colombia's Ministry of Health asks for.",
  effect: 'read',
  permissions: [Scope.ENCOUNTERS_READ],
  input: { encounterId: EncounterId.schema },
  output: { issues: FieldIssues },
  errors: ['ENCOUNTER_NOT_FOUND'],
  handler({ input, auth, errors }) {
    const visit = getVisit(auth.organizationId, input.encounterId);
    if (!visit) {
      throw errors.ENCOUNTER_NOT_FOUND();
    }
    return { issues: guideIssues(AmbulatoryRDA, visit) };
  },
});
