import { WorkerEntrypoint } from 'cloudflare:workers';

import { quoteFor } from '#lib/quotes';

import type { QuotesEntrypoint } from '../contract';

/** What the account's other Workers call over a Service Binding: a method, with no HTTP and no token between them. */
export default class Quotes extends WorkerEntrypoint<Env> implements QuotesEntrypoint {
  quote(sku: string, quantity: number) {
    return quoteFor(sku, quantity);
  }
}
