/** What a provider's entry asks its service with: one bounded JSON request that never follows a redirect. */
import { readJsonResponse } from '../core/http/json';
import { isRecord } from '../core/internal/checks';

/** The largest answer read from a policy service. */
const MAX_ANSWER_BYTES = 262_144;
/** The most pages a search reads, so one list never becomes an unbounded number of requests. */
const MAX_PAGES = 10;

/** The base of a policy service's API, which must be HTTPS: the credential travels to it. */
export const serviceUrl = (url: string): string => {
  const parsed = URL.parse(url);
  if (parsed?.protocol !== 'https:' || parsed.search || parsed.hash || parsed.username || parsed.password) {
    throw new TypeError(
      'A policy service is reached at an HTTPS URL without credentials, a query or a fragment.'
    );
  }
  return parsed.href.replace(/\/$/, '');
};

/**
 * The JSON object a service answers with a success, or `null` for a status in `absent`. Any other answer throws: the
 * service did not decide.
 */
export const askService = async (
  url: string,
  init: RequestInit & { signal: AbortSignal },
  absent: readonly number[] = []
): Promise<Readonly<Record<string, unknown>> | null> => {
  const response = await fetch(url, { ...init, redirect: 'manual' });
  if (absent.includes(response.status)) {
    await response.body?.cancel();
    return null;
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`${new URL(url).host} answered ${response.status}.`);
  }
  const answer = await readJsonResponse(response, { maxBytes: MAX_ANSWER_BYTES, signal: init.signal });
  if (!answer.ok || !isRecord(answer.value)) {
    throw new Error(`${new URL(url).host} answered no JSON object.`);
  }
  return answer.value;
};

/** The objects of a list the service answers, refused when there is no list: none is not the same as unknown. */
export const recordsOf = (list: unknown): Readonly<Record<string, unknown>>[] => {
  if (!Array.isArray(list) || !list.every(isRecord)) {
    throw new TypeError('The service answered no list.');
  }
  return list;
};

/** A decision, refused when it is anything but `true` or `false`. */
export const decisionOf = (decision: unknown): boolean => {
  if (typeof decision !== 'boolean') {
    throw new TypeError('The service answered no decision.');
  }
  return decision;
};

/** One page of a list: what it holds, and what asks for the next page when there is one. */
export interface Page<Found> {
  found: readonly Found[];
  next: string | undefined;
}

/** All a list holds, page by page. A list with more pages than are read throws, never answers a part. */
export const everyPage = async <Found>(
  pageAt: (cursor: string | undefined) => Promise<Page<Found>>
): Promise<Found[]> => {
  const all: Found[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { found, next } = await pageAt(cursor);
    all.push(...found);
    if (!next) {
      return all;
    }
    cursor = next;
  }
  throw new RangeError('The service holds more than one list reads: narrow it by its parent.');
};
