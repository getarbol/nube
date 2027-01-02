import { listReferences } from '../page';
/** The rules of a document as writing one needs them. */
import type { DocumentRules, ElementRule, ProfileGuide } from '../rules';
import { fieldRules, sliceRules } from '../rules';
import { getProfileRules } from '../schema';
import { listSections } from '../section';
import type { Section } from '../section';

/** The fields of a document with a resource that the first page names, and what each is there. */
export const NAMED = { patient: 'subject', encounter: 'encounter', author: 'author', custodian: 'custodian' };

/** The rules of a document as writing one needs them, which are read once. */
export interface Plan extends DocumentRules {
  /** The rules of the first page. */
  readonly page: ProfileGuide;
  readonly sections: readonly Section[];
  /** The rules of each resource. */
  readonly profileRules: readonly ProfileGuide[];
  /** The types of the resources that go as FHIR has them. */
  readonly plain: ReadonlySet<string>;
  /** The names of the profiles that each field takes. */
  readonly takes: Readonly<Record<string, readonly string[]>>;
  /** What the guide itself points to, such as the Ministry, which whoever receives it knows. */
  readonly known: ReadonlySet<string>;
}
/** The references that a rule writes itself. */
const fixedReferences = (rule: ElementRule): string[] => [
  ...listReferences(rule.only),
  ...[...fieldRules(rule), ...sliceRules(rule)].flatMap(([name, part]) =>
    name === 'reference' && typeof part.only === 'string' ? [part.only] : fixedReferences(part),
  ),
];
export const planDocument = (rules: DocumentRules): Plan => {
  const page = getProfileRules(rules.composition);
  if (!page) {
    throw new TypeError(`${rules.name} needs the profile of its Composition.`);
  }
  const sections = listSections(page);
  const profileRules = rules.profiles.flatMap((profile) => getProfileRules(profile) ?? []);
  const named = Object.entries(NAMED).map(
    ([field, name]) => [field, page.parts[name]?.targets ?? []] as const,
  );
  return {
    ...rules,
    page,
    sections,
    profileRules,
    plain: new Set(
      rules.profiles.flatMap((held) => (getProfileRules(held) ? [] : [(held as { $id?: string }).$id ?? ''])),
    ),
    takes: Object.fromEntries([...named, ...sections.map(({ field, takes }) => [field, takes] as const)]),
    known: new Set(profileRules.flatMap(fixedReferences)),
  };
};
