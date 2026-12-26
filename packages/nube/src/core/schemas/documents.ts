/**
 * The identity documents of Colombia and the United States, by the codes of each country's own standard. None is in
 * both.
 */
import { Type } from 'typebox';
import type { Static, TEnum } from 'typebox';

import { named } from './named';

const COLOMBIAN = [
  'CC',
  'TI',
  'RC',
  'CN',
  'CE',
  'PA',
  'PT',
  'PPT',
  'PE',
  'SC',
  'CD',
  'DE',
  'PC',
  'RUT',
  'AS',
  'MS',
  'SI',
] as const;
const COLOMBIAN_NAMES =
  'CC: cédula de ciudadanía. TI: tarjeta de identidad. RC: registro civil. CN: certificado de nacido vivo. CE: cédula de extranjería. PA: pasaporte. PT: permiso temporal de permanencia. PPT: permiso por protección temporal. PE: permiso especial de permanencia. SC: salvoconducto. CD: carné diplomático. DE: documento extranjero. PC: PEP-TUTOR. RUT: registro único tributario. AS: adulto sin identificar. MS: menor sin identificar. SI: sin identificación.';
const UNITED_STATES = ['SS', 'MC', 'MA', 'DL', 'PRC', 'PPN'] as const;
const UNITED_STATES_NAMES =
  'SS: Social Security number. MC: Medicare number (MBI). MA: Medicaid number, of a state. DL: driver’s license, of a state. PRC: permanent resident card. PPN: passport, of any country.';

/** The schema of the types of one country, or of several. */
const documentTypes = <Code extends string>(
  $id: string,
  description: string,
  ...countries: readonly (readonly Code[])[]
): TEnum<Code[]> => Type.Enum(countries.flat(), { $id, description });

/** The type of an identity document of Colombia, as the Ministry of Health codes it, named `ColombianDocumentType`. */
export const ColombianDocumentType = documentTypes(
  'ColombianDocumentType',
  `The type of an identity document of Colombia. ${COLOMBIAN_NAMES}`,
  COLOMBIAN
);
/** The type of an identity document of Colombia, as the Ministry of Health codes it. */
export type ColombianDocumentType = Static<typeof ColombianDocumentType>;

/** The type of an identity document of the United States, as HL7 codes it, named `UsDocumentType`. */
export const UsDocumentType = documentTypes(
  'UsDocumentType',
  `The type of an identity document in the United States. ${UNITED_STATES_NAMES}`,
  UNITED_STATES
);
/** The type of an identity document of the United States, as HL7 codes it. */
export type UsDocumentType = Static<typeof UsDocumentType>;

/** The type of an identity document as another system says it, of either country, named `DocumentType`. */
export const DocumentType = documentTypes<ColombianDocumentType | UsDocumentType | 'custom'>(
  'DocumentType',
  `The type of an identity document. Of Colombia, ${COLOMBIAN_NAMES} Of the United States, ${UNITED_STATES_NAMES} custom: another type of the payer: read payerDocumentType.`,
  COLOMBIAN,
  UNITED_STATES,
  ['custom']
);
/** The type of an identity document as another system says it, of either country. */
export type DocumentType = Static<typeof DocumentType>;

/** The number of an identity document of either country, named `DocumentNumber`. */
export const DocumentNumber = named(
  Type.String({
    $id: 'DocumentNumber',
    pattern: '^[0-9A-Z]{1,20}$',
    description:
      'The number of an identity document, with no points, spaces or dashes, and its letters in capitals.',
    examples: ['1020304050'],
  })
);
/** The number of an identity document of either country. */
export type DocumentNumber = Static<typeof DocumentNumber>;
