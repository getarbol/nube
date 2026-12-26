import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Order, placedOrder } from '#lib/orders';

/** POST /api/v1/orders, also the MCP tool place_order: keeps the order and starts its fulfilment. */
export default defineHandler({
  description: 'Place an order for one product. It ships once it is paid.',
  permissions: [Scope.ORDERS_PLACE],
  mcp: 'place_order',
  input: {
    sku: t.String({ description: 'The product to order.', maxLength: 60 }),
    quantity: t.Integer({ description: 'How many units.', minimum: 1, maximum: 100 }),
  },
  output: Order,
  http: { successStatus: 201 },
  async handler({ input, env, auth, background }) {
    const { organizationId } = auth;
    const order = await env.ORDER_BOOK.getByName(organizationId).save(placedOrder(input));
    // The run takes the order's id, so the payment that arrives later finds it.
    await env.FULFIL_ORDER.create({ id: order.id, params: { organizationId, orderId: order.id } });
    // After the response: the nightly summary counts the organizations it finds here.
    background?.waitUntil(env.SUMMARIES.put(`organizations/${organizationId}`, order.placedAt));
    env.SALES.writeDataPoint({ indexes: [organizationId], blobs: [order.sku], doubles: [order.quantity] });
    return order;
  },
});
