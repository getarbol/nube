/** What a whole document lacks, which none of its resources can say alone. */
import type { GuideIssue } from '../../../core/schemas/writer';
import { missing, refused } from '../issues';
import { listReferences, relativeUrl } from '../page';
import type { Page } from '../page';
import type { Visit } from './parts';
import type { Plan } from './plan';
import { collectResources } from './resources';
import type { VisitResource } from './resources';

/** The resources of a document that have no id, and those that its registry has under the id of another. */
export const findIdIssues = (held: readonly Page[], ids: ReadonlyMap<string, string> = new Map()) => {
  const finalId = ({ resource }: Page) => ids.get(relativeUrl(resource)) ?? relativeUrl(resource);
  const twice = held.filter(
    (one, index) => held.findIndex((other) => finalId(other) === finalId(one)) < index,
  );
  return [
    ...held.filter(({ resource }) => resource.id === undefined).map(({ at }) => missing(`${at}/id`)),
    ...twice.map(({ at }) => refused(`${at}/identifier`, 'must be of one resource alone')),
  ];
};
/** What the resources of a document point to, and it does not have. */
export const findBrokenLinks = (
  plan: Plan,
  visit: Visit,
  given: readonly VisitResource[],
  held: readonly Page[],
) => {
  if (!plan.registeredId) {
    return [];
  }
  // What clarifies the document points to its first page.
  const own = [`Composition/${visit.id}`, ...given.map(({ resource }) => relativeUrl(resource))];
  const asked = listReferences([held.map(({ resource }) => resource), visit.event]);
  const lost = new Set(asked.filter((address) => /^[A-Z][A-Za-z]+\/./v.test(address)))
    .difference(new Set(own))
    .difference(plan.known);
  return [...lost].map((address) => missing('/included', `must have ${address}`));
};
/** What a guide always has, and nothing of the visit is. An empty field is told where it is, and not here. */
export const findMissingResources = (
  { required, takes }: Plan,
  visit: Visit,
  held: readonly Page[],
): readonly GuideIssue[] =>
  required
    .filter((name) => !held.some(({ profile }) => profile === name))
    .filter(
      (name) =>
        !Object.entries(takes).some(
          ([field, taken]) => taken.includes(name) && collectResources(field, visit[field]).length === 0,
        ),
    )
    .map((name) => missing('/included', `must have a ${name}`));
