/**
 * The identity documents of Colombia and the United States, by the codes of each country's own standard. None
 * is in both.
 */
import { Type } from 'typebox';
import type { Static, TEnum, TObjectOptions } from 'typebox';

import { fromNube, named } from './named';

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
  fromNube(
    Type.Enum(
      lists.flatMap((names) => Object.keys(names) as Code[]),
      { $id, description },
    ),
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

/** A number with no spaces, points or dashes, and its letters in capitals. */
export const compactNumber = (text: string): string => text.replaceAll(/[\s.\-]/gv, '').toUpperCase();
/** The types whose number is of digits, so the zeros before it say nothing. */
const NUMERIC: ReadonlySet<DocumentType> = new Set(['CN', 'RC', 'TI', 'CC', 'CD', 'CE', 'PT', 'PPT', 'DE']);
/**
 * The types with which a number is not of one person: who has an AS, an MS or an SI has no document, `custom`
 * is any other type, and each state or country counts its own MA, DL and PPN.
 */
const OF_SEVERAL: ReadonlySet<DocumentType> = new Set(['AS', 'MS', 'SI', 'custom', 'MA', 'DL', 'PPN']);

/** A document whose number is written in the one way that every service compares. */
export interface CleanDocument<Type extends DocumentType = DocumentType> {
  /** Its type, as it came. */
  readonly documentType: Type;
  /** Its number, of 3 to 20 digits and capital letters. */
  readonly documentNumber: string;
  /** Whether both are of one person. When `false`, two people may have the same ones: join nobody by them. */
  readonly identifiesPerson: boolean;
}
/**
 * A document with its number as every service compares it, or `undefined` when what came is no number: it is
 * never cut nor guessed, so keep it as it came and join it to nobody. It removes spaces, points and dashes,
 * writes capitals, and removes the zeros before the number of a CN, RC, TI, CC, CD, CE, PT, PPT or DE. It
 * does not say whether the number is one that the type can have, which `ColombianDocument` checks.
 *
 * The ids of patients are computed from what this answers, so it never changes: another rule is another name.
 *
 * @example
 *   readDocument({ documentType: 'CC', documentNumber: '01.020.304-050' });
 *   // { documentType: 'CC', documentNumber: '1020304050', identifiesPerson: true }
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md)
 */
export const readDocument = <const Type extends DocumentType>({
  documentType,
  documentNumber,
}: {
  /** Its type, which says whether the zeros before the number mean something. */
  readonly documentType: Type;
  /** Its number as somebody wrote it, with its points, spaces and zeros. */
  readonly documentNumber: string;
}): CleanDocument<Type> | undefined => {
  const compact = compactNumber(documentNumber);
  const number = NUMERIC.has(documentType) ? compact.replace(/^0+(?=\d)/v, '') : compact;
  return /^[0-9A-Z]{3,20}$/v.test(number)
    ? { documentType, documentNumber: number, identifiesPerson: !OF_SEVERAL.has(documentType) }
    : undefined;
};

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
const createDocumentSchema = <Code extends string>(documentType: TEnum<Code[]>, options: TObjectOptions) =>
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

/** A person's identity document in Colombia, as an operation takes it, named `ColombianDocument`. */
export const ColombianDocument = createDocumentSchema(ColombianDocumentType, {
  $id: 'ColombianDocument',
  additionalProperties: false,
  description: "A person's identity document in Colombia.",
});
/** A person's identity document in Colombia, as an operation takes it. */
export type ColombianDocument = Static<typeof ColombianDocument>;

/** Every type that a payer of Colombia can look for, by its code. */
export const PAYER_DOCUMENTS = { ...COLOMBIAN, ...OF_PAYERS };
/**
 * A person's identity document as one payer of Colombia takes it, with the types that its portal can look
 * for: `PayerDocument(['CC', 'TI', 'RC', 'NU'])`. Each is described, and its number is checked as
 * `ColombianDocument` does.
 */
export const PayerDocument = <const Code extends keyof typeof PAYER_DOCUMENTS>(
  /** The types that the payer can look for, by their code here and not in its portal. */
  types: readonly Code[],
) =>
  createDocumentSchema(
    fromNube(
      Type.Enum([...types], {
        description: `The type of the identity document. ${types.map((type) => `${type}: ${PAYER_DOCUMENTS[type]}.`).join(' ')}`,
      }),
    ),
    { additionalProperties: false, description: "A person's identity document, as this payer takes it." },
  );

/** Each state by the number that HL7 gives its driver's licenses, which is the federal one (FIPS). */
const STATES =
  'AL1 AK2 AZ4 AR5 CA6 CO8 CT9 DE10 DC11 FL12 GA13 HI15 ID16 IL17 IN18 IA19 KS20 KY21 LA22 ME23 MD24 MA25 MI26 MN27 MS28 MO29 MT30 NE31 NV32 NH33 NJ34 NM35 NY36 NC37 ND38 OH39 OK40 OR41 PA42 RI44 SC45 SD46 TN47 TX48 UT49 VT50 VA51 WA53 WV54 WI55 WY56';
const stateNumber = (state: string): string | undefined =>
  new RegExp(`\\b${state}(\\d+)`, 'v').exec(STATES)?.[1];
/** The state that a federal number is of, such as `CA` of `6`. */
export const findState = (number: string): string | undefined =>
  new RegExp(`([A-Z]{2})${number}\\b`, 'v').exec(STATES)?.[1];

/** How the number of a document of the United States is written, and who issued it. */
interface UsNumberRule extends NumberRule {
  /** What a registry of numbers calls who issued it, or `undefined` for one that it does not have. */
  readonly issuer?: (code: string) => string | undefined;
}
/** The number of each type of document of the United States. */
export const US_NUMBERS: Readonly<Record<UsDocumentType, UsNumberRule>> = {
  SS: { number: /^[0-9]{9}$/v, has: '9 digits' },
  MC: {
    // The letters leave out S, L, O, I, B and Z, which read as numbers.
    number:
      /^[1-9][AC-HJKMNP-RT-Y][0-9AC-HJKMNP-RT-Y][0-9][AC-HJKMNP-RT-Y][0-9AC-HJKMNP-RT-Y][0-9][AC-HJKMNP-RT-Y]{2}[0-9]{2}$/v,
    has: '11 letters and digits, and never an S, L, O, I, B or Z',
  },
  // Each state writes its own.
  MA: { number: /^[0-9A-Z]{1,20}$/v, has: 'its state in issuedBy, such as CA', issuer: stateNumber },
  DL: { number: /^[0-9A-Z]{1,20}$/v, has: 'its state in issuedBy, such as CA', issuer: stateNumber },
  PRC: { number: /^[0-9A-Z]{5,20}$/v, has: '5 to 20 letters and digits' },
  PPN: {
    number: /^[0-9A-Z]{5,20}$/v,
    has: '5 to 20 letters and digits, and its country in issuedBy, such as USA',
    issuer: (country) => (country.length === 3 ? country : undefined),
  },
};

/** A person's identity document in the United States, as an operation takes it, named `UsDocument`. */
export const UsDocument = Type.Refine(
  Type.Object(
    {
      documentType: UsDocumentType,
      documentNumber: Type.String({
        pattern: '^[0-9A-Z]{1,20}$',
        description: 'The number of the document, with no spaces or dashes.',
        examples: ['1EG4TE5MK73'],
      }),
      issuedBy: Type.Optional(
        Type.String({
          pattern: '^[A-Z]{2,3}$',
          description:
            'Who issued it. DL and MA: the state, such as CA. PPN: the country, as three letters of ISO 3166-1, such as USA. Leave it out for the others.',
          examples: ['CA'],
        }),
      ),
    },
    {
      $id: 'UsDocument',
      additionalProperties: false,
      description: "A person's identity document in the United States.",
    },
  ),
  ({ documentType, documentNumber, issuedBy }) => {
    const { number, issuer } = US_NUMBERS[documentType];
    const isIssued = issuer ? issuer(issuedBy ?? '') !== undefined : issuedBy === undefined;
    return isIssued && number.test(documentNumber);
  },
  ({ documentType }) => {
    const { has, issuer } = US_NUMBERS[documentType];
    return `A ${documentType} has ${has}${issuer ? '' : ', and no issuedBy'}.`;
  },
);
/** A person's identity document in the United States, as an operation takes it. */
export type UsDocument = Static<typeof UsDocument>;

/** A person's identity document of either country, as an operation takes it, named `IdentityDocument`. */
export const IdentityDocument = named(
  Type.Union([ColombianDocument, UsDocument], {
    $id: 'IdentityDocument',
    description: "A person's identity document, of Colombia or of the United States.",
  }),
);
/** A person's identity document of either country, as an operation takes it. */
export type IdentityDocument = Static<typeof IdentityDocument>;
