/**
 * A text as every service compares it: with no accents, punctuation or double spaces, and in capitals, so
 * `Peña, José María` and `PENA JOSE MARIA` are the same one. Keep what somebody wrote, and compare this.
 *
 * @example
 *   const isSame = comparableText(note.title) === comparableText('Cédula de Ciudadanía');
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md)
 */
export const comparableText = (text: string): string =>
  text
    .normalize('NFD')
    .replaceAll(/\p{M}/gv, '')
    .replaceAll(/[^\p{L}\p{N}]+/gv, ' ')
    .trim()
    .toUpperCase();

/** The words that stay in small letters inside a name: `Ana de la Cruz`. */
const PARTICLES = new Set(['de', 'del', 'la', 'las', 'los']);
/** What stays in capitals: initials with their dots, `D.C.`, and a number after a name, `II`. */
const CAPITALS = /^(?:(?:\p{L}\.)+,?|II|III|IV|DC)$/iv;

const capitalized = (word: string): string =>
  word.toLowerCase().replaceAll(/(?<=^|[\-'’\(])\p{L}/gv, (letter) => letter.toUpperCase());

/**
 * Reads the name of a person or a place that a system writes all in capitals: `ANA DE LA CRUZ` is `Ana de la
 * Cruz`. One that already has capitals and small letters stays as it is, and no accent is added.
 */
export const readName = (text: string): string => {
  const name = text.replaceAll(/[\s_]+/gv, ' ').trim();
  return name !== name.toUpperCase() && name !== name.toLowerCase()
    ? name
    : name
        .split(' ')
        .map((word, index) => {
          if (CAPITALS.test(word)) {
            return word.toUpperCase();
          }
          return index > 0 && PARTICLES.has(word.toLowerCase()) ? word.toLowerCase() : capitalized(word);
        })
        .join(' ');
};

/** Reads a state or a province, which may be a code: `TX` and `TOLIMA`. */
export const readState = (text: string): string => (/^\p{Lu}{2,3}$/v.test(text) ? text : readName(text));
