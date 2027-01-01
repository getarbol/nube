import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

/**
 * A clinic's health records in FHIR, with each piece of Cloudflare's platform used once. Its Durable Object,
 * its Workflow, its queue, its schedule and its address need nothing here: Nube reads them from their files.
 */
export default defineConfig({
  origin: 'https://clinic.example.com',
  compatibilityDate: '2026-12-21',
  // `patients.list` and `encounters.summary.get`, in OpenAPI and in the client.
  resourceNames: true,
  // Every log, invocation and trace is kept, with the query of each address.
  observability: {
    enabled: false,
    headSamplingRate: 1,
    redactQueryString: false,
    logs: { enabled: true, headSamplingRate: 1, invocationLogs: true, persist: true },
    traces: { enabled: true, headSamplingRate: 1, persist: true },
    issues: { enabled: true },
  },
  // Workers AI runs on Cloudflare alone. Remove this once you ran `cf auth login`, and `vp dev` calls it there.
  remoteBindings: false,
  // Skills agents read, which change in the bucket without a deployment.
  mcp: { skillsBucket: 'SKILLS', skillTool: 'read_skill' },
  // Usage waits in a queue, which sends it again when meter.ts fails.
  meter: { queue: true },
  env: {
    // Stores the first deployment creates.
    SUMMARIES: bindings.kv(),
    REPORTS: bindings.r2({ name: 'clinic-reports' }),
    SKILLS: bindings.r2({ name: 'clinic-skills' }),
    ACTIVITY: bindings.analyticsEngineDataset({ name: 'clinic-activity' }),
    // Services of the account.
    EMAIL: bindings.sendEmail(),
    AI: bindings.ai(),
    // Another Worker, called by its HTTP API without leaving Cloudflare.
    PAYER: bindings.worker({ worker: 'payer' }),
    PAYER_API_KEY: bindings.secret(),
    CLINIC_API_KEY: bindings.secret(),
    LAB_RESULTS_SECRET: bindings.secret(),
  },
  environments: {
    // Each branch's Preview, with buckets and a dataset of its own. It runs no schedule, so it keeps no summary.
    preview: {
      env: {
        ACTIVITY: bindings.analyticsEngineDataset({ name: 'clinic-preview-activity' }),
        SUMMARIES: false,
      },
    },
  },
});
