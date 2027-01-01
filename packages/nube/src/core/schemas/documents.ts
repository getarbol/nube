/**
 * The identity documents of Colombia and the United States, by the codes of each country's own standard. None
 * is in both.
 */
import { Type } from 'typebox';
import type { Static, TEnum, TObjectOptions } from 'typebox';

import { named } from './named';

const COLOMBIAN = {
  CC: 'cédula de ciudadanía',
  TI: 'tarjeta de identidad',
  RC: 'registro civil',
  CN: 'certificado de nacido vivo',
  CE: 'cédula de extranjería',
  PA: 'pasaporte',
  PT: 'permiso temporal de permanencia',
  PPT: 'permiso por protección temporal',
  PE: 'permiso especial de permanencia',
  SC: 'salvoconducto',
  CD: 'carné diplomático',
  DE: 'documento extranjero',
  PC: 'PEP-TUTOR',
  RUT: 'registro único tributario',
  AS: 'adulto sin identificar',
  MS: 'menor sin identificar',
  SI: 'sin identificación',
} as const;
/**
 * What payers of Colombia have besides the Ministry's types. None is a code of FHIR nor of RIPS, so
 * `ColombianDocument` takes none and no `Identifier` is written with one. Decree 2268 of 1995, article 63,
 * gave the TE to foreigners of 7 to 18 years, and Decree 1743 of 2015, article 54, gives them a CE.
 */
const OF_PAYERS = {
  NU: 'número único de identificación (NUIP), of a payer that does not say whether the document is an RC, a TI or a CC',
  PD: 'pasaporte diplomático, which is not the CD',
  TE: 'tarjeta de extranjería, which foreign minors had before the CE was also theirs',
  RM: 'registro médico, of a doctor',
} as const;
const UNITED_STATES = {
  SS: 'Social Security number',
  MC: 'Medicare number (MBI)',
  MA: 'Medicaid number, of a state',
  DL: 'driver’s license, of a state',
  PRC: 'permanent resident card',
  PPN: 'passport, of any country',
} as const;
const OTHER = { custom: 'another type of the payer: read payerDocumentType' } as const;

/** `CC: cédula de ciudadanía. TI: tarjeta de identidad.` */
const sayAll = (names: Readonly<Record<string, string>>) =>
  Object.entries(names)
    .map(([code, name]) => `${code}: ${name}.`)
    .join(' ');

/** The schema of the types of one country, or of several. */
const documentTypes = <Code extends string>(
  $id: string,
  description: string,
  ...lists: readonly Readonly<Partial<Record<Code, string>>>[]
): TEnum<Code[]> =>
  Type.Enum(
    lists.flatMap((names) => Object.keys(names) as Code[]),
    { $id, description },
  );

/**
 * The type of an identity document of Colombia, as the Ministry of Health codes it, named
 * `ColombianDocumentType`.
 */
export const ColombianDocumentType = documentTypes(
  'ColombianDocumentType',
  `The type of an identity document of Colombia. ${sayAll(COLOMBIAN)}`,
  COLOMBIAN,
);
/** The type of an identity document of Colombia, as the Ministry of Health codes it. */
export type ColombianDocumentType = Static<typeof ColombianDocumentType>;

/** The type of an identity document of the United States, as HL7 codes it, named `UsDocumentType`. */
export const UsDocumentType = documentTypes(
  'UsDocumentType',
  `The type of an identity document in the United States. ${sayAll(UNITED_STATES)}`,
  UNITED_STATES,
);
/** The type of an identity document of the United States, as HL7 codes it. */
export type UsDocumentType = Static<typeof UsDocumentType>;

/** The type of an identity document as another system says it, of either country, named `DocumentType`. */
export const DocumentType = documentTypes(
  'DocumentType',
  `The type of an identity document. Of Colombia, ${sayAll(COLOMBIAN)} Of payers of Colombia alone, in no list of its Ministry of Health, ${sayAll(OF_PAYERS)} Of the United States, ${sayAll(UNITED_STATES)} ${sayAll(OTHER)}`,
  COLOMBIAN,
  OF_PAYERS,
  UNITED_STATES,
  OTHER,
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
  }),
);
/** The number of an identity document of either country. */
export type DocumentNumber = Static<typeof DocumentNumber>;

/** How the number of a document is written, and how to say it. */
interface NumberRule {
  readonly number: RegExp;
  readonly has: string;
}
/** A civil registry of 2000 to 2003 has letters in its number, and the child keeps it. */
const REGISTERED: NumberRule = {
  number: /^(?:\d{3,14}|[0-9A-Z]{8,10})$/v,
  has: '3 to 14 digits, or 8 to 10 letters and digits',
};
/** The types whose number has a form of its own. */
const NUMBERS: Readonly<Partial<Record<string, NumberRule>>> = {
  CC: { number: /^\d{3,10}$/v, has: '3 to 10 digits' },
  TI: REGISTERED,
  RC: REGISTERED,
  NU: REGISTERED,
  RUT: { number: /^\d{3,11}$/v, has: '3 to 11 digits' },
  // RIPS, field U02.
  SI: {
    number: /^\d{10}$/v,
    has: '10 digits: the first 5 of the clinic’s REPS code and 5 that the clinic counts',
  },
};

/** A document of Colombia of some types, whose number is checked by its type. */
export const createDocumentSchema = <Code extends string>(
  documentType: TEnum<Code[]>,
  options: TObjectOptions,
) =>
  Type.Refine(
    Type.Object(
      {
        documentType,
        documentNumber: Type.String({
          pattern: '^[0-9A-Z]{3,20}$',
          description:
            'The number of the document, with no points, spaces or dashes, and its letters in capitals. A CC has only digits, 10 at most.',
          examples: ['1020304050'],
        }),
      },
      options,
    ),
    (document) => {
      const { documentType: type, documentNumber } = document as {
        documentType: string;
        documentNumber: string;
      };
      return NUMBERS[type]?.number.test(documentNumber) ?? true;
    },
    (document) => {
      const { documentType: type } = document as { documentType: string };
      return `A ${type} has ${NUMBERS[type]?.has}.`;
    },
  );

const TAKEN = { ...COLOMBIAN, ...OF_PAYERS };
/**
 * A person's identity document as one payer of Colombia takes it, with the types that its portal can look
 * for: `PayerDocument(['CC', 'TI', 'RC', 'NU'])`. Each is described, and its number is checked as
 * `ColombianDocument` does.
 */
export const PayerDocument = <const Code extends keyof typeof TAKEN>(
  /** The types that the payer can look for, by their code here and not in its portal. */
  types: readonly Code[],
) =>
  createDocumentSchema(
    Type.Enum([...types], {
      description: `The type of the identity document. ${types.map((type) => `${type}: ${TAKEN[type]}.`).join(' ')}`,
    }),
    { additionalProperties: false, description: "A person's identity document, as this payer takes it." },
  );
