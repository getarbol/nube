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

/**
 * A person's official name as a FHIR `HumanName`: `given` is a list with the first name first, and `family` one text. Two family
 * names are that text, and each is apart too, in HL7's own extensions, so none is ever guessed from the whole.
 */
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
