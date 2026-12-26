/**
 * `@arbol-ai/nube/encryption`: keeps in your own database the credentials your customers give you. `encrypt` makes of one a
 * text that only a key of the project opens, and only for the owner it was encrypted for. The text is a JWE (RFC 7516), so
 * any library of the standard reads it.
 */
import { EncryptJWT, jwtDecrypt } from 'jose';

import { ProjectError, refuseMistake } from '../core/internal/checks';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';

export type { Secret } from '../core/internal/secrets';

/** AES-256-GCM with the key itself, in the words of JWE. */
const HEADER = { alg: 'dir', enc: 'A256GCM' } as const;

/** What encrypts a credential, and whose it is. */
export interface EncryptionOptions {
  /** A secret of 32 random characters or more, as `openssl rand -base64 32` writes, or its Secrets Store binding. */
  key: Secret;
  /**
   * Whose it is: the id of the organization that gave it. It opens for no other, so a credential copied to another
   * organization's row does not work there.
   */
  owner: string;
}

/** What opens a credential. */
export interface DecryptionOptions extends EncryptionOptions {
  /** The keys used before `key`, which still open what they encrypted. */
  formerKeys?: readonly Secret[];
}

/** The key a secret stands for here: the same secret used for anything else opens nothing. */
const keyOf = async (secret: Secret): Promise<CryptoKey> => {
  const text = await secretText('The key of encryption', secret);
  refuseMistake(text.length < 32, 'The key of encryption has at least 32 characters.');
  const bytes = new TextEncoder().encode(text);
  return await crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(),
      info: new TextEncoder().encode('nube:encryption'),
    },
    await crypto.subtle.importKey('raw', bytes, 'HKDF', false, ['deriveKey']),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
};

/**
 * Encrypts a credential for its owner. The text differs each time, also for the same credential.
 *
 * @see [docs/guides/encryption.md](https://github.com/getarbol/nube/blob/main/docs/guides/encryption.md)
 * @example
 * const token = await encrypt(input.token, { key: env.CREDENTIALS_KEY, owner: auth.organizationId });
 */
export const encrypt = async (
  /** The text to keep, such as an account's token. */
  credential: string,
  { key, owner }: EncryptionOptions
): Promise<string> =>
  await new EncryptJWT({ credential })
    .setProtectedHeader(HEADER)
    .setSubject(owner)
    .encrypt(await keyOf(key));

/**
 * The credential `encrypt` was given. It throws when no key opens the text or it belongs to another: a stored credential
 * that does not open is a fault to look at, never an empty one.
 *
 * @see [docs/guides/encryption.md](https://github.com/getarbol/nube/blob/main/docs/guides/encryption.md)
 * @example
 * const token = await decrypt(row.token, { key: env.CREDENTIALS_KEY, owner: row.organizationId });
 */
export const decrypt = async (
  /** What `encrypt` answered, as it was stored. */
  encrypted: string,
  { key, formerKeys = [], owner }: DecryptionOptions
): Promise<string> => {
  for (const secret of [key, ...formerKeys]) {
    const opened = await jwtDecrypt(encrypted, await keyOf(secret), {
      subject: owner,
      keyManagementAlgorithms: [HEADER.alg],
      contentEncryptionAlgorithms: [HEADER.enc],
    }).catch(() => undefined);
    if (typeof opened?.payload.credential === 'string') {
      return opened.payload.credential;
    }
  }
  throw new ProjectError('No key of encryption opens this text for its owner.');
};
