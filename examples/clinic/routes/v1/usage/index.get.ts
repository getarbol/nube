import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';

/** GET /api/v1/usage: what meter.ts counted, for whoever checks that usage arrives. */
export default defineHandler({
  description: 'Read how much the organization used.',
  permissions: [Scope.USAGE_READ],
  openapi: true,
  output: { labRequests: t.Integer({ description: 'Tests asked of laboratories.' }) },
  async handler({ env, auth }) {
    return {
      labRequests: await env.HEALTH_RECORDS.getByName(auth.organizationId).totalUsage('lab_requests'),
    };
  },
});
