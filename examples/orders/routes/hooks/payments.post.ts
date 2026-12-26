import { t } from '@arbol-ai/nube';
import { webhook } from '@arbol-ai/nube/webhook';

import { OrderId } from '#lib/orders';

/** What the payment provider says. */
const Payment = t.Object({ orderId: OrderId.schema, reference: t.String({ maxLength: 80 }) });

/** POST /hooks/payments: a payment, signed with Standard Webhooks, wakes the order's run. */
export default webhook({
  secret: (env) => env.PAYMENTS_SECRET,
  event: Payment,
  async handle({ event }, env) {
    const fulfilment = await env.FULFIL_ORDER.get(event.orderId);
    await fulfilment.sendEvent({ type: 'payment', payload: { reference: event.reference } });
    return new Response(null, { status: 204 });
  },
});
