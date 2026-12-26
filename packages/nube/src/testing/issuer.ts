/**
 * An authorization server for a project's tests: it signs access tokens and publishes its keys as the issuer of `tokens`
 * does, so the project's own `verifier.ts` decides who is admitted. It knows no identity provider.
 */
import { generateKeyPairSync, sign as signatureOf } from 'node:crypto';
import type { KeyObject } from 'node:crypto';

import { base64url } from 'jose';
import type { JWSHeaderParameters } from 'jose';

import type { Claims } from '../core/identity/principal';
import { nowMs } from '../core/internal/clock';

/** How long a token lives unless its claims say otherwise. */
const LIFE_SECONDS = 3600;
/** The header of an access token (RFC 9068), signed with the only key of its issuer. */
const HEADER = { alg: 'ES256', kid: 'test-key', typ: 'at+jwt' };

/** The two halves of a key pair. */
type KeyPair = Record<'publicKey' | 'privateKey', KeyObject>;
/**
 * One pair for each issuer, so what another one signed is refused as in production. A Worker keeps an issuer's keys for its
 * life, which in a test is that of its file, so each test of the file signs with the same.
 */
const keyPairs = new Map<string, KeyPair>();

/** The keys of an issuer, made once. */
const keyPairOf = (issuer: string): KeyPair => {
  const keys = keyPairs.get(issuer) ?? generateKeyPairSync('ec', { namedCurve: 'P-256' });
  keyPairs.set(issuer, keys);
  return keys;
};

/** Whoever answers a request of a test, or undefined for one it knows nothing of. */
export type TestAnswer = (request: Request) => Response | undefined | Promise<Response | undefined>;

/**
 * The `fetch` of a test: `answer` takes the requests it knows and `others` every other. Without `others`, a request to
 * anyone else fails as it does without a network.
 */
export const fetchOf =
  (answer: TestAnswer) =>
  (others?: (request: Request) => Response | Promise<Response>) =>
  async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    const known = await answer(request);
    if (!known && !others) {
      throw new TypeError(`Nothing answers ${request.method} ${request.url} in this test.`);
    }
    return known ?? (await others?.(request)) ?? new Response(null, { status: 404 });
  };

/**
 * An issuer, named exactly as `tokens.issuer` or `verifier.ts` names it. `jwksUri` is for a project that states where
 * the keys are, if it is not `<issuer>/.well-known/jwks.json`; otherwise the issuer's metadata says it.
 *
 * @see [docs/guides/authentication-and-scopes.md](https://github.com/getarbol/nube/blob/main/docs/guides/authentication-and-scopes.md#verify-a-token-yourself)
 * @example
 * const issuer = createTestIssuer('https://auth.example.test');
 * vi.stubGlobal('fetch', issuer.fetch());
 * const token = issuer.sign({ sub: 'user_1', client_id: 'client_web', aud: 'https://notes.example.test/api' });
 */
export const createTestIssuer = (
  issuer: string,
  options: {
    /** Where it publishes its keys: `<issuer>/.well-known/jwks.json` without it. */
    jwksUri?: string;
  } = {}
) => {
  const { publicKey, privateKey } = keyPairOf(issuer);
  const { origin, pathname } = new URL(issuer);
  const path = pathname.replace(/\/$/, '');
  const { jwksUri = `${origin}${path}/.well-known/jwks.json` } = options;
  const { alg, kid } = HEADER;
  const documents: Readonly<Record<string, object>> = {
    [`${origin}/.well-known/oauth-authorization-server${path}`]: { issuer, jwks_uri: jwksUri },
    [jwksUri]: { keys: [{ ...publicKey.export({ format: 'jwk' }), alg, kid, use: 'sig' }] },
  };
  const answer: TestAnswer = ({ url }) => {
    const document = documents[url];
    return document && Response.json(document);
  };
  return {
    issuer,
    /**
     * A signed token of an hour: a claim replaces `iss`, `iat` or `exp`, and one that is undefined is left out. `header` does
     * the same to its header, such as the `typ` of a provider whose tokens do not say `at+jwt`.
     */
    sign: (claims: Claims, header: JWSHeaderParameters = {}): string => {
      const now = Math.floor(nowMs() / 1000);
      const payload = { iss: issuer, iat: now, exp: now + LIFE_SECONDS, ...claims };
      const signed = [{ ...HEADER, ...header }, payload]
        .map((part) => base64url.encode(JSON.stringify(part)))
        .join('.');
      const signature = signatureOf('sha256', new TextEncoder().encode(signed), {
        key: privateKey,
        dsaEncoding: 'ieee-p1363',
      });
      return `${signed}.${base64url.encode(signature)}`;
    },
    /** The issuer's metadata and keys, or undefined for a request to anyone else. */
    answer,
    fetch: fetchOf(answer),
  };
};
