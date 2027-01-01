import { webhook } from '@arbol-ai/nube/webhook';

import { CreateLabResult } from '#lib/observations/schemas';

/** POST /hooks/lab-results: a result, signed with Standard Webhooks, wakes the request's run. */
export default webhook({
  secret: (env) => env.LAB_RESULTS_SECRET,
  event: CreateLabResult,
  async handle({ event: { serviceRequestId, ...labResult } }, env) {
    const labRequest = await env.PROCESS_LAB_REQUEST.get(serviceRequestId);
    await labRequest.sendEvent({ type: 'lab-result', payload: labResult });
    return new Response(null, { status: 204 });
  },
});
