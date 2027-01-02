/** The resources of a visit: where each one is, which profile it goes by, and how the guide writes it. */
import type { FhirResource } from 'fhir/r4';

import type { GuideNote } from '../../../core/schemas/writer';
import { findClosest } from '../agreement';
import { missing, refused } from '../issues';
import type { Page } from '../page';
import { translateToGuide, writeChecked } from '../profile';
import type { ProfileGuide } from '../rules';
import type { Visit } from './parts';
import { NAMED } from './plan';
import type { Plan } from './plan';

/** A resource where a visit has it, with the profiles that its place takes, or any. */
export interface VisitResource extends Pick<Page, 'at' | 'resource'> {
  readonly takes?: readonly string[] | undefined;
}
export const collectResources = (at: string, held: unknown, takes?: readonly string[]): VisitResource[] => {
  if (Array.isArray(held)) {
    return held.flatMap((one, index) => collectResources(`${at}/${index}`, one, takes));
  }
  return typeof held === 'object' && held !== null ? [{ at, resource: held as FhirResource, takes }] : [];
};
/** Every resource of a visit, in the order of the document. One may be in several places. */
export const listResources = ({ page, sections, takes }: Plan, visit: Visit): VisitResource[] => {
  const party = page.parts.attester?.parts?.party?.targets;
  const inField = (field: string) => collectResources(`/${field}`, visit[field], takes[field]);
  return [
    ...Object.keys(NAMED).flatMap(inField),
    ...(visit.attester ?? []).flatMap((one, index) =>
      collectResources(`/attester/${index}/party`, one.party, party),
    ),
    ...sections.flatMap(({ field }) => inField(field)),
    ...collectResources('/included', visit.included),
  ];
};

/**
 * The rules by which a guide may write a resource: those it names in `meta.profile`, or those it says most
 * of. The name of its type, when the guide takes it as FHIR has it.
 */
const chooseProfiles = (
  { profileRules, plain, closed }: Plan,
  { resource, takes }: VisitResource,
): readonly (ProfileGuide | string)[] => {
  const { resourceType, meta } = resource;
  const candidates = profileRules.filter(
    (profile) => profile.resourceType === resourceType && takes?.includes(profile.name) !== false,
  );
  const declared = meta?.profile?.map((address) => address.split('|')[0]);
  const named = candidates.find(({ url }) => declared?.includes(url));
  if (named || candidates.length === 1) {
    return named ? [named] : candidates;
  }
  const { best, most } = findClosest(candidates, resource);
  const goesPlain =
    takes?.includes(resourceType) ?? (plain.has(resourceType) || (candidates.length === 0 && !closed));
  return goesPlain && most <= 0 ? [resourceType] : best;
};

/** A resource as the guide writes it, or none when its place does not take it. */
interface WrittenResource {
  readonly page?: Page;
  readonly notes: readonly GuideNote[];
}
export const writeResource = (plan: Plan, given: VisitResource, now: Temporal.Instant): WrittenResource => {
  const { at, resource, takes = [] } = given;
  const [profile, ...others] = chooseProfiles(plan, given);
  if (profile === undefined) {
    return { notes: [refused(at, `must be ${takes.join(' or ')}`)] };
  }
  if (others.length > 0) {
    // The guide writes it by several profiles, and nothing in it says which.
    const urls = [profile, ...others].map((held) => (typeof held === 'string' ? held : held.url));
    return { notes: [missing(`${at}/meta/profile`, `must say which it is: ${urls.join(' or ')}`)] };
  }
  const isPlain = typeof profile === 'string';
  const { json, notes } = isPlain
    ? translateToGuide(plan.page, resource, at)
    : writeChecked(profile, resource, at, now);
  return { page: { at, profile: isPlain ? profile : profile.name, resource: json as FhirResource }, notes };
};
