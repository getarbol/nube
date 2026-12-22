import { defineTool, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { OrderId } from '#lib/orders';

/** The MCP tool describe_order, which only agents call: Workers AI writes the sentence. */
export default defineTool({
  description: "Describe one order's state in a sentence for its customer.",
  effect: 'read',
  permissions: [Scope.ORDERS_READ],
  input: { orderId: OrderId.schema },
  output: { sentence: t.String({ description: 'A sentence to send the customer.' }) },
  errors: ['ORDER_NOT_FOUND'],
  async handler({ input, env, auth, errors }) {
    const order = await env.ORDER_BOOK.getByName(auth.organizationId).find(input.orderId);
    if (!order) {
      throw errors.ORDER_NOT_FOUND();
    }
    const { sku, quantity, status } = order;
    const answer = await env.AI.run('@cf/zai-org/glm-4.7-flash', {
      messages: [
        { role: 'system', content: 'Write one friendly sentence. State only what you are given.' },
        { role: 'user', content: JSON.stringify({ sku, quantity, status }) },
      ],
    });
    return { sentence: answer.choices[0]?.message.content ?? '' };
  },
});
