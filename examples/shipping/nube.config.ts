import { defineConfig } from '@arbol-ai/nube/config';

/** The shipping service: an HTTP API for anyone with a token, and an entrypoint for the account's own Workers. */
export default defineConfig({
  origin: 'https://shipping.example.com',
  compatibilityDate: '2026-12-21',
  // Each branch's Preview takes everything as production does.
  environments: { preview: {} },
});
