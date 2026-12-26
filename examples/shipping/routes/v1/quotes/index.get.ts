import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Quote, quoteFor } from '#lib/quotes';

/** GET /api/v1/quotes, also the MCP tool get_quote: the same answer for callers outside the account. */
export default defineHandler({
  description: 'Quote what shipping some units of a product costs.',
  permissions: [Scope.QUOTES_READ],
  mcp: 'get_quote',
  input: {
    sku: t.String({ description: 'The product.', maxLength: 60 }),
    quantity: t.Integer({ description: 'How many units.', minimum: 1, maximum: 100 }),
  },
  output: Quote,
  handler: ({ input }) => quoteFor(input.sku, input.quantity),
});
