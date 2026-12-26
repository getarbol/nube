/**
 * The public origin of a request, which discovery, OpenAPI, MCP and token audiences name. Only the request says
 * whether it reached the custom domain, workers.dev or a Preview.
 */

/** The hosts a development server answers over plain HTTP, such as `vp dev` at `http://localhost:5173`. */
export const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

/** The origin a request reached. A loopback host keeps its scheme, and any other is named by its HTTPS origin. */
export const requestOrigin = (url: URL): string => {
  if (url.protocol === 'http:' && !LOOPBACK_HOSTS.has(url.hostname)) {
    return `https://${url.host}`;
  }
  return url.origin;
};

/**
 * The origin a Worker names: its configured one, else the one the request reached. A deployed Worker keeps its own,
 * since the caller of a Service Binding writes the URL it sends.
 */
export const publicOrigin = (url: URL, pinned: string | undefined): string => {
  if (pinned !== undefined) {
    return pinned;
  }
  return requestOrigin(url);
};

/** The origin a Worker always names, its configured one, or undefined when it names each request's. */
export const pinnedOrigin = (manifest: { origin: string; requestOrigin?: boolean }): string | undefined =>
  manifest.requestOrigin === true ? undefined : manifest.origin;
