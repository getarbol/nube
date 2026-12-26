import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';

const count = t.Integer({ description: 'Orders in this status.', default: 0 });

/** GET /api/v1/summary: what crons/nightly-summary.ts left in KV. */
export default defineHandler({
  description: "Count the organization's orders by status, as of last night.",
  permissions: [Scope.ORDERS_READ],
  output: { placed: count, paid: count, shipped: count, cancelled: count },
  async handler({ env, auth }) {
    const kept = await env.SUMMARIES.get<Record<string, number>>(`summaries/${auth.organizationId}`, 'json');
    return { placed: 0, paid: 0, shipped: 0, cancelled: 0, ...kept };
  },
});
