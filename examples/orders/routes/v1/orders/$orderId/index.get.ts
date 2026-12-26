import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Order, OrderId } from '#lib/orders';

/** GET /api/v1/orders/{orderId}, also the MCP tool get_order. */
export default defineHandler({
  description: 'Read one order and where it is.',
  permissions: [Scope.ORDERS_READ],
  mcp: 'get_order',
  input: { orderId: OrderId.schema },
  output: Order,
  errors: ['ORDER_NOT_FOUND'],
  async handler({ input, env, auth, errors }) {
    const order = await env.ORDER_BOOK.getByName(auth.organizationId).find(input.orderId);
    if (!order) {
      throw errors.ORDER_NOT_FOUND();
    }
    return order;
  },
});
