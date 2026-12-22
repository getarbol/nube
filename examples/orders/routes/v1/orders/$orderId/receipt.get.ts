import { Attachment, defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { OrderId } from '#lib/orders';

/** GET /api/v1/orders/{orderId}/receipt: the file the Workflow left in R2, streamed. */
export default defineHandler({
  description: 'Download the receipt of a paid order.',
  permissions: [Scope.ORDERS_READ],
  input: { orderId: OrderId.schema },
  output: Attachment,
  http: { response: 'attachment' },
  errors: ['RECEIPT_NOT_READY'],
  async handler({ input, env, auth, errors }) {
    const receipt = await env.RECEIPTS.get(`${auth.organizationId}/${input.orderId}.txt`);
    if (!receipt) {
      throw errors.RECEIPT_NOT_READY();
    }
    return {
      body: receipt.body,
      contentType: 'text/plain',
      filename: `${input.orderId}.txt`,
      byteLength: receipt.size,
    };
  },
});
