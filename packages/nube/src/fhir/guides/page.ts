/** A resource in a document, and the references that join one to another. */
import type { FhirResource } from 'fhir/r4';

import { isObject } from './rules';

/** A resource in the document, and where the visit has it: `/allergies/0`. */
export interface Page {
  readonly at: string;
  readonly resource: FhirResource;
  /** The name of the profile it was written by. */
  readonly profile: string;
}

/** Where a resource is, from the address of the rest: `Patient/1`. */
export const addressOf = ({ resourceType, id = '' }: FhirResource): string => `${resourceType}/${id}`;

/** Every reference inside a value. */
export const referencesIn = (said: unknown): string[] => {
  if (Array.isArray(said)) {
    return said.flatMap(referencesIn);
  }
  return isObject(said)
    ? Object.entries(said).flatMap(([name, held]) =>
        name === 'reference' && typeof held === 'string' ? [held] : referencesIn(held),
      )
    : [];
};

/** A copy of a value whose references are written another way: `#1`, for `Patient/1`. */
export const withLinks = <Said>(said: Said, links: ReadonlyMap<string, string>): Said => {
  const relink = (held: unknown, name = ''): unknown => {
    if (Array.isArray(held)) {
      return held.map((one) => relink(one));
    }
    if (isObject(held)) {
      return Object.fromEntries(Object.entries(held).map(([field, one]) => [field, relink(one, field)]));
    }
    return name === 'reference' && typeof held === 'string' ? (links.get(held) ?? held) : held;
  };
  return relink(said) as Said;
};
