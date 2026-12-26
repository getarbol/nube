/**
 * Values and objects that services publish alike, each named by its `$id`: an OpenAPI document carries
 * it once as `#/components/schemas/<name>`, and every SDK generated from those documents has one type
 * for it. A name is public, so it names exactly one shape. Each schema and its type share one PascalCase
 * name: `EmailAddress` is the schema and `EmailAddress` the type. Domain records (people, accounts,
 * identity documents) stay with the service that owns them.
 */
import { Type } from 'typebox';
import type { Static, TLiteral, TNull, TObject, TSchema, TString, TUnion } from 'typebox';

import type { IdKind } from './ids';
import type { SchemaName } from './pagination';

/** The input of an operation that takes none: an empty strict object. */
export const EmptyInput = Type.Object({}, { additionalProperties: false });
/** The input of an operation that takes none. */
export type EmptyInput = Static<typeof EmptyInput>;
/**
 * An organization id as identity providers issue them (`org_…`, a UUID, a slug): 1 to 128 letters, digits,
 * `_` and `-`, starting with a letter or digit, named `OrganizationId`. Nothing in it can change the meaning
 * of a storage key, a path or a log line.
 */
export const OrganizationId = Type.String({
  $id: 'OrganizationId',
  pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$',
  description: 'Verified organization identifier.',
});
/** An organization id as identity providers issue them. */
export type OrganizationId = Static<typeof OrganizationId>;
/** A lowercase RFC 9562 UUID of version 1 to 8, named `Uuid`. */
export const Uuid = Type.String({
  $id: 'Uuid',
  format: 'uuid',
  pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
  description: 'A UUID, in lowercase.',
});
/** A lowercase RFC 9562 UUID. */
export type Uuid = Static<typeof Uuid>;

/** An email address of at most 254 characters, named `EmailAddress`. */
export const EmailAddress = Type.String({
  $id: 'EmailAddress',
  format: 'email',
  maxLength: 254,
  description: 'Email address.',
});
/** An email address. */
export type EmailAddress = Static<typeof EmailAddress>;

/** A phone number in E.164 format, named `PhoneNumber`. */
export const PhoneNumber = Type.String({
  $id: 'PhoneNumber',
  pattern: '^\\+[1-9][0-9]{1,14}$',
  description: 'Phone number in E.164 format.',
});
/** A phone number in E.164 format. */
export type PhoneNumber = Static<typeof PhoneNumber>;

/** An HTTPS URL of at most 2048 characters, named `HttpsUrl`. */
export const HttpsUrl = Type.String({
  $id: 'HttpsUrl',
  format: 'uri',
  pattern: '^https://',
  maxLength: 2048,
  description: 'An HTTPS URL.',
});
/** An HTTPS URL. */
export type HttpsUrl = Static<typeof HttpsUrl>;

/** A `#rrggbb` color, named `HexColor`. */
export const HexColor = Type.String({
  $id: 'HexColor',
  pattern: '^#[0-9a-fA-F]{6}$',
  description: 'A color, as #rrggbb.',
});
/** A `#rrggbb` color. */
export type HexColor = Static<typeof HexColor>;

/** An instant in RFC 3339 format, in UTC, as `toISOString()` writes it, named `Timestamp`. */
export const Timestamp = Type.String({
  $id: 'Timestamp',
  format: 'date-time',
  description: 'An instant in RFC 3339 format, in UTC.',
  examples: ['2026-01-31T15:04:05.000Z'],
});
/** An instant in RFC 3339 format, in UTC. */
export type Timestamp = Static<typeof Timestamp>;

/** A day of the calendar, as `YYYY-MM-DD`, with no time and no time zone, named `Day`. */
export const Day = Type.String({
  $id: 'Day',
  format: 'date',
  description: 'A day, as YYYY-MM-DD.',
  examples: ['2026-01-31'],
});
/** A day of the calendar, as `YYYY-MM-DD`. */
export type Day = Static<typeof Day>;

/** A BCP 47 language tag such as `es` or `es-CO`, named `LanguageTag`. */
export const LanguageTag = Type.String({
  $id: 'LanguageTag',
  pattern: '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$',
  description: 'A BCP 47 language tag.',
  examples: ['es-CO'],
});
/** A BCP 47 language tag. */
export type LanguageTag = Static<typeof LanguageTag>;

/** Whether the runtime knows a time zone by this name. */
const isTimeZone = (name: string): boolean => {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: name }));
  } catch {
    return false;
  }
};
/** An IANA time zone the runtime knows, such as `America/Bogota`, named `TimeZone`. */
export const TimeZone = Type.Refine(
  Type.String({
    $id: 'TimeZone',
    maxLength: 64,
    pattern: '^[A-Za-z]+(/[A-Za-z0-9_+-]+)*$',
    description: 'An IANA time zone name.',
    examples: ['America/Bogota'],
  }),
  isTimeZone,
  () => 'No time zone has this name.'
);
/** An IANA time zone name. */
export type TimeZone = Static<typeof TimeZone>;

/**
 * The caller's own keys and values on a resource, which the service stores and never reads, as Stripe's: up to 50 keys of
 * 40 characters, with values of up to 500, named `Metadata`.
 */
export const Metadata = Type.Record(
  Type.String({ pattern: '^[A-Za-z0-9_.-]{1,40}$' }),
  Type.String({ maxLength: 500 }),
  {
    $id: 'Metadata',
    additionalProperties: false,
    maxProperties: 50,
    description: 'Your own keys and values for this resource. The service never interprets them.',
  }
);
/** The caller's own keys and values on a resource. */
export type Metadata = Static<typeof Metadata>;

/**
 * A schema that also admits `null`, for a field that is always answered and may hold nothing. What the schema says of itself
 * describes the field too.
 */
export const Nullable = <S extends TSchema>(schema: S): TUnion<[S, TNull]> => {
  const { description } = schema as { description?: string };
  return Type.Union([schema, Type.Null()], description ? { description } : {});
};

/** What a delete of an id kind answers: its `id`, its `object` and `deleted: true`. */
export type TDeleted<Prefix extends string> = TObject<{
  id: IdKind<Prefix>['schema'];
  object: TLiteral<Prefix>;
  deleted: TLiteral<true>;
}> & {
  /** The name OpenAPI gives it, `DeletedNote`. */
  readonly $id: string;
};

/** The PascalCase name of an id prefix: `note` is `Note`, `care_plan` is `CarePlan`. */
const pascalName = (prefix: string): string => {
  const words = prefix.split('_');
  return words.map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join('');
};

/**
 * What a delete answers, as Stripe answers it: the deleted resource's `id`, its `object` and `deleted: true`,
 * named `Deleted<Name>` after the id's prefix. `Deleted(NoteId)` is `DeletedNote`, and answers
 * `{ id: 'note_…', object: 'note', deleted: true }`. Pass `{ $id }` to name it otherwise.
 */
export const Deleted = <Prefix extends string>(
  /** What `defineId` made for the resource. */
  id: IdKind<Prefix>,
  options: SchemaName = {}
): TDeleted<Prefix> => {
  const name = options.$id ?? `Deleted${pascalName(id.prefix)}`;
  const deleted = Type.Object(
    {
      id: id.schema,
      object: id.object,
      deleted: Type.Literal(true, { description: 'Always true: the resource no longer exists.' }),
    },
    { $id: name, additionalProperties: false }
  ) as TDeleted<Prefix>;
  return deleted;
};

/** The URL of a `SignedUrl`, described as the credential it is. */
const SignedUrlField: TString = Type.With(HttpsUrl, {
  description: 'The signed URL. Anyone holding it has access until it expires.',
});
/**
 * A link that grants access by itself until it expires, such as a file download: its HTTPS `url` and its
 * `expiresAt` date-time, named `SignedUrl`.
 */
export const SignedUrl = Type.Object(
  {
    url: SignedUrlField,
    expiresAt: Type.String({ format: 'date-time', description: 'When the URL stops working.' }),
  },
  { $id: 'SignedUrl', additionalProperties: false }
);
/** A URL that grants access by itself, and when it expires. */
export type SignedUrl = Static<typeof SignedUrl>;

/** Another resource, by its id and the name people know it by, named `NamedReference`. */
export const NamedReference = Type.Object(
  {
    id: Type.String({ description: 'The id of the referenced resource.' }),
    name: Type.String({ description: 'Its name.' }),
  },
  { $id: 'NamedReference', additionalProperties: false }
);
/** Another resource, by id and name. */
export type NamedReference = Static<typeof NamedReference>;

/**
 * A postal address, shaped as FHIR `Address` (its lines, city, state, postal code, ISO 3166-1 alpha-2 country
 * code and use), every field optional, named `PostalAddress`.
 */
export const PostalAddress = Type.Object(
  {
    city: Type.Optional(Type.String({ maxLength: 120, description: 'The city, town or village.' })),
    countryCode: Type.Optional(Type.String({ description: 'ISO 3166-1 alpha-2.', pattern: '^[A-Z]{2}$' })),
    line: Type.Optional(
      Type.Array(Type.String({ maxLength: 200 }), {
        maxItems: 4,
        description: 'The street name, number, unit and the like, one line each.',
      })
    ),
    postalCode: Type.Optional(Type.String({ maxLength: 20, description: 'The postal code.' })),
    state: Type.Optional(Type.String({ maxLength: 120, description: 'The state, province or region.' })),
    use: Type.Optional(
      Type.Union([Type.Literal('home'), Type.Literal('work')], {
        description: 'Whether it is a home or a work address.',
      })
    ),
  },
  { $id: 'PostalAddress', additionalProperties: false }
);
/** A postal address, shaped as FHIR `Address`. */
export type PostalAddress = Static<typeof PostalAddress>;
