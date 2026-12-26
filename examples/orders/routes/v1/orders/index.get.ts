import { defineHandler, List, ListQuery, sliceList } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Order, OrderId } from '#lib/orders';

/** GET /api/v1/orders, also the MCP tool list_orders: the organization's orders, a page at a time. */
export default defineHandler({
  description: "List the organization's orders, newest first.",
  permissions: [Scope.ORDERS_READ],
  mcp: 'list_orders',
  input: ListQuery(OrderId.schema),
  output: List(Order),
  async handler({ input, env, auth }) {
    return sliceList(await env.ORDER_BOOK.getByName(auth.organizationId).all(), input);
  },
});
