/** Clerk's Backend API as identity asks it: one bounded JSON request with the instance's secret key. */
import { askService } from '../access/service';

/** Where Clerk answers, for every instance. */
const API = 'https://api.clerk.com/v1';
/** The version whose answers this entry reads: a later one changes nothing under a service in production. */
const API_VERSION = '2026-11-18';

/**
 * Whether an issuer is a development instance, whose Frontend API is at a host of Clerk's: `lcl.dev` in the
 * oldest.
 */
export const isDevelopment = (issuer: string): boolean => /\.(?:accounts|lcl)\.dev$/v.test(issuer);

/** The JSON object Clerk answers at a path, or `null` for what it does not know. With a `body` it is a POST. */
export type AskClerk = (path: string, body?: object) => Promise<Readonly<Record<string, unknown>> | null>;

/** Asks Clerk as the instance `key` belongs to. Every question here changes nothing, so it may be asked twice. */
export const clerkClient =
  (key: string, signal: AbortSignal): AskClerk =>
  async (path, body) =>
    await askService(
      `${API}${path}`,
      {
        method: body ? 'POST' : 'GET',
        headers: {
          authorization: `Bearer ${key}`,
          'content-type': 'application/json',
          'clerk-api-version': API_VERSION,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal,
      },
      { absent: [404], repeat: true },
    );
