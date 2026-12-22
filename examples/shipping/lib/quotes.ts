import { t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';

/** What shipping something costs. */
export const Quote = t.Object(
  {
    carrier: t.String({ description: 'Who carries it.' }),
    cents: t.Integer({ description: 'What it costs, in cents.' }),
  },
  { additionalProperties: false, $id: 'Quote' }
);
export type Quote = Static<typeof Quote>;

/** The quote for some units of a product: a fixed price, then one for each unit after the first. */
export const quoteFor = (_sku: string, quantity: number): Quote => ({
  carrier: quantity > 10 ? 'freight' : 'courier',
  cents: 500 + 150 * (quantity - 1),
});
