/** A secret as `env` gives it, and its text. */

/** A secret of the Worker: its text, or the Secrets Store binding that reads it. */
export type Secret = string | { readonly get: () => Promise<string> };

/** The text of the secret `name` says, refused when it holds none. */
export const secretText = async (name: string, secret: Secret | undefined): Promise<string> => {
  const text = typeof secret === 'object' ? await secret.get() : secret;
  if (!text) {
    throw new TypeError(`${name} answered no secret.`);
  }
  return text;
};
