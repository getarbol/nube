/** What a guide asks for, as data that scripts/generate-guides.ts writes out of the guide. */
import type { FhirResource } from 'fhir/r4';
import type { TSchema } from 'typebox';

import type { ResourceType } from '../resource';

/** The codes a guide closes an element to, each with the name it gives it. */
export type Codes = readonly (readonly [code: string, display: string])[];

/** What a guide asks of an element, beyond what FHIR does. */
export interface ElementRule {
  /** The rule this one adds to: that of an extension, wherever it goes. */
  readonly from?: ElementRule;
  /** Whether it is a list. */
  readonly list?: true;
  /** How many it has at least. */
  readonly min?: number;
  /** How many it has at most. None, with 0. */
  readonly max?: number;
  /** The one value it takes, or what its value has at least. */
  readonly only?: unknown;
  /** The codes it takes. */
  readonly codes?: Codes;
  /** The profiles, or the types, of the resources it may point to. */
  readonly targets?: readonly string[];
  /** The types a choice takes, such as `DateTime` of `onset[x]`. */
  readonly types?: readonly string[];
  /** What it asks of its own fields. */
  readonly parts?: Readonly<Record<string, ElementRule>>;
  /** The kinds of value a list has, by the name the guide gives each. */
  readonly slices?: Readonly<Record<string, ElementRule>>;
  /** Whether the list takes no other kind. */
  readonly closed?: true;
  /**
   * Whether it changes what the rest means, as HL7 says of `clinicalStatus` or `doNotPerform`: without it, a
   * resource says another thing.
   */
  readonly modifies?: true;
}

/** An element that a guide has no place for, such as the phone of a patient in the RDA. */
export const ABSENT: ElementRule = { max: 0 };
/** An element that a guide always has. */
export const REQUIRED: ElementRule = { min: 1 };
/**
 * An element that always has the same value, such as the system of a code.
 *
 * @example
 *   fixed('http://loinc.org'); // { min: 1, only: 'http://loinc.org' }
 */
export const fixed = (only: unknown): ElementRule => ({ min: 1, only });

/** What a guide asks of the dates of a period. */
export interface PeriodRule {
  /** Whether each says its day, and not a month or a year alone. */
  readonly days?: true;
  /** Whether both are in the past, and in order. */
  readonly past?: true;
  /** How many years ago they were at most. */
  readonly years?: number;
  /** Where its days are counted: `America/Bogota`. By default, `UTC`. */
  readonly timeZone?: string;
}

/** What a guide asks of one type of resource. */
export interface ProfileRules {
  /** The name the guide gives it. */
  readonly name: string;
  /** Its address, which a resource says in `meta.profile`. */
  readonly url: string;
  /** What the guide names in another way than HL7 and WHO do. */
  readonly renames?: Readonly<Record<string, string>>;
  /** What it asks of each field. */
  readonly parts: Readonly<Record<string, ElementRule>>;
  /** What it asks of each period, by its place: `event.period`. */
  readonly periods?: Readonly<Record<string, PeriodRule>>;
}

/** What a guide asks of one type of resource, and the schema of that type. */
export interface ProfileGuide extends ProfileRules {
  readonly resourceType: ResourceType;
  readonly schema: TSchema;
}

/** What a guide asks of a document. */
export interface DocumentRules {
  /** The name of the document. */
  readonly name: string;
  /** Its address in the guide. */
  readonly url: string;
  /** The title that the guide gives it, which goes when the visit says none. */
  readonly title?: string;
  /** How it writes its first page: who, when, and its sections. */
  readonly composition: TSchema;
  /** How it writes each resource: a profile of the guide, or the resource as FHIR has it. */
  readonly profiles: readonly TSchema[];
  /** The profiles of which it always has a resource. */
  readonly required: readonly string[];
  /** Whether it takes no other resource. */
  readonly closed?: true;
  /**
   * The id that a resource has in a registry of the country, if it is in one. With it, the resources of the
   * document point to one another by their id alone, `#CC-1234567890`, and Nube numbers the rest:
   * `#Condition-0`.
   */
  readonly registeredId?: (resource: FhirResource) => string | undefined;
  /** Where its number is from, in `Bundle.identifier.system`. */
  readonly identifierSystem?: string;
  /** What a section with nothing tells who reads it, when the guide has its own words for that. */
  readonly emptyText?: string;
}

/** An object of a resource. */
export type Fields = Readonly<Record<string, unknown>>;
/** A field, or a kind of value of a list, and its rule. */
export type Named = readonly [name: string, rule: ElementRule];

/**
 * The fields that say how a guide words a thing, and nothing of the patient: the guide's own words take their
 * place.
 */
export const WORDING: ReadonlySet<string> = new Set(['id', 'display', 'title']);

/** Whether a value is an object with fields. */
export const isObject = (said: unknown): said is Fields =>
  typeof said === 'object' && said !== null && !Array.isArray(said);

/** A rule with what the one it starts from asks for. */
const wholeRule = ({ from, ...rule }: ElementRule): ElementRule => {
  if (!from) {
    return rule;
  }
  const start = wholeRule(from);
  return { ...start, ...rule, parts: { ...start.parts, ...rule.parts } };
};
/** Makes something of each rule once, since every resource is read by the same ones. */
const oncePerRule = <Made>(make: (rule: ElementRule) => Made): ((rule: ElementRule) => Made) => {
  const made = new WeakMap<ElementRule, Made>();
  return (rule) => {
    const one = made.get(rule) ?? make(rule);
    made.set(rule, one);
    return one;
  };
};
const wholeRules = (rules: ElementRule['parts'] = {}): readonly Named[] =>
  Object.entries(rules).map(([name, rule]) => [name, wholeRule(rule)]);
/** The fields a rule asks for. */
export const fieldRules = oncePerRule(({ parts }) => wholeRules(parts));
/** The kinds of value a list has. */
export const sliceRules = oncePerRule(({ slices }) => wholeRules(slices));
/** What a list asks of a value of any kind. */
export const withoutSlices = oncePerRule(({ slices: _, ...rule }) => rule);
/** The same rule, of what must be there. */
export const requiredRule = oncePerRule((rule) => ({ ...rule, min: 1 }));
/** The kinds a value of a list may be of: the list's own rule when it names none. */
export const listKinds = (rule: ElementRule): ElementRule[] => {
  const slices = sliceRules(rule).map(([, slice]) => slice);
  return slices.length > 0 ? slices : [rule];
};
