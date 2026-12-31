/**
 * Writes the resources of one patient as a document that a guide asks for: Colombia's RDA, or the
 * International Patient Summary.
 */
import type { Composition, FhirResource, Reference } from 'fhir/r4';

import type { Bundle } from '../r4/bundle';
import type { ResourceType } from '../resource';
import { agreementWith, bestOf } from './agreement';
import { addressOf, referencesIn } from './page';
import type { Page } from './page';
import { inWordsOf, writeWith } from './profile';
import type { Written } from './profile';
import type { DocumentRules, ProfileRules } from './rules';
import { sectionsOf } from './section';
import type { EmptyReason } from './section';
import { pathsOf } from './step';
import type { Note } from './step';

/** What a document is written of. */
export interface DocumentParts {
  /** The id of the document, a UUID of yours: the same document has the same one. */
  id: string;
  /** Where your FHIR resources are, such as `https://api.acme.example/fhir`. The address of each starts so. */
  url: string;
  /**
   * What the document says of itself: its `status`, `date`, `title` and `author`. A section goes here only to
   * choose what it has.
   */
  composition: Partial<Omit<Composition, 'resourceType' | 'id'>>;
  /** Everything it has, as you keep it: the patient, the encounter, who attended, and the record. */
  resources: readonly FhirResource[];
  /**
   * Why each section with nothing has nothing, by the name the guide gives it: `{ sectionAllergies:
   * 'nilknown' }`.
   */
  empty?: Readonly<Record<string, EmptyReason>>;
  /** When it was put together. By default, now. */
  timestamp?: string;
}
/** A document as a guide asks for it, such as `AmbulatoryRDA`. */
export interface DocumentGuide extends DocumentRules {
  /**
   * Writes the resources of a visit as the document, each in its section: `AmbulatoryRDA.write({ id, url,
   * composition, resources })`.
   *
   * A section with nothing is in `missing` until `empty` says why.
   */
  readonly write: (parts: DocumentParts) => Written<Bundle>;
}

/**
 * The profiles by which a guide may write a resource: the one it names in `meta.profile`, or those it says
 * most of.
 */
const profilesFor = (
  { profiles, closed }: DocumentRules,
  resource: FhirResource,
): (ProfileRules | ResourceType)[] => {
  const { resourceType, meta } = resource;
  const candidates = profiles.filter(
    (held): held is ProfileRules => typeof held !== 'string' && held.resourceType === resourceType,
  );
  const said = meta?.profile?.map((address) => address.split('|')[0]);
  const named = candidates.find(({ url }) => said?.includes(url));
  if (named || candidates.length === 1) {
    return named ? [named] : candidates;
  }
  const best = bestOf(candidates, (candidate) => agreementWith(candidate, resource));
  const isSure = best.some((candidate) => agreementWith(candidate, resource) > 0);
  const isTaken = profiles.includes(resourceType) || (candidates.length === 0 && !closed);
  return isTaken && !isSure ? [resourceType] : best;
};

/** A resource as a document has it, or none when the document has no place for it, with its notes. */
interface PageStep {
  readonly page?: Page;
  readonly notes: readonly Note[];
}
/**
 * A resource as the guide writes it. One that would mean another thing without what the guide does not take
 * is left out whole.
 */
const writePage = (guide: DocumentRules, resource: FhirResource): PageStep => {
  const address = addressOf(resource);
  const [profile, ...others] = profilesFor(guide, resource);
  if (others.length > 0) {
    // The guide writes it in several ways, and nothing in it says which.
    return { notes: [['missing', `${address}.meta.profile`]] };
  }
  if (!profile) {
    return { notes: [['leftOut', address]] };
  }
  if (typeof profile === 'string') {
    const { said, notes } = inWordsOf(guide.composition, resource, address);
    return { page: { address, profile, resource: said as FhirResource }, notes };
  }
  const { said, notes } = writeWith(profile, resource);
  const placed = notes.map(([what, path]): Note => [what, path.replace(resource.resourceType, address)]);
  const changed = pathsOf(placed, 'changed');
  return changed.length > 0
    ? { notes: [address, ...changed].map((path) => ['leftOut', path]) }
    : { page: { address, profile: profile.name, resource: said }, notes: placed };
};

/**
 * The references a guide asks a document for and the clinic did not say, when one resource alone can be
 * there.
 */
const onlyReferences = (
  { composition: { parts } }: DocumentRules,
  said: DocumentParts['composition'],
  pages: readonly Page[],
): Record<string, Reference | Reference[]> =>
  Object.fromEntries(
    Object.entries(parts).flatMap(([name, { min = 0, targets = [], list }]) => {
      const [page, ...others] = pages.filter(({ profile }) => targets.includes(profile));
      if (min === 0 || name in said || !page || others.length > 0) {
        return [];
      }
      const reference = { reference: page.address };
      return [[name, list ? [reference] : reference]];
    }),
  );

/** The addresses a document reaches from some of its own, one step at a time. A reader finds no other. */
const reachedFrom = (
  addresses: readonly string[],
  pages: ReadonlyMap<string, Page>,
  reached: ReadonlySet<string> = new Set(),
): ReadonlySet<string> => {
  const next = new Set(addresses.filter((address) => pages.has(address) && !reached.has(address)));
  return next.size === 0
    ? reached
    : reachedFrom(
        [...next].flatMap((address) => referencesIn(pages.get(address)?.resource)),
        pages,
        new Set([...reached, ...next]),
      );
};

const writeDocument = (guide: DocumentRules, parts: DocumentParts): Written<Bundle> => {
  const {
    id,
    url,
    composition,
    resources,
    empty = {},
    timestamp = Temporal.Now.instant().toString(),
  } = parts;
  const steps = resources.map((resource) => writePage(guide, resource));
  const pages = steps.flatMap(({ page }) => page ?? []);
  const heading = { ...onlyReferences(guide, composition, pages), ...composition };
  const section = sectionsOf(guide, heading, empty, pages);
  const first = writeWith(guide.composition, {
    ...heading,
    section,
    resourceType: 'Composition',
    id,
  } as Composition);

  const named = referencesIn(first.said);
  const reached = reachedFrom(named, new Map(pages.map((page) => [page.address, page])));
  const held = pages.filter(({ address }) => reached.has(address));
  // What the first page names is in the document, and so is what another resource names and the clinic gave.
  const given = new Set(resources.map(addressOf));
  const asked = held
    .flatMap(({ resource }) => referencesIn(resource))
    .filter((address) => given.has(address));
  const lost = new Set([...named, ...asked].filter((address) => !reached.has(address)));
  const profiles = new Set(held.map(({ profile }) => profile));

  const notes = steps.flatMap((step) => step.notes);
  const system = guide.identifierSystem;
  return {
    resource: {
      resourceType: 'Bundle',
      id,
      identifier: { system: system ?? 'urn:ietf:rfc:3986', value: system ? id : `urn:uuid:${id}` },
      type: 'document',
      timestamp,
      entry: [first.said, ...held.map(({ resource }) => resource)].map((resource) => ({
        fullUrl: `${url}/${addressOf(resource)}`,
        resource,
      })),
    },
    missing: [
      ...pathsOf(first.notes, 'missing'),
      ...pathsOf(first.notes, 'changed'),
      ...lost,
      ...guide.required.filter((name) => !profiles.has(name)),
      ...pathsOf(notes, 'missing'),
    ],
    leftOut: [
      ...pathsOf(first.notes, 'leftOut'),
      ...pathsOf(notes, 'leftOut'),
      ...pages.flatMap(({ address }) => (reached.has(address) ? [] : [address])),
    ],
  };
};

/**
 * A document as a guide asks for it, out of its rules. The guides that Nube has are made of it, and so is one
 * of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const defineDocument = (
  /** What the guide asks for. */
  rules: DocumentRules,
): DocumentGuide => ({ ...rules, write: (parts) => writeDocument(rules, parts) });
