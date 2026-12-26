/**
 * What an insurer says of a person: that they are affiliated, and what it authorized. Each is a FHIR resource with the fields
 * that insurers fill, always in the same place, so what one service answers another reads without asking which insurer it is.
 */
import { Type } from 'typebox';

import { Element, Extension, UNKNOWN } from './extension';
import type { FhirSchema } from './fhir-object';
import { dateTime, many, one, string } from './fields';
import {
  CodeableConcept,
  CoverageClass,
  Identifier,
  Money,
  Patient,
  Period,
  Quantity,
  Reference,
} from './r4/index';
import type { ClaimResponse, ClaimResponseAddItem, Coverage } from './r4/index';

/** A person's affiliation to an insurer: a FHIR `Coverage` with the fields that insurers fill. */
export interface Affiliation extends Pick<
  Coverage,
  'resourceType' | 'beneficiary' | 'type' | 'relationship' | 'subscriberId' | 'period' | 'class' | 'extension'
> {
  /** `active` when it is in force and covers the person; `cancelled` when it is not, for any reason. */
  status: 'active' | 'cancelled';
  /** The person, as the insurer knows them. */
  contained: [Patient];
  /** The insurer. */
  payor: [Reference];
}
/**
 * A person's affiliation to an insurer: a FHIR `Coverage`, named `Affiliation`, whose `status` says whether it is in force. The
 * person is in `contained`, as a FHIR `Patient`.
 */
export const Affiliation: FhirSchema<Affiliation> = Type.Object(
  {
    resourceType: Type.Literal('Coverage', { description: 'Always "Coverage".' }),
    status: Type.Enum(['active', 'cancelled'], {
      description: 'active: it is in force and covers the person. cancelled: it is not, for any reason.',
    }),
    contained: Type.Array(Patient, {
      minItems: 1,
      maxItems: 1,
      description: 'The person, as the insurer knows them.',
    }),
    beneficiary: one(Reference, 'The person: "#patient", the one in `contained`.'),
    payor: Type.Array(Reference, { minItems: 1, maxItems: 1, description: 'The insurer.' }),
    type: Type.Optional(one(CodeableConcept, 'The regime or the kind of plan, such as contributivo.')),
    relationship: Type.Optional(
      one(CodeableConcept, 'What the person is in it, such as cotizante or beneficiario.')
    ),
    subscriberId: Type.Optional(one(string, 'The number of the contract or of the affiliate.')),
    period: Type.Optional(one(Period, 'From when, and until when, it is in force.')),
    class: Type.Optional(many(CoverageClass, 'Its plan, its category and other groups it is in.')),
    extension: Type.Optional(many(Extension, 'What the insurer says of it that has no field here.')),
  },
  {
    additionalProperties: false,
    $id: 'Affiliation',
    description: "A person's affiliation to an insurer, as FHIR `Coverage`.",
  }
) as unknown as FhirSchema<Affiliation>;

/** A sum of money, or a decision, about an authorization or one of its services. */
const Adjudication = Type.Object(
  {
    category: one(CodeableConcept, 'What it is: the decision, or an amount such as the copay.'),
    amount: Type.Optional(one(Money, 'The amount.')),
  },
  { additionalProperties: false, $id: 'AuthorizationAdjudication' }
);

/** One service an insurer authorized. */
const AuthorizedService = Type.Object(
  {
    productOrService: one(CodeableConcept, 'The service or medicine, by its code and its name.'),
    quantity: Type.Optional(one(Quantity, 'How many.')),
    provider: Type.Optional(many(Reference, 'Who is authorized to give it.')),
    adjudication: many(Adjudication, 'The decision on it, and its copay when the insurer says it.'),
  },
  { additionalProperties: false, $id: 'AuthorizedService' }
);

/** What an insurer answered to a request for authorization: a FHIR `ClaimResponse` with the fields that insurers fill. */
export interface Authorization extends Pick<
  ClaimResponse,
  | 'resourceType'
  | 'type'
  | 'identifier'
  | 'preAuthPeriod'
  | 'disposition'
  | 'patient'
  | 'insurer'
  | 'extension'
> {
  /** Always `preauthorization`. */
  use: 'preauthorization';
  /** `cancelled` when the insurer annulled it, and `active` when it did not. */
  status: 'active' | 'cancelled';
  /** `queued` when the insurer has not decided yet, and `complete` when it has. */
  outcome: 'queued' | 'complete';
  /** The number of the authorization. A request the insurer has not decided yet has none. */
  preAuthRef?: string;
  /** When the insurer issued it. */
  created?: string;
  /** Says that nobody knows when, for an insurer that leaves the date blank. */
  _created?: Element;
  /** The services it is for. */
  addItem?: Pick<ClaimResponseAddItem, 'productOrService' | 'quantity' | 'provider' | 'adjudication'>[];
}
/**
 * What an insurer answered to a request for authorization: a FHIR `ClaimResponse` whose `use` is `preauthorization`, named
 * `Authorization`. `preAuthRef` is its number, and `decisionOf` reads whether it was approved.
 */
export const Authorization: FhirSchema<Authorization> = Type.Object(
  {
    resourceType: Type.Literal('ClaimResponse', { description: 'Always "ClaimResponse".' }),
    use: Type.Literal('preauthorization', { description: 'Always "preauthorization".' }),
    type: one(CodeableConcept, 'The kind of claim it is about.'),
    status: Type.Enum(['active', 'cancelled'], {
      description: 'cancelled: the insurer annulled it. active: it did not.',
    }),
    outcome: Type.Enum(['queued', 'complete'], {
      description: 'queued: the insurer has not decided yet. complete: it has.',
    }),
    preAuthRef: Type.Optional(
      one(string, 'The number of the authorization. A request the insurer has not decided yet has none.')
    ),
    identifier: Type.Optional(many(Identifier, 'Its other numbers, such as the one of the request.')),
    created: Type.Optional(
      one(dateTime, 'When the insurer issued it. When the insurer leaves it blank, `_created` says so.')
    ),
    _created: Type.Optional(one(Element, 'Says that nobody knows when the insurer issued it.')),
    preAuthPeriod: Type.Optional(one(Period, 'From when, and until when, it can be used.')),
    disposition: Type.Optional(one(string, "Its status, in the insurer's own words.")),
    patient: one(Reference, 'The person, by their document and name.'),
    insurer: one(Reference, 'The insurer.'),
    addItem: Type.Optional(many(AuthorizedService, 'The services it is for.')),
    extension: Type.Optional(
      many(Extension, 'The decision, and what else the insurer says that has no field here.')
    ),
  },
  {
    additionalProperties: false,
    $id: 'Authorization',
    description: 'What an insurer answered to a request for authorization, as FHIR `ClaimResponse`.',
  }
) as unknown as FhirSchema<Authorization>;

/** What an insurer decided: `partial` approves less than what was asked for, and `pending` is no decision yet. */
export type AuthorizationDecision = 'approved' | 'denied' | 'partial' | 'pending';

/** The person an insurer answers about: a FHIR `Patient`, which these functions name and refer to. */
export type InsuredPerson = Omit<Patient, 'resourceType'>;

/** From when, and until when; either end may be unknown. */
export interface KnownPeriod {
  /** The first day. */
  start?: string | undefined;
  /** The last day. */
  end?: string | undefined;
}

/** What an insurer says of an affiliation, for `affiliation`: each fact has the name of its field in `Affiliation`. */
export interface AffiliationFacts {
  /** `active` when it is in force and covers the person; `cancelled` when it is not, for any reason. */
  status: Affiliation['status'];
  /** The person, as the insurer knows them. */
  patient: InsuredPerson;
  /** The insurer, such as `colombianInsurer({ code: 'EPS010', name: 'EPS SURA' })`. */
  insurer: Reference;
  /** The regime or the kind of plan, in words, such as `Contributivo` or `HMO`. */
  type?: string | undefined;
  /** What the person is in it, in words, such as `Cotizante`. */
  relationship?: string | undefined;
  /** The number of the contract or of the affiliate. */
  subscriberId?: string | undefined;
  /** The name or the code of the plan. */
  plan?: string | undefined;
  /** From when, and until when, it is in force. */
  period?: KnownPeriod | undefined;
}

/** A period with the ends that are known, or none. */
const periodOf = ({ start, end }: KnownPeriod = {}): Period | undefined =>
  start || end ? { ...(start && { start }), ...(end && { end }) } : undefined;

/** The fields that hold something: FHIR has no `null` and no empty value. */
const known = <Fields extends object>(fields: Fields) =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined && value !== '')) as {
    [Name in keyof Fields]?: Exclude<Fields[Name], undefined>;
  };

/** The name a person is known by, from a FHIR `Patient`. */
const displayName = ({ name: [name] = [] }: InsuredPerson): string | undefined =>
  name?.text ?? (name && [...(name.given ?? []), name.family].filter(Boolean).join(' ')) ?? undefined;

/** A code of one of HL7's own lists. */
const codeOf = (list: string, code: string): CodeableConcept => ({
  coding: [{ system: `http://terminology.hl7.org/CodeSystem/${list}`, code }],
});

/** An `Affiliation` from what an insurer says of it. */
export const affiliation = ({
  status,
  patient,
  insurer,
  type,
  relationship,
  subscriberId,
  plan,
  period,
}: AffiliationFacts): Affiliation => ({
  resourceType: 'Coverage',
  status,
  contained: [{ ...patient, resourceType: 'Patient', id: 'patient' }],
  beneficiary: { reference: '#patient', ...known({ display: displayName(patient) }) },
  payor: [insurer],
  ...known({
    type: type ? { text: type } : undefined,
    relationship: relationship ? { text: relationship } : undefined,
    subscriberId,
    period: periodOf(period),
    class: plan ? [{ type: codeOf('coverage-class', 'plan'), value: plan }] : undefined,
  }),
});

/** HL7's field for the decision, which R5 has and R4 takes as an extension. */
const DECISION = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ClaimResponse.decision';
/** HL7's list of decisions. */
const DECISIONS = 'http://hl7.org/fhir/claim-decision';

/** One service of an authorization, for `authorization`. */
export interface AuthorizedServiceFacts {
  /** Its name. */
  name: string;
  /** Its code. */
  code?: string | undefined;
  /** The list its code is of, such as `CUPS` or `CPT`. A code of the insurer's own list has none. */
  system?: string | undefined;
  /** How many. */
  quantity?: number | undefined;
  /** What the person pays for it, such as `{ value: 4500, currency: 'COP' }`. */
  copay?: Money | undefined;
  /** Who is authorized to give it, such as `colombianProvider({ name })`. */
  provider?: Reference | undefined;
}

/** What an insurer says of an authorization, for `authorization`: each fact has the name of its field in `Authorization`. */
export interface AuthorizationFacts {
  /** The number of the authorization; leave it out while the insurer has given none. */
  preAuthRef?: string | undefined;
  /** The number of the request, or any other the insurer gives it: `[{ type: { text: 'Request' }, value: '8841' }]`. */
  identifier?: readonly Identifier[] | undefined;
  /** What the insurer decided; leave it out when what it says does not tell. */
  decision?: AuthorizationDecision | undefined;
  /**
   * `cancelled` when the insurer annulled it.
   *
   * @default 'active'
   */
  status?: Authorization['status'] | undefined;
  /** Its status, in the insurer's own words. */
  disposition?: string | undefined;
  /** The person, by a document and a name at least. */
  patient: InsuredPerson;
  /** The insurer, such as `colombianInsurer({ code: 'EPS010', name: 'EPS SURA' })`. */
  insurer: Reference;
  /** The day or the moment the insurer issued it; leave it out when the insurer does, and the resource says it is unknown. */
  created?: string | undefined;
  /** The first and the last day it can be used. */
  preAuthPeriod?: KnownPeriod | undefined;
  /** The services it is for. */
  services?: readonly AuthorizedServiceFacts[] | undefined;
}

/** An `Authorization` from what an insurer says of it. */
export const authorization = ({
  preAuthRef,
  identifier: numbers = [],
  decision,
  status = 'active',
  disposition,
  patient,
  insurer,
  created,
  preAuthPeriod,
  services = [],
}: AuthorizationFacts): Authorization => {
  const decided = decision && { coding: [{ system: DECISIONS, code: decision }] };
  const serviceOf = ({ name, code, system, quantity, copay, provider }: AuthorizedServiceFacts) => ({
    productOrService: {
      ...(code && { coding: [{ ...known({ system }), code, display: name }] }),
      text: name,
    },
    ...known({
      quantity: quantity === undefined ? undefined : { value: quantity },
      provider: provider && [provider],
    }),
    adjudication: [
      { category: decided ?? { text: 'Listed by the insurer' } },
      ...(copay === undefined ? [] : [{ category: codeOf('adjudication', 'copay'), amount: copay }]),
    ],
  });
  const [identifier] = patient.identifier ?? [];
  return {
    resourceType: 'ClaimResponse',
    use: 'preauthorization',
    type: { text: 'Authorization' },
    status,
    outcome: decision === 'pending' ? 'queued' : 'complete',
    ...(created ? { created } : { _created: UNKNOWN }),
    patient: { type: 'Patient', ...known({ identifier, display: displayName(patient) }) },
    insurer,
    ...known({
      preAuthRef,
      identifier: numbers.length > 0 ? [...numbers] : undefined,
      preAuthPeriod: periodOf(preAuthPeriod),
      disposition,
      addItem: services.length ? services.map(serviceOf) : undefined,
      extension: decided && [{ url: DECISION, valueCodeableConcept: decided }],
    }),
  };
};

/** What the insurer decided on an authorization, or `undefined` when it does not say. */
export const decisionOf = ({
  extension = [],
}: Pick<Authorization, 'extension'>): AuthorizationDecision | undefined => {
  const decided = extension.find(({ url }) => url === DECISION)?.valueCodeableConcept;
  const code = decided?.coding?.find(({ system }) => system === DECISIONS)?.code;
  return (['approved', 'denied', 'partial', 'pending'] as const).find((decision) => decision === code);
};
