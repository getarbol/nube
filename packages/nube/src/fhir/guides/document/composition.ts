/** The first page of a document, FHIR's `Composition`. */
import type { FhirResource, Reference } from 'fhir/r4';

import type { GuideNote } from '../../../core/schemas/writer';
import { missing, refused } from '../issues';
import { relativeUrl } from '../page';
import { emptySectionMessage, writeSection } from '../section';
import type { Visit } from './parts';
import { NAMED } from './plan';
import type { Plan } from './plan';

const createLink = (resource: FhirResource): Reference => ({ reference: relativeUrl(resource) });

/** The first page of a document: who and when, and what each section has. */
export const buildComposition = ({ title: own, sections, emptyText }: Plan, visit: Visit): FhirResource => {
  const { id, status, title = own, date, confidentiality, event, relatesTo, attester } = visit;
  const named = Object.entries(NAMED).map(([field, name]) => {
    const held = visit[field] as FhirResource | FhirResource[] | undefined;
    return [name, Array.isArray(held) ? held.map(createLink) : held && createLink(held)] as const;
  });
  return {
    resourceType: 'Composition',
    id,
    status,
    title,
    date: date && String(date),
    confidentiality,
    event,
    relatesTo,
    ...Object.fromEntries(named),
    attester: attester?.map(({ party, ...one }) => ({ ...one, ...(party && { party: createLink(party) }) })),
    section: sections.flatMap((section) => writeSection(section, visit[section.field], emptyText)),
  } as unknown as FhirResource;
};

const IN_SECTION = /^\/section(?:\/(?<index>\d+)(?:\/entry\/(?<entry>\d+))?|$)/v;
/** A note of the first page, by the field of the visit it is of. */
export const relocateNote = ({ sections }: Plan, visit: Visit, note: GuideNote): GuideNote => {
  const { index, entry } = IN_SECTION.exec(note.path)?.groups ?? {};
  const written = sections.filter((section) => writeSection(section, visit[section.field]).length > 0);
  const section =
    index === undefined
      ? sections.find(({ name }) => note.message === `must have ${name}`)
      : written[Number(index)];
  if (!section) {
    return { ...note, path: note.path.replace(/^\/subject/v, '/patient') };
  }
  const at = `/${section.field}`;
  return note.code === 'MISSING'
    ? missing(at, emptySectionMessage(section))
    : refused(entry === undefined ? at : `${at}/${entry}`);
};
