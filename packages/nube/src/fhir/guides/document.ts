/** The resources of one patient as a document that a guide asks for: Colombia's RDA, or the International Patient Summary. */
import type {
  Bundle,
  CodeableConcept,
  Composition,
  CompositionSection,
  Narrative,
  Reference,
  Resource as AnyResource,
} from '../r4/index';
import type { ResourceType } from '../resource';
import { agreementWith, profiled, sliceFor, slicesOf, translatorTo } from './profile';
import type { DocumentGuide, ElementRule, Profile } from './profile';

/** Why a section has nothing, by the codes of HL7: what a clinic says, and never what Nube supposes. */
export type EmptyReason = 'nilknown' | 'notasked' | 'withheld' | 'unavailable' | 'notstarted' | 'closed';
const EMPTY_REASONS: Record<EmptyReason, string> = {
  nilknown: 'Nil Known',
  notasked: 'Not Asked',
  withheld: 'Information Withheld',
  unavailable: 'Unavailable',
  notstarted: 'Not Started',
  closed: 'Closed',
};

/** What `toDocument` writes a document of. */
export interface DocumentParts {
  /** The id of the document, a UUID of yours: the same document has the same one. */
  id: string;
  /** Where your FHIR resources are, such as `https://api.acme.example/fhir`. The address of each starts so. */
  url: string;
  /** What the document says of itself: its `status`, `date`, `title` and `author`. A section goes here only to choose what it has. */
  composition: Partial<Omit<Composition, 'resourceType' | 'id'>>;
  /** Everything it has, as you keep it: the patient, the encounter, who attended, and the record. */
  resources: readonly AnyResource[];
  /** Why each section with nothing has nothing, by the name the guide gives it: `{ sectionAllergies: 'nilknown' }`. */
  empty?: Readonly<Record<string, EmptyReason>>;
  /** When it was put together. By default, now. */
  timestamp?: string;
}
/** What `toDocument` answers. */
export interface DocumentWritten {
  /** The document, a `Bundle` whose first resource is its `Composition`. Send it when `missing` is empty. */
  document: Bundle;
  /** What the guide asks for and nobody said: `Patient/0198….birthDate`, or `Composition.section:sectionAllergies`. */
  missing: string[];
  /** What was said and the guide has no place for: a field, or a whole resource, such as `Observation/0198…`. */
  leftOut: string[];
}

/** A resource in the document, with the name of the profile it was written by. */
interface Page {
  readonly address: string;
  readonly profile: string;
  readonly resource: AnyResource;
}

const addressOf = ({ resourceType, id = '' }: AnyResource): string => `${resourceType}/${id}`;

/** The profiles by which a guide may write a resource: the one it names in `meta.profile`, or those it says most of. */
const profilesFor = (
  { profiles, closed }: DocumentGuide,
  resource: AnyResource
): (Profile | ResourceType)[] => {
  const candidates = profiles
    .filter((held): held is Profile => typeof held !== 'string')
    .filter(({ resourceType }) => resourceType === resource.resourceType);
  const said = resource.meta?.profile?.map((address) => address.split('|')[0]);
  const named = candidates.filter(({ url }) => said?.includes(url));
  if (named.length > 0 || candidates.length === 1) {
    return (named.length > 0 ? named : candidates).slice(0, 1);
  }
  const agreed = candidates.map((candidate) => agreementWith(candidate, resource));
  const most = Math.max(...agreed);
  const best = most < 0 ? [] : candidates.filter((_, index) => agreed[index] === most);
  const { resourceType } = resource;
  const isTaken = profiles.includes(resourceType) || (candidates.length === 0 && !closed);
  return most > 0 || !isTaken ? best : [resourceType];
};

/** Every reference inside a value. */
const referencesIn = (said: unknown): string[] => {
  if (Array.isArray(said)) {
    return said.flatMap(referencesIn);
  }
  return typeof said === 'object' && said !== null
    ? Object.entries(said).flatMap(([name, held]) =>
        name === 'reference' && typeof held === 'string' ? [held] : referencesIn(held)
      )
    : [];
};

/** What people call a resource: the text of its code, or its first coding's name. */
const labelOf = (resource: AnyResource): string => {
  const fields = resource as unknown as Record<string, CodeableConcept | undefined>;
  const code = fields['code'] ?? fields['medicationCodeableConcept'] ?? fields['vaccineCode'];
  const [coding] = code?.coding ?? [];
  return code?.text ?? coding?.display ?? coding?.code ?? addressOf(resource);
};
const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escaped = (text: string): string => text.replaceAll(/[&<>"]/gu, (mark) => ENTITIES[mark] ?? mark);
/** Some lines as the text of a section, which a person can read with no program. */
const narrativeOf = (lines: readonly string[]): Narrative => ({
  status: 'generated',
  div: `<div xmlns="http://www.w3.org/1999/xhtml"><ul>${lines.map((line) => `<li>${escaped(line)}</li>`).join('')}</ul></div>`,
});
/** `Past Illness Hx`, of `sectionPastIllnessHx`: the title of a section that neither the guide nor the clinic titles. */
const titleOf = (name: string): string =>
  name.replace(/^section/u, '').replaceAll(/([a-z])([A-Z])/gu, '$1 $2');

type Sections = ReturnType<typeof slicesOf>;
/** The names of the profiles and the types of the resources that a section takes. */
const takenBy = (section: ElementRule): readonly string[] => {
  const entry = section.parts?.['entry'];
  return [entry, ...Object.values(entry?.slices ?? {})].flatMap((rule) => rule?.targets ?? []);
};

/** The states of a condition that is over. */
const OVER = new Set(['inactive', 'remission', 'resolved']);
const isOver = (resource: AnyResource): boolean =>
  resource.resourceType === 'Condition' &&
  resource.clinicalStatus?.coding?.some(({ code = '' }) => OVER.has(code)) === true;

/** The section a resource goes in, or `undefined` when several take it and only the clinic knows which. */
const sectionOf = (
  guide: DocumentGuide,
  slices: Sections,
  { profile, resource }: Page
): string | undefined => {
  if (guide.past !== undefined && isOver(resource)) {
    return guide.past;
  }
  const taking = slices.filter(([, slice]) => takenBy(slice).includes(profile));
  const asked = taking.filter(([, { min = 0 }]) => min > 0);
  const [only, ...others] = taking.length === 1 ? taking : asked;
  return others.length === 0 ? only?.[0] : undefined;
};

/** A section with what it holds, or why it holds nothing. */
const sectionWith = (
  [name, { parts = {} }]: Sections[number],
  said: CompositionSection | undefined,
  added: readonly Page[],
  reason: EmptyReason | undefined
): CompositionSection => {
  const code = parts['code']?.only as CodeableConcept | undefined;
  const entry = [...(said?.entry ?? []), ...added.map(({ address }): Reference => ({ reference: address }))];
  const lines = added.map(({ resource }) => labelOf(resource));
  const isEmpty = entry.length === 0 && reason !== undefined;
  // FHIR takes no section with nothing in it, so one that is empty says so in words too.
  const text = isEmpty ? [EMPTY_REASONS[reason]] : parts['text']?.min && lines;
  return {
    title: titleOf(name),
    ...(code ? { code } : {}),
    ...(text ? { text: narrativeOf(text) } : {}),
    ...said,
    ...(entry.length > 0 ? { entry } : {}),
    ...(isEmpty ? { emptyReason: emptyReasonOf(reason) } : {}),
  };
};

/** The sections of a document: those the clinic chose, and each other resource in the one that takes it. */
const sectionsOf = (
  guide: DocumentGuide,
  { composition, empty = {} }: DocumentParts,
  pages: readonly Page[]
): CompositionSection[] => {
  const { section: chosen = [] } = composition;
  const slices = slicesOf(guide.composition.parts['section'] ?? {});
  // The patient, the author and the rest that the first page names have their place already.
  const isNamed = new Set(referencesIn(composition));
  const placed = Map.groupBy(
    pages.filter(({ address }) => !isNamed.has(address)),
    (page) => sectionOf(guide, slices, page)
  );
  const named = new Map(chosen.map((section) => [sliceFor(slices, section)?.[0], section]));
  return [
    ...slices.flatMap((slice) => {
      const [name] = slice;
      const said = named.get(name);
      const added = placed.get(name) ?? [];
      const isHeld = said !== undefined || added.length > 0 || empty[name] !== undefined;
      return isHeld ? [sectionWith(slice, said, added, empty[name])] : [];
    }),
    ...chosen.filter((section) => !sliceFor(slices, section)),
  ];
};
const emptyReasonOf = (reason: EmptyReason): CodeableConcept => ({
  coding: [
    {
      system: 'http://terminology.hl7.org/CodeSystem/list-empty-reason',
      code: reason,
      display: EMPTY_REASONS[reason],
    },
  ],
});

/** The references a guide asks a document for and the clinic did not say, when one resource alone can be there. */
const onlyReferences = (
  { composition: { parts } }: DocumentGuide,
  said: DocumentParts['composition'],
  pages: readonly Page[]
): Record<string, Reference | Reference[]> =>
  Object.fromEntries(
    Object.entries(parts).flatMap(([name, { min = 0, targets = [], list }]) => {
      const [page, ...others] = pages.filter(({ profile }) => targets.includes(profile));
      if (min === 0 || name in said || !page || others.length > 0) {
        return [];
      }
      const reference = { reference: page.address };
      return [[name, list ? [reference] : reference]];
    })
  );

/** The resources that a document reaches from its first page. A reader finds no other. */
const reachedFrom = (composition: AnyResource, pages: readonly Page[]): Set<string> => {
  const byAddress = new Map(pages.map((page) => [page.address, page.resource]));
  const reached = new Set<string>();
  const waiting = referencesIn(composition);
  for (let address = waiting.pop(); address !== undefined; address = waiting.pop()) {
    const resource = byAddress.get(address);
    if (resource && !reached.has(address)) {
      reached.add(address);
      waiting.push(...referencesIn(resource));
    }
  }
  return reached;
};

/** Each resource as the guide writes it. One that would mean another thing without what the guide does not take is left out whole. */
const pagesOf = (
  guide: DocumentGuide,
  resources: readonly AnyResource[]
): { pages: Page[]; missing: string[]; leftOut: string[] } => {
  const missing: string[] = [];
  const leftOut: string[] = [];
  const pages = resources.flatMap((resource): Page[] => {
    const address = addressOf(resource);
    const [profile, ...others] = profilesFor(guide, resource);
    if (others.length > 0) {
      // The guide writes it in several ways, and nothing in it says which.
      missing.push(`${address}.meta.profile`);
      return [];
    }
    if (typeof profile === 'string') {
      const words = translatorTo(guide.composition, leftOut);
      return [{ address, profile, resource: words(resource, address) as AnyResource }];
    }
    const written = profile && profiled(profile, resource);
    const inPlace = (path: string): string => path.replace(resource.resourceType, address);
    if (!written || written.changed.length > 0) {
      leftOut.push(address, ...(written?.changed ?? []).map(inPlace));
      return [];
    }
    missing.push(...written.missing.map(inPlace));
    leftOut.push(...written.leftOut.map(inPlace));
    return [{ address, profile: profile.name, resource: written.resource }];
  });
  return { pages, missing, leftOut };
};

/**
 * The resources of a patient as the document a guide asks for: `toDocument(AmbulatoryRDA, { id, url, composition, resources })`, with
 * `AmbulatoryRDA` of `@arbol-ai/nube/fhir/colombia`. It writes each resource as `toProfile` does, puts each in its section, and links
 * them.
 *
 * A section with nothing says why, and only the clinic knows: that a patient has no allergies is not the same as that nobody asked.
 * Until `empty` says it, the section is in `missing`.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const toDocument = (
  /** The document, such as `AmbulatoryRDA`. */
  guide: DocumentGuide,
  /** What it is written of. */
  parts: DocumentParts
): DocumentWritten => {
  const { id, url, composition, resources, timestamp = new Date().toISOString() } = parts;
  const { pages, missing, leftOut } = pagesOf(guide, resources);
  const heading = { ...onlyReferences(guide, composition, pages), ...composition };
  const first = profiled(guide.composition, {
    ...heading,
    section: sectionsOf(guide, { ...parts, composition: heading }, pages),
    resourceType: 'Composition',
    id,
  } as Composition);
  const reached = reachedFrom(first.resource, pages);
  const held = pages.filter(({ address }) => reached.has(address));
  const profiles = new Set(held.map(({ profile }) => profile));
  const given = new Set(resources.map(addressOf));
  // What the first page names is in the document, and so is what another resource names and the clinic gave.
  const named = [
    ...referencesIn(first.resource),
    ...held.flatMap(({ resource }) => referencesIn(resource)).filter((address) => given.has(address)),
  ];
  const system = guide.identifierSystem;
  return {
    document: {
      resourceType: 'Bundle',
      id,
      identifier: { system: system ?? 'urn:ietf:rfc:3986', value: system ? id : `urn:uuid:${id}` },
      type: 'document',
      timestamp,
      entry: [first.resource, ...held.map(({ resource }) => resource)].map((resource) => ({
        fullUrl: `${url}/${addressOf(resource)}`,
        resource,
      })),
    },
    missing: [
      ...first.missing,
      ...first.changed,
      ...new Set(named.filter((address) => !reached.has(address))),
      ...guide.required.filter((name) => !profiles.has(name)),
      ...missing,
    ],
    leftOut: [
      ...first.leftOut,
      ...leftOut,
      ...pages.flatMap(({ address }) => (reached.has(address) ? [] : [address])),
    ],
  };
};
