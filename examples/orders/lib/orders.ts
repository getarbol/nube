import { defineId, t, Timestamp } from '@arbol-ai/nube';
import type { StaticEncode } from '@arbol-ai/nube';

export const OrderId = defineId('order');

/** Where an order is on its way to the customer. */
export const OrderStatus = t.Union(
  [t.Literal('placed'), t.Literal('paid'), t.Literal('shipped'), t.Literal('cancelled')],
  { description: 'Where the order is.' }
);

/** An order as the API answers it. */
export const Order = t.Object(
  {
    id: OrderId.schema,
    object: OrderId.object,
    sku: t.String({ description: 'The product ordered.', examples: ['coffee-250g'] }),
    quantity: t.Integer({ description: 'How many units.' }),
    status: OrderStatus,
    placedAt: t.With(Timestamp, { description: 'When it was placed.' }),
  },
  { $id: 'Order' }
);
/** An order in JSON, as the order book keeps it and a route answers it. */
export type Order = StaticEncode<typeof Order>;

/** What a customer chooses. */
export type OrderLine = Pick<Order, 'sku' | 'quantity'>;

/** A new order for a line. */
export const placedOrder = (line: OrderLine): Order => ({
  ...line,
  id: OrderId.create(),
  object: 'order',
  status: 'placed',
  placedAt: Temporal.Now.instant().toString(),
});

/** How many orders are in each status, for the nightly summary. */
export const countByStatus = (orders: readonly Order[]): Partial<Record<Order['status'], number>> =>
  Object.fromEntries(
    Object.entries(Object.groupBy(orders, ({ status }) => status)).map(([status, found]) => [
      status,
      found.length,
    ])
  );
