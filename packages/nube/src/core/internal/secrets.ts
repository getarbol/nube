/** A secret as `env` gives it, and its text. */
import { ProjectError } from './checks';

/** A secret of the Worker: its text, or the Secrets Store binding that reads it. */
export type Secret =
  | string
  | {
      /** Reads the text, as a Secrets Store binding does. */
      readonly get: () => Promise<string>;
    };

/** The text of the secret `name` says, refused when it holds none. */
export const secretText = async (name: string, secret: Secret | undefined): Promise<string> => {
  const text = typeof secret === 'object' ? await secret.get() : secret;
  if (!text) {
    throw new ProjectError(`${name} answered no secret.`);
  }
  return text;
};
