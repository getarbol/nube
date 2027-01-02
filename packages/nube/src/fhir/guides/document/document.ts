/**
 * A document that a guide asks for, such as Colombia's RDA or the International Patient Summary: what was
 * written of a visit in your code, and the `Bundle` of the guide in JSON.
 */
import type { TSchema } from 'typebox';

import type { Written } from '../../../core/schemas/writer';
import { Bundle } from '../../r4/bundle';
import { parseTimestampOrNow } from '../dates';
import { findSchemaIssues, leftOut, missing } from '../issues';
import { assignIds, listReferences, plainId, relativeUrl, withLinks, withPlainIds } from '../page';
import type { Page } from '../page';
import { applyProfile } from '../profile';
import type { DocumentRules } from '../rules';
import { guideSchema } from '../schema';
import { buildComposition, relocateNote } from './composition';
import { findBrokenLinks, findIdIssues, findMissingResources } from './issues';
import type { DocumentParts, DocumentSchema, Visit } from './parts';
import { planDocument } from './plan';
import type { Plan } from './plan';
import { listResources, writeResource } from './resources';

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

/** The addresses a document reaches from some of its own, one step at a time. A reader finds no other. */
const findReached = (
  addresses: readonly string[],
  pages: ReadonlyMap<string, Page>,
  reached: ReadonlySet<string> = new Set(),
): ReadonlySet<string> => {
  const next = new Set(addresses.filter((address) => pages.has(address) && !reached.has(address)));
  return next.size === 0
    ? reached
    : findReached(
        [...next].flatMap((address) => listReferences(pages.get(address)?.resource)),
        pages,
        new Set([...reached, ...next]),
      );
};

/** A visit as the document that a guide asks for. */
const writeDocument = (plan: Plan, original: Visit): Written => {
  const { page, takes, registeredId, identifierSystem: system } = plan;
  // The ids of these are read inside the document alone, so nobody looks for one by what it was.
  const visit = registeredId
    ? { ...(withPlainIds(original) as Visit), id: plainId(original.id ?? '') }
    : original;
  const { id, url, language, timestamp = Temporal.Now.instant() } = visit;
  const now = parseTimestampOrNow(timestamp);
  const given = listResources(plan, visit);
  const written = given.map((one) => ({
    address: relativeUrl(one.resource),
    ...writeResource(plan, one, now),
  }));
  // What is in several places goes once, as the first of them asks for it.
  const once = written.filter(
    ({ address, page: one }, index) =>
      !one || written.findIndex((other) => other.address === address) === index,
  );
  const pages = new Map(once.flatMap(({ address, page: one }) => (one ? [[address, one] as const] : [])));
  const first = applyProfile(page, buildComposition(plan, visit), '', now);
  const reached = findReached(listReferences(first.json), pages);
  const held = [...pages].flatMap(([address, one]) => (reached.has(address) ? [one] : []));
  const unread = [...pages].flatMap(([address, { at }]) => (reached.has(address) ? [] : [at]));
  const own = new Set([...FIELDS, ...Object.keys(takes), ...(registeredId ? [] : ['url'])]);
  const others = Object.keys(visit).filter((name) => !own.has(name));

  const resources = [first.json, ...held.map(({ resource }) => resource)];
  const ids = registeredId && assignIds(resources, registeredId);
  const links = new Map([...(ids ?? [])].map(([address, one]) => [address, `#${one}`]));
  return {
    json: {
      resourceType: 'Bundle',
      id,
      ...(language && { language }),
      identifier: { system: system ?? 'urn:ietf:rfc:3986', value: system ? original.id : `urn:uuid:${id}` },
      type: 'document',
      timestamp: String(timestamp),
      entry: resources.map((resource) =>
        ids
          ? { resource: { ...withLinks(resource, links), id: ids.get(relativeUrl(resource)) } }
          : { fullUrl: `${url}/${relativeUrl(resource)}`, resource },
      ),
    },
    notes: [
      ...(ids || url !== undefined ? [] : [missing('/url')]),
      ...first.notes.map((note) => relocateNote(plan, visit, note)),
      ...findSchemaIssues(page.schema, first.json).filter(({ path }) => !path.startsWith('/section')),
      ...once.flatMap(({ notes }) => notes),
      ...findIdIssues(held, ids),
      ...findBrokenLinks(plan, visit, given, held),
      ...findMissingResources(plan, visit, held),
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
  return guideSchema(Bundle as TSchema, rules, (visit: Visit) => {
    plan ??= planDocument(rules);
    return writeDocument(plan, visit);
  }) as unknown as DocumentSchema<Parts>;
};
