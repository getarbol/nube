/** A person's name in FHIR, for one family name, as in the United States, and for two, as in Colombia. */
import type { HumanName } from './r4/index';

const FAMILIES = [
  'http://hl7.org/fhir/StructureDefinition/humanname-fathers-family',
  'http://hl7.org/fhir/StructureDefinition/humanname-mothers-family',
] as const;

/** A person's name, in parts, for `personName`. */
export interface NameParts {
  /** The first name and the others, in order: `['Ana', 'María']`. Empty for a person with a family name alone. */
  given: readonly string[];
  /** The family name, or the father's and the mother's: `['Smith']` or `['Rojas', 'Díaz']`. */
  family: readonly [string] | readonly [string, string];
}

/** A person's name as FHIR writes it. Two family names are one text, and each apart in HL7's own extensions. */
export const personName = ({ given, family }: NameParts): HumanName => ({
  use: 'official',
  text: [...given, ...family].join(' '),
  family: family.join(' '),
  ...(family.length === 2
    ? {
        _family: { extension: FAMILIES.map((url, at) => ({ url, valueString: family[at] ?? '' })) },
      }
    : {}),
  ...(given.length > 0 ? { given: [...given] } : {}),
});
