/**
 * A document that a guide asks for, such as Colombia's RDA or the International Patient Summary: what was
 * written of a visit in your code, and the `Bundle` of the guide in JSON.
 */
import type {
  Composition,
  CompositionAttester,
  Encounter,
  FhirResource,
  Organization,
  Patient,
  Reference,
} from 'fhir/r4';
import type { TSchema, Type } from 'typebox';

import type { GuideIssue, GuideNote, Written } from '../../core/schemas/writer';
import type { FhirSchema } from '../fhir-object';
import { Bundle } from '../r4/bundle';
import { bestOf } from './agreement';
import { momentOf } from './dates';
import { issuesOfSchema, leftOut, missing, refused } from './issues';
import { addressOf, idsIn, plainId, referencesIn, withLinks, withPlainIds } from './page';
import type { Page } from './page';
import { inWordsOf, writeChecked, writeWith } from './profile';
import { partsOf, slicesOf } from './rules';
import type { DocumentRules, ElementRule, ProfileGuide } from './rules';
import { guideSchema, rulesOf } from './schema';
import { askOf, sectionsOf, sectionWith } from './section';
import type { Section } from './section';

/**
 * What every document is written of. Its fields are those of FHIR's `Composition`, with each resource in the
 * place of its reference. Each guide adds its sections: `allergies`, `medications` and the rest.
 */
export interface DocumentParts extends Pick<
  Composition,
  'language' | 'status' | 'confidentiality' | 'event' | 'relatesTo'
> {
  /** The id of the document, one of yours: the same document has the same one. */
  id: string;
  /** What whoever opens it reads first. By default, the title that the guide gives it. */
  title?: string;
  /** When it was signed: a `Temporal.Instant`, or the text of FHIR. */
  date: Temporal.Instant | string;
  /**
   * When it was put together, by default now. A guide that takes no old visit counts from here, so a document
   * that you keep with its moment reads the same years later.
   */
  timestamp?: Temporal.Instant | string;
  /** Who it is about. */
  patient: Patient;
  /** The visit it tells of. */
  encounter?: Encounter;
  /** Who wrote it. */
  author: FhirResource[];
  /** The clinic that keeps it. */
  custodian?: Organization;
  /** Who answers for what it says, and as what. */
  attester?: (Omit<CompositionAttester, 'party'> & {
    /** The person or the clinic. */
    party?: FhirResource;
  })[];
  /** What the rest point to and no other field has, such as the `Location` of the encounter. */
  included?: FhirResource[];
}
/** A document as a guide asks for it, such as `AmbulatoryRDA`: `Parts` in your code, and a `Bundle` in JSON. */
export type DocumentSchema<Parts extends DocumentParts> = Type.TCodec<FhirSchema<Bundle>, Parts>;

/** The fields of a document with a resource that the first page names, and what each is there. */
const NAMED = { patient: 'subject', encounter: 'encounter', author: 'author', custodian: 'custodian' };
/** The others that every document may have. */
const FIELDS = [
  'id',
  'language',
  'status',
  'title',
  'date',
  'timestamp',
  'confidentiality',
  'attester',
  'event',
  'relatesTo',
  'included',
];

type Said = DocumentParts & { readonly url?: string } & Readonly<Record<string, unknown>>;

/** The rules of a document as writing one needs them, which are read once. */
interface Plan extends DocumentRules {
  /** The rules of the first page. */
  readonly page: ProfileGuide;
  readonly sections: readonly Section[];
  /** The rules of each resource. */
  readonly ways: readonly ProfileGuide[];
  /** The types of the resources that go as FHIR has them. */
  readonly plain: ReadonlySet<string>;
  /** The names of the profiles that each field takes. */
  readonly takes: Readonly<Record<string, readonly string[]>>;
  /** What the guide itself points to, such as the Ministry, which whoever receives it knows. */
  readonly known: ReadonlySet<string>;
}
/** The references that a rule writes itself. */
const fixedReferences = (rule: ElementRule): string[] => [
  ...referencesIn(rule.only),
  ...[...partsOf(rule), ...slicesOf(rule)].flatMap(([name, part]) =>
    name === 'reference' && typeof part.only === 'string' ? [part.only] : fixedReferences(part),
  ),
];
const planOf = (rules: DocumentRules): Plan => {
  const page = rulesOf(rules.composition);
  if (!page) {
    throw new TypeError(`${rules.name} needs the profile of its Composition.`);
  }
  const sections = sectionsOf(page);
  const ways = rules.profiles.flatMap((profile) => rulesOf(profile) ?? []);
  const named = Object.entries(NAMED).map(
    ([field, name]) => [field, page.parts[name]?.targets ?? []] as const,
  );
  return {
    ...rules,
    page,
    sections,
    ways,
    plain: new Set(
      rules.profiles.flatMap((held) => (rulesOf(held) ? [] : [(held as { $id?: string }).$id ?? ''])),
    ),
    takes: Object.fromEntries([...named, ...sections.map(({ field, takes }) => [field, takes] as const)]),
    known: new Set(ways.flatMap(fixedReferences)),
  };
};

/** A resource where a visit has it, with the profiles that its place takes, or any. */
interface Given extends Pick<Page, 'at' | 'resource'> {
  readonly takes?: readonly string[] | undefined;
}
const givenIn = (at: string, held: unknown, takes?: readonly string[]): Given[] => {
  if (Array.isArray(held)) {
    return held.flatMap((one, index) => givenIn(`${at}/${index}`, one, takes));
  }
  return typeof held === 'object' && held !== null ? [{ at, resource: held as FhirResource, takes }] : [];
};
/** Every resource of a visit, in the order of the document. One may be in several places. */
const givenOf = ({ page, sections, takes }: Plan, said: Said): Given[] => {
  const party = page.parts.attester?.parts?.party?.targets;
  const inField = (field: string) => givenIn(`/${field}`, said[field], takes[field]);
  return [
    ...Object.keys(NAMED).flatMap(inField),
    ...(said.attester ?? []).flatMap((one, index) => givenIn(`/attester/${index}/party`, one.party, party)),
    ...sections.flatMap(({ field }) => inField(field)),
    ...givenIn('/included', said.included),
  ];
};

/**
 * The rules by which a guide may write a resource: those it names in `meta.profile`, or those it says most
 * of. The name of its type, when the guide takes it as FHIR has it.
 */
const waysFor = (
  { ways, plain, closed }: Plan,
  { resource, takes }: Given,
): readonly (ProfileGuide | string)[] => {
  const { resourceType, meta } = resource;
  const candidates = ways.filter(
    (way) => way.resourceType === resourceType && takes?.includes(way.name) !== false,
  );
  const said = meta?.profile?.map((address) => address.split('|')[0]);
  const named = candidates.find(({ url }) => said?.includes(url));
  if (named || candidates.length === 1) {
    return named ? [named] : candidates;
  }
  const { best, most } = bestOf(candidates, resource);
  const goesPlain =
    takes?.includes(resourceType) ?? (plain.has(resourceType) || (candidates.length === 0 && !closed));
  return goesPlain && most <= 0 ? [resourceType] : best;
};

/** A resource as the guide writes it, or none when its place does not take it. */
interface Placed {
  readonly page?: Page;
  readonly notes: readonly GuideNote[];
}
const placedOf = (plan: Plan, given: Given, now: Temporal.Instant): Placed => {
  const { at, resource, takes = [] } = given;
  const [way, ...others] = waysFor(plan, given);
  if (way === undefined) {
    return { notes: [refused(at, `must be ${takes.join(' or ')}`)] };
  }
  if (others.length > 0) {
    // The guide writes it in several ways, and nothing in it says which.
    const urls = [way, ...others].map((held) => (typeof held === 'string' ? held : held.url));
    return { notes: [missing(`${at}/meta/profile`, `must say which it is: ${urls.join(' or ')}`)] };
  }
  const isPlain = typeof way === 'string';
  const { json, notes } = isPlain ? inWordsOf(plan.page, resource, at) : writeChecked(way, resource, at, now);
  return { page: { at, profile: isPlain ? way : way.name, resource: json as FhirResource }, notes };
};

const linkTo = (resource: FhirResource): Reference => ({ reference: addressOf(resource) });
const textOf = (date: Temporal.Instant | string | undefined): string | undefined =>
  date === undefined ? undefined : String(date);

/** The first page of a document: who and when, and what each section has. */
const firstPageOf = ({ title: own, sections, emptyText }: Plan, said: Said): FhirResource => {
  const { id, status, title = own, date, confidentiality, event, relatesTo, attester } = said;
  const named = Object.entries(NAMED).map(([field, name]) => {
    const held = said[field] as FhirResource | FhirResource[] | undefined;
    return [name, Array.isArray(held) ? held.map(linkTo) : held && linkTo(held)] as const;
  });
  return {
    resourceType: 'Composition',
    id,
    status,
    title,
    date: textOf(date),
    confidentiality,
    event,
    relatesTo,
    ...Object.fromEntries(named),
    attester: attester?.map(({ party, ...one }) => ({ ...one, ...(party && { party: linkTo(party) }) })),
    section: sections.flatMap((section) => sectionWith(section, said[section.field], emptyText)),
  } as unknown as FhirResource;
};

const IN_SECTION = /^\/section(?:\/(?<index>\d+)(?:\/entry\/(?<entry>\d+))?|$)/v;
/** A note of the first page, by the field of the visit it is of. */
const noteOfFirst = ({ sections }: Plan, said: Said, note: GuideNote): GuideNote => {
  const { index, entry } = IN_SECTION.exec(note.path)?.groups ?? {};
  const written = sections.filter((section) => sectionWith(section, said[section.field]).length > 0);
  const section =
    index === undefined
      ? sections.find(({ name }) => note.message === `must have ${name}`)
      : written[Number(index)];
  if (!section) {
    return { ...note, path: note.path.replace(/^\/subject/v, '/patient') };
  }
  const at = `/${section.field}`;
  return note.code === 'MISSING'
    ? missing(at, askOf(section))
    : refused(entry === undefined ? at : `${at}/${entry}`);
};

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

/** The resources of a document that have no id, and those that its registry has under the id of another. */
const issuesOfIds = (held: readonly Page[], ids: ReadonlyMap<string, string> = new Map()) => {
  const idOf = ({ resource }: Page) => ids.get(addressOf(resource)) ?? addressOf(resource);
  const twice = held.filter((one, index) => held.findIndex((other) => idOf(other) === idOf(one)) < index);
  return [
    ...held.filter(({ resource }) => resource.id === undefined).map(({ at }) => missing(`${at}/id`)),
    ...twice.map(({ at }) => refused(`${at}/identifier`, 'must be of one resource alone')),
  ];
};
/** What the resources of a document point to, and it does not have. */
const issuesOfLinks = (plan: Plan, said: Said, given: readonly Given[], held: readonly Page[]) => {
  if (!plan.registeredId) {
    return [];
  }
  // What clarifies the document points to its first page.
  const own = [`Composition/${said.id}`, ...given.map(({ resource }) => addressOf(resource))];
  const asked = referencesIn([held.map(({ resource }) => resource), said.event]);
  const lost = new Set(asked.filter((address) => /^[A-Z][A-Za-z]+\/./v.test(address)))
    .difference(new Set(own))
    .difference(plan.known);
  return [...lost].map((address) => missing('/included', `must have ${address}`));
};
/** What a guide always has, and nothing of the visit is. An empty field is told where it is, and not here. */
const issuesOfRequired = (
  { required, takes }: Plan,
  said: Said,
  held: readonly Page[],
): readonly GuideIssue[] =>
  required
    .filter((name) => !held.some(({ profile }) => profile === name))
    .filter(
      (name) =>
        !Object.entries(takes).some(
          ([field, taken]) => taken.includes(name) && givenIn(field, said[field]).length === 0,
        ),
    )
    .map((name) => missing('/included', `must have a ${name}`));

/** A visit as the document that a guide asks for. */
const writeDocument = (plan: Plan, visit: Said): Written => {
  const { page, takes, registeredId, identifierSystem: system } = plan;
  // The ids of these are read inside the document alone, so nobody looks for one by what it was.
  const said = registeredId ? { ...(withPlainIds(visit) as Said), id: plainId(visit.id ?? '') } : visit;
  const { id, url, language, timestamp = Temporal.Now.instant() } = said;
  const now = momentOf(timestamp);
  const given = givenOf(plan, said);
  const placed = given.map((one) => ({ address: addressOf(one.resource), ...placedOf(plan, one, now) }));
  // What is in several places goes once, as the first of them asks for it.
  const once = placed.filter(
    ({ address, page: one }, index) =>
      !one || placed.findIndex((other) => other.address === address) === index,
  );
  const pages = new Map(once.flatMap(({ address, page: one }) => (one ? [[address, one] as const] : [])));
  const first = writeWith(page, firstPageOf(plan, said), '', now);
  const reached = reachedFrom(referencesIn(first.json), pages);
  const held = [...pages].flatMap(([address, one]) => (reached.has(address) ? [one] : []));
  const unread = [...pages].flatMap(([address, { at }]) => (reached.has(address) ? [] : [at]));
  const own = new Set([...FIELDS, ...Object.keys(takes), ...(registeredId ? [] : ['url'])]);
  const others = Object.keys(said).filter((name) => !own.has(name));

  const resources = [first.json, ...held.map(({ resource }) => resource)];
  const ids = registeredId && idsIn(resources, registeredId);
  const links = new Map([...(ids ?? [])].map(([address, one]) => [address, `#${one}`]));
  return {
    json: {
      resourceType: 'Bundle',
      id,
      ...(language && { language }),
      identifier: { system: system ?? 'urn:ietf:rfc:3986', value: system ? visit.id : `urn:uuid:${id}` },
      type: 'document',
      timestamp: textOf(timestamp),
      entry: resources.map((resource) =>
        ids
          ? { resource: { ...withLinks(resource, links), id: ids.get(addressOf(resource)) } }
          : { fullUrl: `${url}/${addressOf(resource)}`, resource },
      ),
    },
    notes: [
      ...(ids || url !== undefined ? [] : [missing('/url')]),
      ...first.notes.map((note) => noteOfFirst(plan, said, note)),
      ...issuesOfSchema(page.schema, first.json).filter(({ path }) => !path.startsWith('/section')),
      ...once.flatMap(({ notes }) => notes),
      ...issuesOfIds(held, ids),
      ...issuesOfLinks(plan, said, given, held),
      ...issuesOfRequired(plan, said, held),
      ...[...others.map((name) => `/${name}`), ...unread].map(leftOut),
    ],
  };
};

/**
 * A document as a guide asks for it, out of its rules: a schema whose JSON is a `Bundle`, and in your code
 * the fields that write it. The guides that Nube has are made of it, and so is one of your own.
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const defineDocument = <Parts extends DocumentParts>(
  /** What the guide asks for. */
  rules: DocumentRules,
): DocumentSchema<Parts> => {
  let plan: Plan | undefined;
  return guideSchema(Bundle as TSchema, rules, (said: Said) => {
    plan ??= planOf(rules);
    return writeDocument(plan, said);
  }) as unknown as DocumentSchema<Parts>;
};
