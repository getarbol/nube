import type { QuotesEntrypoint } from 'shipping/contract';

declare global {
  namespace Cloudflare {
    /** What nube.config.ts cannot say of a binding: the methods of another Worker's entrypoint. */
    interface Env {
      SHIPPING: Service<QuotesEntrypoint>;
    }
  }
}
