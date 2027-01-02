/**
 * `@arbol-ai/nube/schemas`: TypeBox (`t`), the validators and the shared schemas, for code that a browser
 * imports too.
 */
export { Type, Type as t } from 'typebox';
export type { TSchema } from 'typebox';
export { Value } from '../core/schemas/typebox';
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
export { List, ListQuery, ListLimit, listPage, listRange, sliceList } from '../core/schemas/pagination';
export {
  ColombianDocument,
  ColombianDocumentType,
  DocumentNumber,
  DocumentType,
  IdentityDocument,
  PayerDocument,
  readDocument,
  UsDocument,
  UsDocumentType,
} from '../core/schemas/documents';
export type { CleanDocument } from '../core/schemas/documents';
export { documentTypeCode, residenceZoneCode } from '../core/schemas/ministry-codes';
export type { MinistryReport, ResidenceZone } from '../core/schemas/ministry-codes';
export {
  AffiliateType,
  AffiliationStatus,
  AuthorizationStatus,
  HealthRegime,
  Sex,
} from '../core/schemas/payer-codes';
export { Day, Moment, readDay, readTimestamp, Timestamp } from '../core/schemas/dates';
export { Bounds, instantBounds, isInBounds } from '../core/schemas/bounds';
export { Expand, Expandable } from '../core/schemas/expand';
export { searchPage, SearchQuery, searchRange, SearchResult } from '../core/schemas/search';
export { SearchText } from '../core/schemas/search-query';
export type { SearchCondition, SearchConditions, SearchFields } from '../core/schemas/search-query';
export { comparableText, readName } from '../core/schemas/names';
export type { DayOrder } from '../core/schemas/dates';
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
  ConversationId,
  FilePart,
  Message,
  MessageId,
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
