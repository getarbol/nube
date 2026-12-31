import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

/**
 * An integration with one payer: it asks the payer's portal and answers in the words every payer shares. It
 * stores nothing.
 */
export default defineConfig({
  origin: 'https://payer.example.com',
  compatibilityDate: '2026-12-21',
  env: { PAYER_API_KEY: bindings.secret() },
  // Each branch's Preview takes everything as production does.
  environments: { preview: {} },
});
