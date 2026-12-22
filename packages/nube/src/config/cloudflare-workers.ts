/**
 * `cloudflare:workers` for tests in Node, which Nube resolves under Vitest: the base classes of
 * entrypoints and Durable Objects keep the context and the bindings they are constructed with, and `tracing`
 * has no active span until a test installs `getActiveSpan`. Whatever else a test needs of the platform, it
 * passes in that context.
 */
/* oxlint-disable max-classes-per-file -- The module it stands in for exports each of these classes. */

/** A span, as a test installs one to read back its name, attributes, status and trace id. */
export interface RecordedSpan {
  setAttributes: (attributes: Record<string, unknown>) => void;
  updateName?: (name: string) => void;
  setStatus?: (status: { code: 'unset' | 'ok' | 'error'; message?: string }) => void;
  spanContext?: () => { traceId: string; spanId: string; traceFlags: number };
  recordException?: (error: Error) => void;
}

/** The base of a Worker's named entrypoints. */
export class WorkerEntrypoint<Env = unknown> {
  protected readonly ctx: unknown;
  protected readonly env: Env;
  constructor(ctx: unknown, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }
}

/** The base of a Worker's Durable Object classes. */
export class DurableObject<Env = unknown> {
  protected readonly ctx: unknown;
  protected readonly env: Env;
  constructor(ctx: unknown, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }
}

/** The base of objects passed by reference over RPC: a marker, with no members of its own to stand in for. */
// oxlint-disable-next-line typescript/no-extraneous-class -- code extends it; the runtime's has no public members.
export class RpcTarget {}

/** Native tracing: no active span until a test installs `getActiveSpan`, and none entered without `enterSpan`. */
export const tracing: {
  getActiveSpan?: () => RecordedSpan | undefined;
  enterSpan?: <T>(name: string, work: (span: RecordedSpan) => T) => T;
} = {};

/** The base of a Worker's Workflow classes. */
export class WorkflowEntrypoint<Env = unknown> {
  protected readonly ctx: unknown;
  protected readonly env: Env;
  constructor(ctx: unknown, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }
}

/** The Worker's own exports, which a test fills with what its code calls. */
export const exports: Record<string, unknown> = {};
