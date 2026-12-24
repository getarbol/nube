/** What an address that keeps presenting unknown keys costs, and when it has to wait. */
import { sha256Hex } from '../internal/identifiers';

/** A Workers rate limiting binding, as the handler asks it. */
export interface Limiter {
  limit: (input: { key: string; delta?: number }) => Promise<{ success: boolean }>;
}

/** The longest period Cloudflare counts over, which is how long an address over the limit waits. */
const WAIT_MS = 60_000;
/** How many addresses, and how many keys, an isolate remembers: past it, the oldest is forgotten. */
const CAPACITY = 1024;
/**
 * The address every Worker of another zone calls from, whoever runs it, so it says nothing of who calls:
 * https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip-in-worker-subrequests.
 */
const WORKERS_ADDRESS = '2a06:98c0:3600::103';

/** The block one customer of a network is given: an IPv4 address, or the first 64 bits of an IPv6 one. */
const blockOf = (address: string): string => {
  const [head = ''] = address.split('::');
  return address.includes(':') ? [...head.split(':'), '', '', ''].slice(0, 4).join(':') : address;
};

/** Keeps an entry as the newest one, and forgets the oldest past the capacity. */
const remember = <V>(kept: Map<string, V>, key: string, value: V): void => {
  kept.delete(key);
  kept.set(key, value);
  const [oldest] = kept.keys();
  if (kept.size > CAPACITY && oldest !== undefined) {
    kept.delete(oldest);
  }
};

/** The address a request came from, or null when it is unknown or the one that Workers share. */
export const callerAddress = ({ headers }: Request): string | null => {
  const address = headers.get('cf-connecting-ip');
  return address === WORKERS_ADDRESS ? null : address;
};

/**
 * Counts the unknown keys each address presents. Only whoever issued a key can tell that it does not know it, so each
 * invented one spends a call every admitted caller needs. A key that is known never counts against its address, which
 * may be a server many organizations call from, and one admitted before is looked at even while its address waits.
 */
export const createRefusedKeys = () => {
  const waiting = new Map<string, number>();
  /** The digests of the keys admitted last, never a key. They only spare a wait: each key is verified on every call. */
  const admitted = new Map<string, true>();
  return {
    /** Whether an address presented too many and has to wait before a key not admitted before is looked at. */
    waits: async (address: string, key: string): Promise<boolean> =>
      (waiting.get(blockOf(address)) ?? 0) > Date.now() && !admitted.has(await sha256Hex(key)),
    admit: async (key: string): Promise<void> => remember(admitted, await sha256Hex(key), true),
    refuse: async (address: string, key: string, limiter: Limiter): Promise<void> => {
      admitted.delete(await sha256Hex(key));
      const block = blockOf(address);
      const { success } = await limiter.limit({ key: await sha256Hex(`refused:${block}`) });
      if (!success) {
        remember(waiting, block, Date.now() + WAIT_MS);
      }
    },
  };
};
