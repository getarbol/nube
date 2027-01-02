/** What the number of a document is once it is clean, case by case, for whoever computes an id from it. */
import type { CleanDocument, ColombianDocumentType } from '../core/schemas/documents';

/** A document as it comes, and what every service that compares documents answers for it. */
export interface DocumentCase {
  /** What the case shows, as the name of a test says it. */
  readonly title: string;
  /** The document as somebody wrote it. */
  readonly document: {
    /** Its type, which says whether the zeros before the number mean something. */
    readonly documentType: ColombianDocumentType;
    /** Its number, with the points, spaces or zeros that the case is about. */
    readonly documentNumber: string;
  };
  /** The same one with its number clean, or `undefined` when it has none. */
  readonly clean: CleanDocument<ColombianDocumentType> | undefined;
}

type Row = readonly [title: string, type: ColombianDocumentType, number: string, clean: string | undefined];
const ROWS: readonly Row[] = [
  ['a clean number stays as it is', 'CC', '1020304050', '1020304050'],
  ['points go', 'CC', '1.020.304.050', '1020304050'],
  ['dashes go', 'TI', '102030-40506', '10203040506'],
  ['spaces go, around it and inside', 'CC', '  1020 304 050 ', '1020304050'],
  ['a tab, a new line and a space that does not break go too', 'CC', '\t1020\u00A0304\n050', '1020304050'],
  ['letters are capitals', 'PA', 'ab123456', 'AB123456'],
  ['the zeros before a CN go', 'CN', '0012345678', '12345678'],
  ['the zeros before an RC go', 'RC', '0012345678', '12345678'],
  ['the zeros before a TI go', 'TI', '0012345678', '12345678'],
  ['the zeros before a CC go', 'CC', '0012345678', '12345678'],
  ['the zeros before a CD go', 'CD', '0012345678', '12345678'],
  ['the zeros before a CE go', 'CE', '0012345678', '12345678'],
  ['the zeros before a PT go', 'PT', '0012345678', '12345678'],
  ['the zeros before a PPT go', 'PPT', '0012345678', '12345678'],
  ['the zeros before a DE go', 'DE', '0012345678', '12345678'],
  ['the zeros of a PA stay', 'PA', '0012345678', '0012345678'],
  ['the zeros of an SC stay', 'SC', '0012345678', '0012345678'],
  ['the zeros of a PE stay', 'PE', '0012345678', '0012345678'],
  ['the zeros of a PC stay', 'PC', '0012345678', '0012345678'],
  ['the zeros of a RUT stay', 'RUT', '0012345678', '0012345678'],
  ['an AS has a number, and it is of nobody', 'AS', '0012345678', '0012345678'],
  ['an MS has a number, and it is of nobody', 'MS', '0012345678', '0012345678'],
  ['an SI has a number, and it is of nobody', 'SI', '0012345678', '0012345678'],
  ['zeros behind points go once the points do', 'CC', '0.012.345', '12345'],
  ['zeros inside and after a number stay', 'CC', '1002003000', '1002003000'],
  ['a zero stays when a letter follows it', 'CE', '00A12345', '0A12345'],
  ['three characters are enough', 'CC', '123', '123'],
  ['two are not', 'CC', '12', undefined],
  ['two are not, once the zeros go', 'CC', '00012', undefined],
  ['zeros alone are no number', 'CC', '0000000000', undefined],
  ['zeros alone stay where zeros stay', 'PA', '0000000000', '0000000000'],
  ['twenty characters are the most', 'PA', '12345678901234567890', '12345678901234567890'],
  ['twenty-one are no number, and nothing cuts them', 'PA', '123456789012345678901', undefined],
  ['twenty-one are twenty, once a zero goes', 'CC', '012345678901234567890', '12345678901234567890'],
  ['a number that its type cannot have is clean too', 'CC', '123456789012345', '123456789012345'],
  ['a comma is part of no number', 'CC', '1,020,304', undefined],
  ['a slash is part of no number', 'CC', '1020304/1', undefined],
  ['a letter with an accent is part of no number', 'PA', 'Á1234567', undefined],
  ['a long dash is part of no number', 'CC', '1020\u2013304', undefined],
  ['digits of another script are no number', 'CC', '\uFF11\uFF12\uFF13\uFF14', undefined],
  ['two numbers are no number', 'CC', '1020304050;1020304051', undefined],
  ['nothing is no number', 'CC', '', undefined],
];
/** The types that say that nobody knows who the person is. */
const NOBODY: ReadonlySet<ColombianDocumentType> = new Set(['AS', 'MS', 'SI']);

/**
 * What `readDocument` answers, case by case. A system with its own copy of the rule, in another language or
 * in a database, runs them too: two that answer something else give one patient two ids.
 *
 * @example
 *   for (const { document, clean } of documentCases) {
 *     expect(readDocument(document)).toEqual(clean);
 *   }
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md)
 */
export const documentCases: readonly DocumentCase[] = ROWS.map(
  ([title, documentType, documentNumber, number]) => ({
    title,
    document: { documentType, documentNumber },
    clean:
      number === undefined
        ? undefined
        : { documentType, documentNumber: number, identifiesPerson: !NOBODY.has(documentType) },
  }),
);
