/**
 * `@arbol-ai/nube/mcp`: the MCP transport. It serves the operations that declare `mcp` as tools over
 * Streamable HTTP, through a server the official SDK builds for each request. The SDK loads on the first MCP
 * request, so the Worker's other requests never evaluate it.
 */
import type { HttpTransport } from '../core/http/dispatcher';

/** The MCP transport, for `createWorker(app, { transports: [mcp()] })`. */
export const mcp = (options: { path?: string; scope?: false | string } = {}): HttpTransport => ({
  protocol: 'mcp',
  path: options.path ?? '/mcp',
  scope: (namespace) => options.scope ?? `${namespace}:mcp:use`,
  // One call carries one operation's input: admit the largest body any of the caller's tools accepts,
  // then hold each call to its own operation's limit, as HTTP does.
  maxBodyBytes: (operations, fallback) =>
    Math.max(fallback, ...operations.flatMap(([, op]) => (op.mcp ? [op.maxBodyBytes ?? fallback] : []))),
  async handle(context) {
    const { handleMcp } = await import('./server');
    return await handleMcp(context);
  },
});
