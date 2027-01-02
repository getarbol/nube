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

/**
 * What each report writes for a type of document. One with no code has none there. The RDA: the lists
 * `ColombianPersonIdentifier` and `ColombianResidenceZone` of its guide. RIPS: the tables `TipoIdPISIS` and
 * `ZonaVersion2` of SISPRO, which the technical document of July 15, 2026 refers to, as a public copy of
 * October 2026 has them.
 */
const DOCUMENT_TYPES: Readonly<
  Partial<Record<DocumentType, Readonly<Partial<Record<MinistryReport, string>>>>>
> = {
  CC: { rda: 'CC', rips: 'CC' },
  TI: { rda: 'TI', rips: 'TI' },
  RC: { rda: 'RC', rips: 'RC' },
  CN: { rda: 'CN', rips: 'CN' },
  CE: { rda: 'CE', rips: 'CE' },
  PA: { rda: 'PA', rips: 'PA' },
  PE: { rda: 'PE', rips: 'PE' },
  SC: { rda: 'SC', rips: 'SC' },
  CD: { rda: 'CD', rips: 'CD' },
  DE: { rda: 'DE', rips: 'DE' },
  PC: { rda: 'PC', rips: 'PC' },
  AS: { rda: 'AS', rips: 'AS' },
  MS: { rda: 'MS', rips: 'MS' },
  SI: { rda: 'SI', rips: 'SI' },
  // The temporary protection permit. PT is its code in RIPS, and another permit in the RDA.
  PPT: { rda: 'PPT', rips: 'PT' },
  PT: { rda: 'PT' },
  RUT: { rda: 'RUT' },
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
