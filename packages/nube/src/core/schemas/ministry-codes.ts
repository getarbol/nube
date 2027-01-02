/**
 * What the two reports of Colombia's Ministry of Health write for the same thing, which is not always the
 * same code. A service keeps what it means, and writes the code of a report when it makes that report.
 */
import type { DocumentType } from './documents';

/**
 * A report of the Ministry of Health: `rda`, the summary of an attention, and `rips`, which goes with its
 * invoice.
 */
export type MinistryReport = 'rda' | 'rips';
/** Where somebody lives, as both reports ask for it. */
export type ResidenceZone = 'urban' | 'rural';

type CodeOf<Code extends string> = Readonly<Record<MinistryReport, Code | undefined>>;
const inBoth = <const Code extends string>(code: Code): CodeOf<Code> => ({ rda: code, rips: code });

/**
 * The RDA: the lists `ColombianPersonIdentifier` and `ColombianResidenceZone` of its guide. RIPS: the tables
 * `TipoIdPISIS` and `ZonaVersion2` of SISPRO, which the technical document of July 15, 2026 refers to, as a
 * public copy of October 2026 has them.
 */
const DOCUMENT_TYPES: Readonly<Partial<Record<DocumentType, CodeOf<string>>>> = {
  CC: inBoth('CC'),
  TI: inBoth('TI'),
  RC: inBoth('RC'),
  CN: inBoth('CN'),
  CE: inBoth('CE'),
  PA: inBoth('PA'),
  PE: inBoth('PE'),
  SC: inBoth('SC'),
  CD: inBoth('CD'),
  DE: inBoth('DE'),
  PC: inBoth('PC'),
  AS: inBoth('AS'),
  MS: inBoth('MS'),
  SI: inBoth('SI'),
  // The temporary protection permit. PT is its code in RIPS, and another permit in the RDA.
  PPT: { rda: 'PPT', rips: 'PT' },
  PT: { rda: 'PT', rips: undefined },
  RUT: { rda: 'RUT', rips: undefined },
};
const RESIDENCE_ZONES: Readonly<Record<ResidenceZone, Readonly<Record<MinistryReport, '01' | '02'>>>> = {
  urban: { rda: '01', rips: '02' },
  rural: { rda: '02', rips: '01' },
};

/**
 * The code of a type of document in a report, or `undefined` when the report has none for it. The temporary
 * protection permit is `PPT` in the RDA and `PT` in RIPS. The RDA's own `PT` is another permit, which RIPS
 * has no code for: what has no code goes to a person, and never as another type.
 *
 * @example
 *   documentTypeCode('PPT', 'rips'); // 'PT'
 *   documentTypeCode('PT', 'rips'); // undefined
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md)
 */
export const documentTypeCode = (
  /** The type as Nube has it, such as `PPT`. */
  documentType: DocumentType,
  /** The report that the code goes in. */
  report: MinistryReport,
): string | undefined => DOCUMENT_TYPES[documentType]?.[report];

/**
 * The code of a residence zone in a report. Urban is `01` in the RDA and `02` in RIPS, and rural is the
 * opposite.
 *
 * @example
 *   extensionResidenceZone(residenceZoneCode('urban', 'rda'));
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md)
 */
export const residenceZoneCode = (
  /** Where the person lives. */
  zone: ResidenceZone,
  /** The report that the code goes in. */
  report: MinistryReport,
): '01' | '02' => RESIDENCE_ZONES[zone][report];
