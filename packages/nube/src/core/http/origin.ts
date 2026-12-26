/**
 * The public origin of the request a Worker answers: what its discovery documents, OpenAPI `servers`, MCP
 * resources and token audiences name at runtime. Cloudflare routes a request to a Worker by its hostname, so
 * the request's own origin is always one of the Worker's hosts: production's custom domain or route, its
 * `workers.dev` subdomain, or one Worker Preview's URL. Nothing else tells a Worker which of them it answers:
 * Workers Builds injects no deployment URL, and the version metadata binding holds only an id, a tag and a
 * timestamp.
 */

/** The hosts a development server answers over plain HTTP, such as `vp dev` at `http://localhost:5173`. */
export const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * The origin a request reached, such as `https://feature-x-notes.acme.workers.dev`. A loopback host keeps
 * its scheme, so `vp dev` and tests answer at `http://localhost:<port>`; any other host is named by its HTTPS
 * origin, since a Worker's public hosts are HTTPS and a request that arrived over plain HTTP names the same
 * resource.
 */
export const requestOrigin = (url: URL): string => {
  if (url.protocol === 'http:' && !LOOPBACK_HOSTS.has(url.hostname)) {
    return `https://${url.host}`;
  }
  return url.origin;
};

/**
 * The origin a Worker names on a request: its configured `origin` when it is pinned, else the origin the request
 * reached. A Service Binding's caller writes the URL it sends, so the host it names is the caller's choice; a
 * deployed Worker, which Service Bindings reach, therefore keeps its configured origin. A Worker Preview, which
 * no Service Binding reaches and whose URL no build knows, and `vp dev` name the request's.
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
