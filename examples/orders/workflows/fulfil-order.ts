import { WorkflowEntrypoint } from 'cloudflare:workers';
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';

/** What a run starts from: ids, never the order itself. */
interface FulfilOrderParams {
  organizationId: string;
  orderId: string;
}

/**
 * Ships an order once it is paid. A run lasts as long as it takes: each step is retried until it succeeds and never
 * runs again after that, whatever is deployed or fails in between.
 */
export default class FulfilOrder extends WorkflowEntrypoint<Env, FulfilOrderParams> {
  override async run({ payload }: Readonly<WorkflowEvent<FulfilOrderParams>>, step: WorkflowStep) {
    const { organizationId, orderId } = payload;
    // Costs nothing while it waits. routes/hooks/payments.post.ts sends the event.
    const payment = await step.waitForEvent<{ reference: string }>('wait for the payment', {
      type: 'payment',
      timeout: '3 days',
    });
    const { sku, quantity } = await step.do('mark it paid', async () => {
      const order = await this.env.ORDER_BOOK.getByName(organizationId).move(orderId, 'paid');
      if (!order) {
        throw new Error('The order is gone.');
      }
      // A step's answer is stored: keep what later steps read, and no more.
      return { sku: order.sku, quantity: order.quantity };
    });
    const { carrier, cents } = await step.do(
      'book the carrier',
      { retries: { limit: 5, delay: '10 seconds', backoff: 'exponential' } },
      async () => {
        const quote = await this.env.SHIPPING.quote(sku, quantity);
        return { carrier: quote.carrier, cents: quote.cents };
      }
    );
    await step.do('write the receipt', async () => {
      const receipt = `Order ${orderId}\n${quantity} x ${sku}\nShipping ${cents} cents\nPaid ${payment.payload.reference}\n`;
      await this.env.RECEIPTS.put(`${organizationId}/${orderId}.txt`, receipt);
    });
    await step.do('mark it shipped', async () => {
      await this.env.ORDER_BOOK.getByName(organizationId).move(orderId, 'shipped');
    });
    await step.do('tell the team', async () => {
      await this.env.NOTIFICATIONS.send({ kind: 'shipped', organizationId, orderId });
    });
    return { orderId, carrier };
  }
}
