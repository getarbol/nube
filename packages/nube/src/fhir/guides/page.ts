/** A resource in a document, and the references that join one to another. */
import type { Resource as AnyResource } from '../r4/index';
import { isObject } from './rules';

/** A resource in the document, with the name of the profile it was written by. */
export interface Page {
  readonly address: string;
  readonly profile: string;
  readonly resource: AnyResource;
}

/** Where a resource is, from the address of the rest: `Patient/1`. */
export const addressOf = ({ resourceType, id = '' }: AnyResource): string => `${resourceType}/${id}`;

/** Every reference inside a value. */
export const referencesIn = (said: unknown): string[] => {
  if (Array.isArray(said)) {
    return said.flatMap(referencesIn);
  }
  return isObject(said)
    ? Object.entries(said).flatMap(([name, held]) =>
        name === 'reference' && typeof held === 'string' ? [held] : referencesIn(held)
      )
    : [];
};
