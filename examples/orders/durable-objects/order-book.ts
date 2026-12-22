import { DurableObject } from 'cloudflare:workers';

import type { Order } from '#lib/orders';

/** An order as its row keeps it. */
type OrderRow = { id: string; body: string };

const orderOf = ({ body }: OrderRow): Order => JSON.parse(body) as Order;

/**
 * One organization's orders, in a SQLite database of its own beside the code that reads it. Calls to it run one at a
 * time, so two changes of an order never race.
 */
export default class OrderBook extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, body TEXT NOT NULL)');
  }

  /** Keeps an order, new or changed. */
  save(order: Order): Order {
    this.ctx.storage.sql.exec(
      'INSERT INTO orders (id, body) VALUES (?1, ?2) ON CONFLICT (id) DO UPDATE SET body = ?2',
      order.id,
      JSON.stringify(order)
    );
    return order;
  }

  /** The order with an id, or undefined. */
  find(orderId: string): Order | undefined {
    return this.ctx.storage.sql
      .exec<OrderRow>('SELECT id, body FROM orders WHERE id = ?', orderId)
      .toArray()
      .map(orderOf)
      .at(0);
  }

  /** Every order, newest first: their ids sort by when they were made. */
  all(): Order[] {
    return this.ctx.storage.sql
      .exec<OrderRow>('SELECT id, body FROM orders ORDER BY id DESC')
      .toArray()
      .map(orderOf);
  }

  /** Moves an order to a status and answers it, or undefined when there is none. */
  move(orderId: string, status: Order['status']): Order | undefined {
    const order = this.find(orderId);
    return order && this.save({ ...order, status });
  }
}
