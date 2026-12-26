/**
 * What whoever pays for a person's care says of them: that they are affiliated, and what it authorized. Each is one plain object with
 * the same fields for every payer, so what one service answers another reads without asking which payer it is. A field is here when
 * three payers or more give it. What only one or two say goes in `details`, and what nobody has named yet in `otherFields`.
 */
import { Type } from 'typebox';
import type { Static } from 'typebox';

import { Day, Nullable, PhoneNumber, PostalAddress, Timestamp } from './fields';

const text = (description: string) => Nullable(Type.String({ description }));
const day = (description: string) => Nullable(Type.With(Day, { description }));

/** What a payer says that has no field of its own: what the service names, and what it has no name for yet. */
const rest = {
  details: Type.Record(Type.String(), Type.Unknown(), {
    description: 'What else this payer says, each by its name; null when it leaves it blank.',
  }),
  otherFields: Type.Record(Type.String(), Nullable(Type.String()), {
    description:
      'What the payer shows and the service has no name for yet, as text under the title the payer gives it. Normally empty.',
  }),
};

/** Who the payer is, and when it said so: the fields both answers share. */
const payer = {
  payerCode: text('The code of the payer in its country, such as EPS010; null when it has none.'),
  payerName: Type.String({ description: 'The name of the payer.' }),
  payerStatus: text("The status in the payer's own words."),
};
const checkedAt = Type.With(Timestamp, { description: 'When the payer said so.' });

/** A person as another system names them, in short, named `PatientSummary`. */
export const PatientSummary = Type.Object(
  {
    documentType: text('The type of the identity document, such as CC or MC.'),
    documentNumber: text('The number of the identity document.'),
    givenName: text('The first name and the others; null when the source does not split the name.'),
    familyName: text('The family name, one or two; null when the source does not split the name.'),
    fullName: text('The name in one piece, only when the source does not split it.'),
    birthDate: day('The date of birth.'),
    sex: Nullable(Type.Enum(['female', 'male', 'intersex'], { description: 'The sex of the record.' })),
    phone: Nullable(Type.With(PhoneNumber, { description: 'The phone number, in E.164 format.' })),
    email: text('The email address.'),
    address: Nullable(PostalAddress),
  },
  {
    $id: 'PatientSummary',
    additionalProperties: false,
    description: 'A person as another system names them. What it does not say is null.',
  }
);
/** A person as another system names them, in short. */
export type PatientSummary = Static<typeof PatientSummary>;

/** Whether a payer covers a person, named `Affiliation`. */
export const Affiliation = Type.Object(
  {
    object: Type.Literal('affiliation', { description: 'Always "affiliation".' }),
    status: Nullable(
      Type.Enum(['active', 'inactive', 'not_found'], {
        description:
          'active: the payer covers the person today. inactive: it knows them and does not cover them. not_found: it has nobody with that document, which says nothing of another payer. null: what it says does not settle it, so read `payerStatus`.',
      })
    ),
    ...payer,
    regime: text('The regime of the health system, such as Contributivo.'),
    affiliateType: text('What the person is in it, such as Cotizante or Beneficiario.'),
    category: text('The category that sets what the person pays, such as A.'),
    plan: text('The plan.'),
    contractNumber: text('The number of the contract.'),
    primaryProviderName: text('Where the person goes first for care.'),
    validFrom: day('The first day it is in force.'),
    validTo: day('The last day it is in force; null while it has no end.'),
    patient: Nullable(PatientSummary),
    checkedAt,
    ...rest,
  },
  {
    $id: 'Affiliation',
    additionalProperties: false,
    description: 'Whether a payer covers a person. What it does not say is null.',
  }
);
/** Whether a payer covers a person. */
export type Affiliation = Static<typeof Affiliation>;

/** One service of an authorization, named `AuthorizedService`. */
export const AuthorizedService = Type.Object(
  {
    serviceCode: text(
      'Its code in the list that `serviceCodeSystem` names, safe to compare with one of yours; null while nobody has confirmed which it is.'
    ),
    serviceCodeSystem: Nullable(
      Type.Enum(['cups', 'cpt', 'hcpcs'], {
        description: 'The list of its country that `serviceCode` is of; null when there is no `serviceCode`.',
      })
    ),
    payerServiceCode: text(
      "The payer's own code, as it writes it; null when it only gives the one of the country. It may look like one of the country and be another service."
    ),
    serviceName: text('The name of the service.'),
    quantity: Nullable(Type.Number({ description: 'How many.' })),
  },
  { $id: 'AuthorizedService', additionalProperties: false, description: 'One service of an authorization.' }
);
/** One service of an authorization. */
export type AuthorizedService = Static<typeof AuthorizedService>;

/** What a payer decided on a request for care, named `Authorization`. */
export const Authorization = Type.Object(
  {
    id: Type.String({
      minLength: 1,
      maxLength: 128,
      description: 'Its id: the number of the authorization, or the one of the request while it has none.',
    }),
    object: Type.Literal('authorization', { description: 'Always "authorization".' }),
    status: Nullable(
      Type.Enum(['approved', 'partial', 'denied', 'pending', 'cancelled', 'used', 'expired'], {
        description:
          'approved: the payer issued it, and says nothing against using it. partial: the same, for less than what was asked for. denied. pending: it has not decided. cancelled: it was annulled, often because another took its place. used: the care was given. expired: its time is over. null: what the payer says does not settle it, so read `payerStatus`.',
      })
    ),
    ...payer,
    authorizationNumber: text('Its number; null while the payer has given none.'),
    issuedOn: day('The day the payer issued it.'),
    expiresOn: day('The last day it can be used.'),
    services: Type.Array(AuthorizedService, { maxItems: 1000, description: 'The services it is for.' }),
    patient: Nullable(PatientSummary),
    checkedAt,
    ...rest,
  },
  {
    $id: 'Authorization',
    additionalProperties: false,
    description: 'What a payer decided on a request for care. What it does not say is null.',
  }
);
/** What a payer decided on a request for care. */
export type Authorization = Static<typeof Authorization>;
