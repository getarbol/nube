/** What a provider's entry asks its service with: one bounded JSON request that never follows a redirect. */
import { readJsonResponse } from '../core/http/json';
import { LOOPBACK_HOSTS } from '../core/http/origin';
import { isRecord, ProjectError } from '../core/internal/checks';
import { LongListError } from './long-list';

/**
 * The largest answer read from a policy service: a page of a hundred people, each with all that it knows of
 * them.
 */
const MAX_ANSWER_BYTES = 1_048_576;
/** The most pages a search reads, so one list never becomes an unbounded number of requests. */
const MAX_PAGES = 10;
/** What a service, or whatever stands before it, answers while it is out of reach: nothing was decided. */
const OUT_OF_REACH: ReadonlySet<number> = new Set([502, 503, 504]);

/** What a service answers a request whose credential it does not take, or that lacks a permission. */
const REFUSES_CREDENTIAL: ReadonlySet<number> = new Set([401, 403]);

/**
 * The service did not answer, which passes in a moment as often as not. Its message names nothing but the
 * service.
 */
class OutOfReachError extends ProjectError {
  override readonly name = 'OutOfReachError';
}

/**
 * The base of a policy service's API, which is HTTPS unless it is on this machine: the credential travels to
 * it.
 */
export const serviceUrl = (url: string): string => {
  const parsed = URL.parse(url);
  const isLocal = parsed?.protocol === 'http:' && LOOPBACK_HOSTS.has(parsed.hostname);
  if (
    !parsed ||
    !(parsed.protocol === 'https:' || isLocal) ||
    parsed.search ||
    parsed.hash ||
    parsed.username ||
    parsed.password
  ) {
    throw new ProjectError(
      'A policy service is reached at an HTTPS URL without credentials, a query or a fragment, or at an HTTP one on this machine.',
    );
  }
  return parsed.href.replace(/\/$/v, '');
};

/** A request to a service and the time its answer may take. */
type ServiceRequest = RequestInit & { signal: AbortSignal };
/**
 * The JSON object a service answers, empty when it has nothing to say, or `null` for what it says is not
 * there.
 */
type ServiceAnswer = Readonly<Record<string, unknown>> | null;

/**
 * The error of a status that decides nothing, whose message a log may hold: the service, its status and what
 * to look at.
 */
const createRefusal = (host: string, status: number): Error => {
  const message = `${host} answered ${status}.`;
  if (OUT_OF_REACH.has(status)) {
    return new OutOfReachError(message);
  }
  const advice = REFUSES_CREDENTIAL.has(status) ? ' Check the credential this Worker sends it.' : '';
  return new ProjectError(`${message}${advice}`);
};

/** How a service is asked, beside the request itself. */
interface Asking {
  /** The statuses that say there is nothing there, which answer `null`. */
  absent?: readonly number[];
  /**
   * Whether to ask once more, within the same time, when the service is out of reach. A GET is by default. A
   * POST says so when it changes nothing, and whoever asks again on its own says not to.
   */
  repeat?: boolean | undefined;
  /** Told that the service does not take the credential, for whoever keeps one to let go of it. */
  onCredentialRefused?: () => void;
}

/** Asks once. A service out of reach throws `OutOfReachError`, unless the time to answer is over. */
const askOnce = async (
  url: string,
  init: ServiceRequest,
  { absent = [], onCredentialRefused }: Asking,
): Promise<ServiceAnswer> => {
  const { host } = new URL(url);
  const response = await fetch(url, { ...init, redirect: 'manual' }).catch((error: unknown) => {
    init.signal.throwIfAborted();
    throw new OutOfReachError(`${host} did not answer.`, { cause: error });
  });
  if (absent.includes(response.status)) {
    await response.body?.cancel();
    return null;
  }
  if (!response.ok) {
    await response.body?.cancel();
    if (REFUSES_CREDENTIAL.has(response.status)) {
      onCredentialRefused?.();
    }
    throw createRefusal(host, response.status);
  }
  if (response.status === 204) {
    return {};
  }
  const answer = await readJsonResponse(response, { maxBytes: MAX_ANSWER_BYTES, signal: init.signal });
  const reason = answer.ok ? undefined : answer.error.data?.reason;
  if (reason === 'read_failed') {
    throw new OutOfReachError(`${host} broke off its answer.`);
  }
  if (reason === 'too_large') {
    throw new ProjectError(`${host} answered more than ${MAX_ANSWER_BYTES} bytes at once.`);
  }
  if (!answer.ok || !isRecord(answer.value)) {
    throw new ProjectError(`${host} answered no JSON object.`);
  }
  return answer.value;
};

/**
 * The JSON object a service answers with a success, or `null` for a status in `absent`. Any other answer
 * throws: the service did not decide.
 */
export const askService = async (
  url: string,
  init: ServiceRequest,
  { repeat = (init.method ?? 'GET') === 'GET', ...asking }: Asking = {},
): Promise<ServiceAnswer> => {
  try {
    return await askOnce(url, init, asking);
  } catch (error) {
    if (repeat && error instanceof OutOfReachError) {
      return await askOnce(url, init, asking);
    }
    throw error;
  }
};

/** The objects of a list the service answers, refused when there is no list: none is not the same as unknown. */
export const readRecords = (list: unknown): Readonly<Record<string, unknown>>[] => {
  if (!Array.isArray(list) || !list.every(isRecord)) {
    throw new ProjectError('The service answered no list.');
  }
  return list;
};

/** A decision, refused when it is anything but `true` or `false`. */
export const readDecision = (decision: unknown): boolean => {
  if (typeof decision !== 'boolean') {
    throw new ProjectError('The service answered no decision.');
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
  readPage: (cursor: string | undefined) => Promise<Page<Found>>,
): Promise<Found[]> => {
  const all: Found[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { found, next } = await readPage(cursor);
    all.push(...found);
    if (!next) {
      return all;
    }
    cursor = next;
  }
  throw new LongListError('The service holds more than one list reads: narrow it by its parent.');
};
