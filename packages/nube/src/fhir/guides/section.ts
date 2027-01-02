/** The sections of the first page of a document: what each holds, or why it holds nothing. */
import type { CodeableConcept, CompositionSection, FhirResource, Narrative, Reference } from 'fhir/r4';

import { relativeUrl } from './page';
import { sliceRules } from './rules';
import type { ElementRule, ProfileRules } from './rules';

/** Why a section has nothing, by the codes of HL7. */
export type EmptyReason = 'nilknown' | 'notasked' | 'withheld' | 'unavailable' | 'notstarted' | 'closed';
const EMPTY_REASONS: Record<EmptyReason, string> = {
  nilknown: 'Nil Known',
  notasked: 'Not Asked',
  withheld: 'Information Withheld',
  unavailable: 'Unavailable',
  notstarted: 'Not Started',
  closed: 'Closed',
};
const REASONS = 'http://terminology.hl7.org/CodeSystem/list-empty-reason';
const isReason = (said: unknown): said is EmptyReason =>
  typeof said === 'string' && Object.hasOwn(EMPTY_REASONS, said);
const createEmptyReason = (reason: EmptyReason): CodeableConcept => ({
  coding: [{ system: REASONS, code: reason, display: EMPTY_REASONS[reason] }],
});

/** The one reason that a guide takes for a section with nothing, as the RDA does. None, when it takes several. */
const getFixedReason = ({ parts }: ElementRule): EmptyReason | undefined => {
  const only = parts?.emptyReason?.parts?.coding?.parts?.code?.only;
  return isReason(only) ? only : undefined;
};
/** Why a section has nothing: what the visit says, or what the guide always says of an empty list. */
const findReason = (rule: ElementRule, said: unknown): EmptyReason | undefined => {
  if (isReason(said)) {
    return said;
  }
  return Array.isArray(said) && said.length === 0 ? getFixedReason(rule) : undefined;
};

/** A section of a guide, by the field of a visit that has what it holds. */
export interface Section {
  /** The name that the guide gives it: `sectionAllergies`. */
  readonly name: string;
  /** The field of a visit with what it holds: `allergies`. */
  readonly field: string;
  readonly rule: ElementRule;
  /** The names of the profiles and the types of the resources that it takes. */
  readonly takes: readonly string[];
}
const listTargets = ({ parts }: ElementRule): readonly string[] =>
  [parts?.entry, ...Object.values(parts?.entry?.slices ?? {})].flatMap((rule) => rule?.targets ?? []);
/** The sections of the first page of a document. */
export const listSections = ({ parts }: ProfileRules): Section[] =>
  sliceRules(parts.section ?? {}).map(([name, rule]) => ({
    name,
    // `sectionAllergies` is `allergies` in a visit.
    field: name.replace(/^section(?<first>.)/v, (_whole, first: string) => first.toLowerCase()),
    rule,
    takes: listTargets(rule),
  }));
/** What a section that has nothing is told. */
export const emptySectionMessage = ({ rule }: Section): string => {
  if (rule.parts?.emptyReason?.max === 0 || rule.parts?.entry?.min) {
    return 'must have at least one';
  }
  return getFixedReason(rule)
    ? 'must be a list, empty when there is none'
    : "must have at least one, or say why it has none: 'nilknown'";
};

/** What people call a resource: the text of its code, or its first coding's name. */
const getResourceLabel = (resource: FhirResource): string => {
  const fields = resource as unknown as Record<string, CodeableConcept | undefined>;
  const code = fields.code ?? fields.medicationCodeableConcept ?? fields.vaccineCode;
  const [coding] = code?.coding ?? [];
  return code?.text ?? coding?.display ?? coding?.code ?? relativeUrl(resource);
};
const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escaped = (text: string): string => text.replaceAll(/[&<>"]/gv, (mark) => ENTITIES[mark] ?? mark);
/** The text of a section, which a person can read with no program. */
const createNarrative = (markup: string): Narrative => ({
  status: 'generated',
  div: `<div xmlns="http://www.w3.org/1999/xhtml">${markup}</div>`,
});
const htmlList = (lines: readonly string[]): string =>
  `<ul>${lines.map((line) => `<li>${escaped(line)}</li>`).join('')}</ul>`;
/** `Past Illness Hx`, of `sectionPastIllnessHx`: the title of a section that the guide does not title. */
const createSectionTitle = (name: string): string =>
  name.replace(/^section/v, '').replaceAll(/([a-z])([A-Z])/gv, '$1 $2');

/** A section with what the visit has for it, or why it has nothing. None, when nobody says why. */
export const writeSection = (
  { name, rule }: Section,
  said: unknown,
  emptyText?: string,
): CompositionSection[] => {
  const { code, text } = rule.parts ?? {};
  const held = Array.isArray(said) ? (said as FhirResource[]) : [];
  const reason = findReason(rule, said);
  if (held.length === 0 && !reason) {
    return [];
  }
  const section = {
    title: createSectionTitle(name),
    ...(code?.only ? { code: code.only as CodeableConcept } : {}),
  };
  if (reason) {
    // FHIR takes no section with nothing in it, so one that is empty says so in words too.
    const words = escaped(emptyText ?? EMPTY_REASONS[reason]);
    return [{ ...section, text: createNarrative(words), emptyReason: createEmptyReason(reason) }];
  }
  return [
    {
      ...section,
      ...(text?.min ? { text: createNarrative(htmlList(held.map(getResourceLabel))) } : {}),
      entry: held.map((resource): Reference => ({ reference: relativeUrl(resource) })),
    },
  ];
};
