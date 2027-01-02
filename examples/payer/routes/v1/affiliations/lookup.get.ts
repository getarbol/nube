import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { affiliation, payer } from '#lib/answers';
import { Document, PORTAL_ERRORS, readAffiliate } from '#lib/portal';

/** GET /api/v1/affiliations/lookup, also the MCP tool lookup_affiliation. */
export default defineHandler({
  description: 'Say whether the payer covers a person.',
  permissions: [Scope.AFFILIATIONS_READ],
  mcp: 'lookup_affiliation',
  input: Document,
  output: affiliation.schema,
  errors: PORTAL_ERRORS,
  async handler({ input, ...context }) {
    const sheet = await readAffiliate(context, input);
    // Nobody with that document is an answer. A portal that is down is an error, and never this.
    return sheet
      ? affiliation.read(sheet, payer())
      : affiliation.read({}, { ...payer(), status: 'not_found' });
  },
});
