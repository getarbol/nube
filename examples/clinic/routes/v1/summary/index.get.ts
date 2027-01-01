import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';

const count = t.Integer({ description: 'Requests in this status.', default: 0 });

/** GET /api/v1/summary: what crons/nightly-summary.ts left in KV. */
export default defineHandler({
  description: "Count the organization's requests by status, as of last night.",
  permissions: [Scope.SERVICE_REQUESTS_READ],
  openapi: true,
  output: { active: count, completed: count, revoked: count },
  async handler({ env, auth }) {
    const kept = await env.SUMMARIES.get<Record<string, number>>(`summaries/${auth.organizationId}`, 'json');
    return { active: 0, completed: 0, revoked: 0, ...kept };
  },
});
