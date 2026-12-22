import type { Quote } from '#lib/quotes';

/** What the `Quotes` entrypoint answers, for the Workers that bind it: types alone, so none of its code travels. */
export interface QuotesEntrypoint extends Rpc.WorkerEntrypointBranded {
  quote: (sku: string, quantity: number) => Quote;
}
