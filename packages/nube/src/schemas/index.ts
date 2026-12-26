/**
 * `@arbol-ai/nube/schemas`: the browser-safe schema vocabulary: TypeBox (`t`), its types, the validators
 * and the shared identifier schemas, with nothing that needs a Worker runtime. A contract module that
 * browsers import (a Dashboard reading an API's limits, a widget's settings) imports from here rather than
 * the package root.
 */
export { Type, Type as t } from 'typebox';
export type { TSchema } from 'typebox';
export type {
  SchemaKeywords,
  StaticDecode,
  StaticDecode as Static,
  StaticEncode,
} from '../core/schemas/json-schema';

export { SchemaValidationError, withDefault } from '../core/schemas/input';
export type { SchemaInput, SchemaIssue } from '../core/schemas/input';
export { checkSchema, readSchema } from '../core/schemas/validation';
export type { Checked } from '../core/schemas/validation';
export { withoutSecrets } from '../core/schemas/secrets';

export { Attachment } from '../core/http/attachment';
export { defineId } from '../core/schemas/ids';
export type { IdKind, TypeId } from '../core/schemas/ids';
export { List, ListQuery, ListLimit, listOf, listRange, sliceList } from '../core/schemas/pagination';
export { DocumentNumber, DocumentType } from '../core/schemas/documents';
export {
  AffiliateType,
  AffiliationStatus,
  AuthorizationStatus,
  HealthRegime,
  Sex,
} from '../core/schemas/payer-codes';
export { dateRange, Day, isInDateRange, readDay, readTimestamp, Timestamp } from '../core/schemas/dates';
export type { DateRange, DayOrder } from '../core/schemas/dates';
export { payerMapping } from '../core/schemas/payer-mapping';
export type {
  PayerDetail,
  PayerField,
  PayerFields,
  PayerMapping,
  PayerTable,
} from '../core/schemas/payer-mapping';
export { Affiliation, Authorization, AuthorizedService, PatientSummary } from '../core/schemas/payers';
export {
  Deleted,
  EmailAddress,
  EmptyInput,
  HexColor,
  HttpsUrl,
  LanguageTag,
  Metadata,
  NamedReference,
  Nullable,
  OrganizationId,
  PhoneNumber,
  PostalAddress,
  SignedUrl,
  TimeZone,
  Uuid,
} from '../core/schemas/fields';
export type { TDeleted } from '../core/schemas/fields';
export {
  Conversation,
  FilePart,
  Message,
  MessagePart,
  MessageRole,
  TextPart,
} from '../core/schemas/messages';
export type {
  ListIdSchema,
  ListOrder,
  ListQueryFields,
  ListRange,
  TList,
  TListQuery,
} from '../core/schemas/pagination';
