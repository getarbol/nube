/** The sections of the first page of a document: what each holds, or why it holds nothing. */
import type {
  CodeableConcept,
  Composition,
  CompositionSection,
  Narrative,
  Reference,
  Resource as AnyResource,
} from '../r4/index';
import { sliceFor } from './agreement';
import { addressOf, referencesIn } from './page';
import type { Page } from './page';
import { slicesOf } from './rules';
import type { DocumentRules, ElementRule, Named } from './rules';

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
const emptyReasonOf = (reason: EmptyReason): CodeableConcept => ({
  coding: [
    {
      system: 'http://terminology.hl7.org/CodeSystem/list-empty-reason',
      code: reason,
      display: EMPTY_REASONS[reason],
    },
  ],
});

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
  guide: DocumentRules,
  slices: readonly Named[],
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
  [name, { parts = {} }]: Named,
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
export const sectionsOf = (
  guide: DocumentRules,
  composition: Partial<Composition>,
  empty: Readonly<Record<string, EmptyReason>>,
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
