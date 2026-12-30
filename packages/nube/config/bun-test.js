import { mock } from 'bun:test';

// In-process tests use the same classes and tracing stand-in as the Node suite.
mock.module('cloudflare:workers', () => import('../dist/config/cloudflare-workers.js'));
