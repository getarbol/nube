/**
 * `@arbol-ai/nube/portal`: a session with a website that has no API. It keeps the site's cookies as a browser
 * does, and goes only where the project admits.
 */
import type { CookieJar, SerializedCookieJar } from 'tough-cookie';

import { readBodyBytes } from '../core/http/read-body';
import { UpstreamError } from '../fetch';
import type { UpstreamReason } from '../fetch';

/** How long a request waits and how much it reads, unless the session or the visit says otherwise. */
const DEFAULTS = { timeoutMs: 15_000, maxBytes: 4 * 1024 * 1024 };
/** The statuses that send a browser to another address. */
const REDIRECTS: ReadonlySet<number> = new Set([301, 302, 303, 307, 308]);
/** Those of them that ask it to send the same body there. */
const REPEATS_BODY: ReadonlySet<number> = new Set([307, 308]);

/** The website, and how it is visited. */
export interface PortalOptions {
  /** Where it answers, `https://portal.acme.example`. The path of a visit is read against it. */
  origin: string;
  /**
   * Whether a visit may reach an address: only those of `origin` by default. It is asked before anything is
   * sent, so no cookie or password leaves for another site.
   */
  admits?: (url: URL) => boolean;
  /** What every request sends, such as its `user-agent`. */
  headers?: HeadersInit;
  /**
   * The longest each request waits for its whole answer, in milliseconds.
   *
   * @default 15_000
   */
  timeoutMs?: number;
  /**
   * The largest answer a request reads, in bytes: 4 MiB.
   *
   * @default 4_194_304
   */
  maxBytes?: number;
  /** Ends the session: `AbortSignal.timeout(45_000)` gives all its visits that long together. */
  signal?: AbortSignal;
  /** The cookies an earlier session left, as its `cookies()` answered them. */
  cookies?: SerializedCookieJar;
  /** What sends the requests when it is not this Worker: the `fetch` of a container or of a Service Binding. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

/** One visit. */
export interface VisitOptions extends Pick<PortalOptions, 'headers' | 'maxBytes' | 'timeoutMs'> {
  /** What a form sends, `new URLSearchParams({ user, password })`. A visit with one is a `POST`. */
  body?: BodyInit;
  /** The method, when the body does not say it. */
  method?: 'GET' | 'POST';
  /**
   * How many redirects it follows, each with a `GET` that sends only the session's headers.
   *
   * @default 0
   */
  follow?: number;
}

/** What the website answered, whatever its status. */
export interface Page {
  /** What it answered: a 404 or a 500 is a page too, and throws nothing. */
  readonly status: number;
  /** The address that answered, after the redirects the visit followed. */
  readonly url: URL;
  /** Those of the last answer. The session has kept its cookies. */
  readonly headers: Headers;
  /** Where it sends the browser, when the visit did not go there. */
  readonly redirect: URL | undefined;
  /** What it answered; nothing for a redirect. */
  readonly bytes: Uint8Array<ArrayBuffer>;
  /** The same as text, in the charset its headers name or in UTF-8. */
  readonly text: string;
}

/** A session with a website. */
export interface PortalSession {
  /**
   * Opens a page or sends a form, once. It throws an `UpstreamError` when no whole answer comes, and its
   * `isOutcomeUnknown` says that the website may have taken the form.
   */
  readonly visit: (path: string, options?: VisitOptions) => Promise<Page>;
  /**
   * The cookies it keeps, for a later session to go on with. They open the account: guard them as its
   * password.
   */
  readonly cookies: () => SerializedCookieJar | undefined;
}

/** A page's text in the charset its headers name. A name no decoder knows reads as UTF-8. */
const decodeText = (bytes: Uint8Array, contentType: string | null): string => {
  const charset = /charset=["']?([^"';\s]+)/iv.exec(contentType ?? '')?.[1];
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
};

/**
 * Opens a session with a website. Nothing is sent until its first visit.
 *
 * @example
 *   const { visit } = portalSession({
 *     origin: 'https://portal.acme.example',
 *     signal: AbortSignal.timeout(45_000),
 *   });
 *   await visit('/login');
 *   const home = await visit('/login', { body: new URLSearchParams({ user, password }) });
 *   if (home.redirect?.pathname !== '/home') {
 *     throw errors.CREDENTIALS_REJECTED();
 *   }
 *
 * @see [docs/guides/provider-integrations.md](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md)
 */
export const portalSession = (portal: PortalOptions): PortalSession => {
  let jar: CookieJar | undefined;
  const home = new URL(portal.origin);
  const { admits = (url: URL) => url.origin === home.origin } = portal;
  const { fetch: send = (url: string, init: RequestInit) => fetch(url, init) } = portal;

  /**
   * The session's cookies. Its package holds the list of public domains, which weighs more than the rest of
   * an integration, so the first visit loads it and not the start of the Worker.
   */
  const openJar = async (): Promise<CookieJar> => {
    const { CookieJar: Jar } = await import('tough-cookie');
    jar ??= portal.cookies ? Jar.deserializeSync(portal.cookies) : new Jar();
    return jar;
  };

  /** The address of a request, refused before anything is sent when the project does not admit it. */
  const admitted = (url: URL | null, status?: number): URL => {
    if (!url || url.username || url.password || !admits(url)) {
      throw new UpstreamError('refused', { status, reason: 'not_admitted' });
    }
    return url;
  };

  /**
   * What every request sends: the session's headers, the visit's over them and the cookies that its address
   * is owed.
   */
  const writeHeaders = (cookies: string, own?: HeadersInit): Headers => {
    const headers = new Headers(portal.headers);
    for (const [name, value] of new Headers(own)) {
      headers.set(name, value);
    }
    if (cookies) {
      headers.set('cookie', cookies);
    }
    return headers;
  };

  /** One request and its whole answer. */
  const request = async (url: URL, visit: VisitOptions): Promise<Page> => {
    const { body = null, method = body === null ? 'GET' : 'POST' } = visit;
    const deadline = AbortSignal.timeout(visit.timeoutMs ?? portal.timeoutMs ?? DEFAULTS.timeoutMs);
    const signal = portal.signal ? AbortSignal.any([deadline, portal.signal]) : deadline;
    const unanswered = (detail: { cause: unknown } | { reason: UpstreamReason }) =>
      new UpstreamError(signal.aborted ? 'timeout' : 'unreachable', { method, ...detail });
    const kept = await openJar();
    let response: Response;
    try {
      const headers = writeHeaders(kept.getCookieStringSync(url.href), visit.headers);
      response = await send(url.href, { method, headers, body, redirect: 'manual', signal });
    } catch (error) {
      throw unanswered({ cause: error });
    }
    const { status, headers } = response;
    for (const cookie of headers.getSetCookie()) {
      // A browser drops a cookie it may not keep, such as another site's, and goes on.
      kept.setCookieSync(cookie, url.href, { ignoreError: true });
    }
    const location = REDIRECTS.has(status) ? headers.get('location') : null;
    if (location !== null) {
      await response.body?.cancel().catch(() => {});
      return {
        status,
        url,
        headers,
        redirect: URL.parse(location, url) ?? undefined,
        bytes: new Uint8Array(0),
        text: '',
      };
    }
    const maxBytes = visit.maxBytes ?? portal.maxBytes ?? DEFAULTS.maxBytes;
    const content = await readBodyBytes(response, { maxBytes, signal });
    if (!content.ok) {
      const { reason } = content.error.data;
      throw reason === 'too_large'
        ? new UpstreamError('unreadable', { method, status, reason })
        : unanswered({ reason });
    }
    const bytes = content.value;
    return {
      status,
      url,
      headers,
      redirect: undefined,
      bytes,
      get text() {
        return decodeText(bytes, headers.get('content-type'));
      },
    };
  };

  return {
    async visit(path, { follow = 0, ...first } = {}) {
      let page = await request(admitted(URL.parse(path, home)), first);
      if (follow > 0 && first.body !== undefined && REPEATS_BODY.has(page.status)) {
        // A password is sent once, to the address it was written for.
        throw new UpstreamError('refused', {
          method: 'POST',
          status: page.status,
          reason: 'form_redirected',
        });
      }
      const { body: _body, method: _method, headers: _headers, ...limits } = first;
      for (let left = follow; left > 0 && page.redirect; left -= 1) {
        page = await request(admitted(page.redirect, page.status), limits);
      }
      return page;
    },
    cookies: () => (jar ? jar.serializeSync() : portal.cookies),
  };
};
