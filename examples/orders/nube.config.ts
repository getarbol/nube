import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

/**
 * An orders service that uses each piece of Cloudflare's platform once. Its Durable Object, its Workflow, its queue,
 * its schedule and its address need nothing here: Nube reads them from their files.
 */
export default defineConfig({
  origin: 'https://orders.example.com',
  compatibilityDate: '2026-12-21',
  // Workers AI runs on Cloudflare alone. Remove this once you ran `cf auth login`, and `vp dev` calls it there.
  remoteBindings: false,
  // Skills agents read, which change in the bucket without a deployment.
  mcp: { skillsBucket: 'SKILLS', skillTool: 'read_skill' },
  env: {
    // Stores the first deployment creates.
    SUMMARIES: bindings.kv(),
    RECEIPTS: bindings.r2({ name: 'orders-receipts' }),
    SKILLS: bindings.r2({ name: 'orders-skills' }),
    SALES: bindings.analyticsEngineDataset({ name: 'orders-sales' }),
    // Services of the account.
    EMAIL: bindings.sendEmail(),
    AI: bindings.ai(),
    PAYMENTS_SECRET: bindings.secret(),
    // Another Worker, called by its entrypoint: no HTTP, no token, and its methods typed.
    SHIPPING: bindings.worker({ worker: 'shipping', exportName: 'Quotes' }),
  },
  environments: {
    // Each branch's Preview, with stores of its own. No Service Binding, queue or Workflow reaches one, so an order waits there.
    preview: {
      env: { SALES: bindings.analyticsEngineDataset({ name: 'orders-preview-sales' }), SHIPPING: false },
    },
  },
});
