/**
 * The codes of what a payer says, one list for every payer: what each code means, and the words by which payers say it. A payer's own
 * table adds only the words that are its alone. Two words that say different things have two codes, however alike they are, and a
 * word that could be either is in none.
 *
 * The statuses and types of an affiliation are those of Colombia's register, BDUA (Resolution 762 of 2023, with its codes), and those of an
 * authorization the ones portals show and the answers of X12 278, which Da Vinci PAS uses in the United States.
 */
import { Type } from 'typebox';
import type { Static, TEnum } from 'typebox';

import { named } from './named';

/** One code of a list. */
interface Code {
  /** What it means, for whoever reads the API. */
  readonly means: string;
  /** The words of payers that say it, in capitals, with no accents, and in masculine when they have both. */
  readonly words: readonly string[];
}
type Codes = Readonly<Record<string, Code>>;

const AFFILIATION_STATUSES = {
  active: {
    means: 'covered today.',
    words: ['ACTIVO', 'AFILIADO ACTIVO', 'VIGENTE', 'HABILITADO', 'AC', 'ACTIVE', 'ACTIVE COVERAGE'],
  },
  job_protected: {
    means: 'covered for a time after the job ended (protección laboral).',
    words: ['PROTECCION LABORAL', 'PL'],
  },
  suspended: {
    means: 'suspended, with no reason given.',
    words: ['SUSPENDIDO', 'SUSPENDIDO TEMPORAL', 'SUSPENDED'],
  },
  suspended_for_payment: {
    means: 'suspended because a payment is late (mora).',
    words: ['SUSPENDIDO POR MORA', 'SUSPENSION POR MORA', 'INHABILITADO POR MORA', 'SM'],
  },
  suspended_for_documents: {
    means: 'suspended because a document is missing.',
    words: ['SUSPENSION POR FALTA DE DOCUMENTOS', 'SUSPENDIDO POR FALTA DE DOCUMENTOS', 'SD'],
  },
  inactive: {
    means: 'not covered, with no reason given.',
    words: [
      'INACTIVO',
      'NO ACTIVO',
      'NO VIGENTE',
      'NO HABILITADO',
      'INHABILITADO',
      'DESHABILITADO',
      'INACTIVE',
    ],
  },
  withdrawn: { means: 'no longer enrolled with this payer (retirado).', words: ['RETIRADO', 'RE'] },
  disenrolled: { means: 'taken off by the payer (desafiliado).', words: ['DESAFILIADO'] },
  transferred: { means: 'moved to another payer (trasladado).', words: ['TRASLADADO', 'TRANSFERRED'] },
  multi_enrolled: { means: 'with more than one payer at once (multiafiliado).', words: ['MULTIAFILIADO'] },
  cancelled: { means: 'the enrollment was cancelled.', words: ['CANCELADO', 'CANCELLED', 'CANCELED'] },
  deceased: {
    means: 'the person died.',
    words: ['FALLECIDO', 'AFILIADO FALLECIDO', 'DESAFILIADO POR FALLECIMIENTO', 'AF', 'DECEASED'],
  },
  not_found: {
    means: 'this payer has nobody with that document, which says nothing of another payer.',
    words: [],
  },
  custom: { means: 'another word of the payer: read payerStatus.', words: [] },
  not_reported: { means: 'the payer shows no status.', words: [] },
} as const satisfies Codes;

const AUTHORIZATION_STATUSES = {
  requested: { means: 'asked for, and not looked at yet.', words: ['SOLICITADO', 'RADICADO', 'REQUESTED'] },
  in_review: {
    means: 'under review, and not approved.',
    words: ['EN PROCESO DE AUDITORIA', 'EN AUDITORIA', 'EN ESTUDIO', 'EN REVISION', 'PENDED', 'IN REVIEW'],
  },
  approved: {
    means: 'approved as asked for.',
    words: ['APROBADO', 'AUTORIZADO', 'APPROVED', 'CERTIFIED IN TOTAL'],
  },
  partially_approved: {
    means: 'approved for less than what was asked for.',
    words: ['APROBADO PARCIAL', 'APROBADO PARCIALMENTE', 'AUTORIZADO PARCIALMENTE', 'CERTIFIED PARTIAL'],
  },
  modified: {
    means: 'approved for something else than what was asked for.',
    words: ['MODIFICADO', 'MODIFIED'],
  },
  denied: {
    means: 'the payer said no (negada).',
    words: ['NEGADO', 'NO APROBADO', 'DENIED', 'NOT CERTIFIED'],
  },
  not_required: {
    means: 'the service needs no authorization.',
    words: ['NO REQUIERE AUTORIZACION', 'NOT REQUIRED', 'NO ACTION REQUIRED'],
  },
  by_agreement: {
    means: 'under the agreement of the payer with the clinic (por convenio).',
    words: ['POR CONVENIO'],
  },
  issued: {
    means: 'issued for the person, and not delivered yet (generada).',
    words: ['GENERADO', 'EMITIDO', 'EXPEDIDO', 'ISSUED'],
  },
  directed: {
    means: 'sent to the clinic that will give the care (direccionamiento).',
    words: ['DIRECCIONADO', 'ORDEN DE DIRECCIONAMIENTO'],
  },
  processed: {
    means: 'the payer finished with it, which does not say that it approved it (tramitado).',
    words: ['TRAMITADO', 'PROCESADO', 'PROCESSED'],
  },
  delivered: {
    means: 'delivered, which does not say that the care was given (entregada).',
    words: ['ENTREGADO', 'DELIVERED'],
  },
  valid: { means: 'within its dates (vigente).', words: ['VIGENTE', 'VALID'] },
  available: { means: 'not used yet (disponible).', words: ['DISPONIBLE', 'AVAILABLE'] },
  used: { means: 'the care was given (atendido).', words: ['ATENDIDO', 'UTILIZADO', 'USADO', 'USED'] },
  paid: {
    means: 'paid, which does not say how much the person paid (pagada).',
    words: ['PAGADO', 'PAID'],
  },
  expired: { means: 'its time is over (vencida).', words: ['VENCIDO', 'CADUCADO', 'EXPIRED'] },
  voided: {
    means: 'annulled, often because another took its place (anulada).',
    words: ['ANULADO', 'VOIDED'],
  },
  cancelled: {
    means: 'cancelled before it was used (cancelada).',
    words: ['CANCELADO', 'CANCELLED', 'CANCELED'],
  },
  custom: { means: 'another word of the payer: read payerStatus.', words: [] },
  not_reported: { means: 'the payer shows no status.', words: [] },
} as const satisfies Codes;

const AFFILIATE_TYPES = {
  contributor: { means: 'pays for the coverage (cotizante).', words: ['COTIZANTE', 'C'] },
  head_of_household: {
    means: 'heads a subsidized household (cabeza de familia).',
    words: ['CABEZA DE FAMILIA', 'F'],
  },
  subscriber: {
    means: 'holds the contract or the policy (titular).',
    words: ['TITULAR', 'T', 'S', 'SUBSCRIBER'],
  },
  beneficiary: {
    means: 'covered through another person (beneficiario).',
    words: ['BENEFICIARIO', 'B', 'DEPENDENT'],
  },
  additional: {
    means: 'added by a contributor who pays for them (adicional).',
    words: ['ADICIONAL', 'AFILIADO ADICIONAL', 'A'],
  },
  custom: { means: 'another word of the payer: read payerAffiliateType.', words: [] },
} as const satisfies Codes;

const REGIMES = {
  contributory: {
    means: 'who works or can pay (contributivo).',
    words: ['CONTRIBUTIVO', 'REGIMEN CONTRIBUTIVO', 'C'],
  },
  subsidized: { means: 'who cannot pay (subsidiado).', words: ['SUBSIDIADO', 'REGIMEN SUBSIDIADO', 'S'] },
  special: { means: 'a special regime (especial).', words: ['ESPECIAL', 'REGIMEN ESPECIAL'] },
  exception: { means: 'a regime of exception (excepción).', words: ['EXCEPCION', 'REGIMEN DE EXCEPCION'] },
  voluntary: {
    means: 'a voluntary plan, such as prepaid medicine.',
    words: ['MEDICINA PREPAGADA', 'PLAN VOLUNTARIO'],
  },
  custom: { means: 'another word of the payer: read payerRegime.', words: [] },
} as const satisfies Codes;

const SEXES = {
  female: { means: 'femenino.', words: ['F', 'FEMENINO', 'MUJER', 'FEMALE'] },
  male: { means: 'masculino.', words: ['M', 'MASCULINO', 'HOMBRE', 'MALE'] },
  intersex: {
    means: 'indeterminado o intersexual.',
    words: ['INTERSEXUAL', 'INDETERMINADO O INTERSEXUAL', 'INTERSEX'],
  },
} as const satisfies Codes;

/**
 * The names of the types of a document, where a payer writes them whole. `PT` is what Colombia's register calls the permit for temporary
 * protection, and the Ministry's FHIR guide calls it `PPT`.
 */
const DOCUMENT_TYPES: Readonly<Record<string, string>> = {
  PT: 'PPT',
  'CEDULA DE CIUDADANIA': 'CC',
  'TARJETA DE IDENTIDAD': 'TI',
  'REGISTRO CIVIL': 'RC',
  'CERTIFICADO DE NACIDO VIVO': 'CN',
  'CEDULA DE EXTRANJERIA': 'CE',
  PASAPORTE: 'PA',
  'PERMISO POR PROTECCION TEMPORAL': 'PPT',
  'PERMISO ESPECIAL DE PERMANENCIA': 'PE',
  SALVOCONDUCTO: 'SC',
  'CARNE DIPLOMATICO': 'CD',
};

/** The schema of a list of codes, with what each means. */
const codesOf = <const List extends Codes>(
  $id: string,
  about: string,
  codes: List
): TEnum<(keyof List & string)[]> =>
  named(
    Type.Enum(Object.keys(codes) as (keyof List & string)[], {
      $id,
      description: [about, ...Object.entries(codes).map(([code, { means }]) => `${code}: ${means}`)].join(
        ' '
      ),
    })
  );

/** How a person stands with a payer, named `AffiliationStatus`. */
export const AffiliationStatus = codesOf(
  'AffiliationStatus',
  'How the person stands with the payer. Only active and job_protected say that it covers them today.',
  AFFILIATION_STATUSES
);
/** How a person stands with a payer. */
export type AffiliationStatus = Static<typeof AffiliationStatus>;

/** Where an authorization is, named `AuthorizationStatus`. */
export const AuthorizationStatus = codesOf(
  'AuthorizationStatus',
  'Where the authorization is, each as the payer says it.',
  AUTHORIZATION_STATUSES
);
/** Where an authorization is. */
export type AuthorizationStatus = Static<typeof AuthorizationStatus>;

/** What a person is in their affiliation, named `AffiliateType`. */
export const AffiliateType = codesOf(
  'AffiliateType',
  'What the person is in the affiliation.',
  AFFILIATE_TYPES
);
/** What a person is in their affiliation. */
export type AffiliateType = Static<typeof AffiliateType>;

/** The regime of Colombia's health system, named `HealthRegime`. */
export const HealthRegime = codesOf('HealthRegime', "The regime of Colombia's health system.", REGIMES);
/** The regime of Colombia's health system. */
export type HealthRegime = Static<typeof HealthRegime>;

/** The sex of a clinical record, named `Sex`. */
export const Sex = codesOf('Sex', 'The sex of the record.', SEXES);
/** The sex of a clinical record. */
export type Sex = Static<typeof Sex>;

/**
 * A word as it is compared. A portal changes its capitals, its accents and its punctuation and says the same, and so do `ANULADA`
 * and `ANULADO`.
 */
export const folded = (word: string): string =>
  word
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .replaceAll(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toUpperCase()
    .replaceAll(/(?<=[A-Z]{4})A\b/gu, 'O');

const wordsIn = (codes: Codes): [string, string][] =>
  Object.entries(codes).flatMap(([code, { words }]) => words.map((word): [string, string] => [word, code]));
/** The words that payers share for a field, each with its code, by the name of the field's schema. */
export const sharedWords = (name: string | undefined): readonly (readonly [word: string, code: string])[] => {
  switch (name) {
    case 'AffiliationStatus': {
      return wordsIn(AFFILIATION_STATUSES);
    }
    case 'AuthorizationStatus': {
      return wordsIn(AUTHORIZATION_STATUSES);
    }
    case 'AffiliateType': {
      return wordsIn(AFFILIATE_TYPES);
    }
    case 'HealthRegime': {
      return wordsIn(REGIMES);
    }
    case 'Sex': {
      return wordsIn(SEXES);
    }
    case 'DocumentType': {
      return Object.entries(DOCUMENT_TYPES);
    }
    default: {
      return [];
    }
  }
};
