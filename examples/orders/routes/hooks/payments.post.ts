import { t } from '@arbol-ai/nube';
import { readSchema } from '@arbol-ai/nube/schemas';
import { webhook } from '@arbol-ai/nube/webhook';

import { OrderId } from '#lib/orders';

/** What the payment provider says. */
const Payment = t.Object({ orderId: OrderId.schema, reference: t.String({ maxLength: 80 }) });

/** POST /hooks/payments: a payment, signed with Standard Webhooks, wakes the order's run. */
export default webhook({
  secret: (env) => env.PAYMENTS_SECRET,
  async handle({ json }, env) {
    const { orderId, reference } = readSchema(Payment, json());
    const fulfilment = await env.FULFIL_ORDER.get(orderId);
    await fulfilment.sendEvent({ type: 'payment', payload: { reference } });
    return new Response(null, { status: 204 });
  },
});
