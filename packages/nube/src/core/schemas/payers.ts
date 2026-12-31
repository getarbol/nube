/**
 * What a payer says of a person, with the same names for every payer. A code has the payer's own word beside
 * it: `status` and `payerStatus`. What only one or two payers give is in `details`.
 */
import { Type } from 'typebox';
import type { StaticDecode } from 'typebox';

import { Day, Timestamp } from './dates';
import { DocumentNumber, DocumentType } from './documents';
import { EmailAddress, PhoneNumber, PostalAddress, TimeZone } from './fields';
import { named } from './named';
import { AffiliateType, AffiliationStatus, AuthorizationStatus, HealthRegime, Sex } from './payer-codes';

const text = (description: string) => Type.Optional(Type.String({ description }));
const day = (description: string) => Type.Optional(Type.With(Day, { description }));

// What a payer says that has no field of its own, and what it leaves blank: each is there only when it holds something.
const details = Type.Optional(
  Type.Record(Type.String(), Type.Unknown(), {
    description: 'What only this payer says, each by its name.',
  }),
);
const customFields = Type.Optional(
  Type.Record(Type.String(), Type.String(), {
    description:
      'What the payer shows and the service has no name for yet, or could not read, as text under the title the payer gives it. Normally not there.',
  }),
);
const blankFields = Type.Optional(
  Type.Array(Type.String(), {
    maxItems: 1000,
    description:
      'The fields that the payer shows and leaves blank. One that is neither here nor in the answer is one the payer does not show.',
  }),
);

// Who the payer is, and when it said so.
const payerCode = text('The code of the payer in its country, such as EPS010.');
const payerName = Type.String({ description: 'The name of the payer.' });
const payerStatus = text("The status in the payer's own words.");
const timeZone = Type.With(TimeZone, {
  description: 'Where the payer is. An instant is answered in UTC: say its hour in this time zone.',
});
const checkedAt = Type.With(Timestamp, { description: 'When the payer said so.' });

/** A person as another system names them, in short, named `PatientSummary`. */
export const PatientSummary = named(
  Type.Object(
    {
      documentType: Type.Optional(DocumentType),
      payerDocumentType: text("The type in the payer's own words, when `documentType` is `custom`."),
      documentNumber: Type.Optional(DocumentNumber),
      givenName: text('The first name and the others.'),
      familyName: text('The family name, one or two.'),
      fullName: text('The name in one piece, only when the source does not split it.'),
      birthDate: day('The date of birth.'),
      sex: Type.Optional(Sex),
      payerSex: text("The sex in the payer's own words, when `sex` is `custom`."),
      phone: Type.Optional(Type.With(PhoneNumber, { description: 'The phone number, in E.164 format.' })),
      email: Type.Optional(EmailAddress),
      address: Type.Optional(Type.With(PostalAddress, { description: 'Where the person lives.' })),
      details,
      customFields,
      blankFields,
    },
    {
      $id: 'PatientSummary',
      additionalProperties: false,
      description: 'A person as another system names them. What it does not say is not there.',
    },
  ),
);
/** A person as another system names them, in short. */
export type PatientSummary = StaticDecode<typeof PatientSummary>;

/** Whether a payer covers a person, named `Affiliation`. */
export const Affiliation = named(
  Type.Object(
    {
      object: Type.Literal('affiliation', { description: 'Always "affiliation".' }),
      status: AffiliationStatus,
      payerStatus,
      payerCode,
      payerName,
      regime: Type.Optional(HealthRegime),
      payerRegime: text("The regime in the payer's own words."),
      affiliateType: Type.Optional(AffiliateType),
      payerAffiliateType: text("What the person is, in the payer's own words."),
      category: text('The category that sets what the person pays, such as A.'),
      plan: text('The plan.'),
      contractNumber: text('The number of the contract.'),
      primaryProviderName: text('Where the person goes first for care.'),
      validFrom: day('The first day it is in force.'),
      validTo: day('The last day it is in force. Some payers write 2999-12-31 for one with no end.'),
      patient: Type.Optional(PatientSummary),
      details,
      customFields,
      blankFields,
      timeZone,
      checkedAt,
    },
    {
      $id: 'Affiliation',
      additionalProperties: false,
      description: 'Whether a payer covers a person. What it does not say is not there.',
    },
  ),
);
/** Whether a payer covers a person. */
export type Affiliation = StaticDecode<typeof Affiliation>;

/** One service of an authorization, named `AuthorizedService`. */
export const AuthorizedService = named(
  Type.Object(
    {
      serviceCode: text(
        'Its code in the list that `serviceCodeSystem` names, safe to compare with one of yours. Not there while nobody has confirmed which it is.',
      ),
      serviceCodeSystem: Type.Optional(
        Type.Enum(['cups', 'cpt', 'hcpcs'], {
          description: 'The list of its country that `serviceCode` is of.',
        }),
      ),
      payerServiceCode: text(
        "The payer's own code, as it writes it. It may look like one of the country and be another service.",
      ),
      serviceName: text('The name of the service.'),
      quantity: Type.Optional(Type.Number({ description: 'How many.' })),
      unit: text('What `quantity` counts, such as `sessions` or `mg`.'),
      status: Type.Optional(AuthorizationStatus),
      payerStatus: text("The status of this service in the payer's own words, when it has one of its own."),
      details,
      customFields,
      blankFields,
    },
    {
      $id: 'AuthorizedService',
      additionalProperties: false,
      description: 'One service of an authorization.',
    },
  ),
);
/** One service of an authorization. */
export type AuthorizedService = StaticDecode<typeof AuthorizedService>;

/** What a payer decided on a request for care, named `Authorization`. */
export const Authorization = named(
  Type.Object(
    {
      id: Type.String({
        minLength: 1,
        maxLength: 128,
        description: 'Its id: the number of the authorization, or the one of the request while it has none.',
      }),
      object: Type.Literal('authorization', { description: 'Always "authorization".' }),
      status: AuthorizationStatus,
      payerStatus,
      payerCode,
      payerName,
      authorizationNumber: text('Its number, once the payer has given one.'),
      issuedOn: day('The day the payer issued it.'),
      expiresOn: day('The last day it can be used.'),
      services: Type.Array(AuthorizedService, { maxItems: 1000, description: 'The services it is for.' }),
      patient: Type.Optional(PatientSummary),
      details,
      customFields,
      blankFields,
      timeZone,
      checkedAt,
    },
    {
      $id: 'Authorization',
      additionalProperties: false,
      description: 'What a payer decided on a request for care. What it does not say is not there.',
    },
  ),
);
/** What a payer decided on a request for care. */
export type Authorization = StaticDecode<typeof Authorization>;
