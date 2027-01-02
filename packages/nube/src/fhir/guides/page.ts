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

/** The address of a resource beside this one, `Patient/1`, and not one of another system. */
const LOCAL = /^(?<type>[A-Z][A-Za-z]+)\/(?<id>[^\/]+)$/v;
/** Where a resource is, from the address of the rest: `Patient/1`. */
export const relativeUrl = ({ resourceType, id = '' }: FhirResource): string => `${resourceType}/${id}`;

/** Every reference inside a value. */
export const listReferences = (said: unknown): string[] => {
  if (Array.isArray(said)) {
    return said.flatMap(listReferences);
  }
  return isObject(said)
    ? Object.entries(said).flatMap(([name, held]) =>
        name === 'reference' && typeof held === 'string' ? [held] : listReferences(held),
      )
    : [];
};

/** An id as FHIR takes it, with a `-` in place of what it does not, such as the `_` of `defineId`. */
export const plainId = (id: string): string => id.replaceAll(/[^A-Za-z0-9\-.]/gv, '-');
/** The id of each resource of a document, by its address: the one it is registered by, or its type and number. */
export const assignIds = (
  resources: readonly FhirResource[],
  registeredId: (resource: FhirResource) => string | undefined,
): ReadonlyMap<string, string> =>
  new Map(
    resources.map((resource, index) => {
      const own = registeredId(resource);
      const { resourceType } = resource;
      const before = resources
        .slice(0, index)
        .filter((other) => other.resourceType === resourceType && registeredId(other) === undefined);
      return [relativeUrl(resource), own === undefined ? `${resourceType}-${before.length}` : plainId(own)];
    }),
  );
/** A copy of a visit whose resources have ids that FHIR takes, and whose references follow them. */
export const withPlainIds = (said: unknown): unknown => {
  if (Array.isArray(said)) {
    return said.map(withPlainIds);
  }
  if (!isObject(said) || said instanceof Temporal.Instant) {
    return said;
  }
  const { id, reference } = said;
  return {
    ...Object.fromEntries(Object.entries(said).map(([field, held]) => [field, withPlainIds(held)])),
    ...('resourceType' in said && typeof id === 'string' && { id: plainId(id) }),
    ...(typeof reference === 'string' && {
      reference: reference.replace(LOCAL, (_, type: string, own: string) => `${type}/${plainId(own)}`),
    }),
  };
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
