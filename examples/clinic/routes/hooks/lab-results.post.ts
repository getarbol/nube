import { t } from '@arbol-ai/nube';
import { webhook } from '@arbol-ai/nube/webhook';

import { ServiceRequestId } from '#lib/records';

/** What the laboratory says. */
const LabResultSent = t.Object({
  serviceRequestId: ServiceRequestId.schema,
  value: t.String({ maxLength: 80 }),
  unit: t.Optional(t.String({ maxLength: 20 })),
});

/** POST /hooks/lab-results: a result, signed with Standard Webhooks, wakes the request's run. */
export default webhook({
  secret: (env) => env.LAB_RESULTS_SECRET,
  event: LabResultSent,
  async handle({ event: { serviceRequestId, ...labResult } }, env) {
    const labRequest = await env.PROCESS_LAB_REQUEST.get(serviceRequestId);
    await labRequest.sendEvent({ type: 'lab-result', payload: labResult });
    return new Response(null, { status: 204 });
  },
});
