/**
 * `@arbol-ai/nube`: the core. Declare routes with `defineHandler` and tools with `defineTool`; to compose a
 * Worker by hand, use `nube()` and `createHttpHandler`. Every optional capability is an entry of its own.
 */

// The fluent builder and what it builds.
export { nube } from './core/application/builder';
export type { ApplicationBuilder, ApplicationConfiguration } from './core/application/builder';
export type {
  AppManifest,
  Exposure,
  OperationName,
  OperationShape,
  OperationScope,
  OperationMiddleware,
  Invocation,
  InvocationAuthority,
  McpConfiguration,
  McpGuide,
  McpSkill,
} from './core/application/manifest';

// File routes and MCP tools, each a file's default export that the project binds to the application.
export {
  defineAuth,
  defineContext,
  defineHandler,
  defineMiddleware,
  defineTool,
} from './core/application/handler';
export { OperationError } from './core/errors/operation-error';
export type {
  AuthOptions,
  Context,
  ContextArguments,
  ContextDeclaration,
  DomainCode,
  FolderMiddleware,
  HandlerAnswer,
  HandlerArguments,
  HandlerDeclaration,
  HandlerHttp,
  HandlerMcp,
  HandlerOptions,
  OperationErrors,
  PreparedContext,
  RouteBody,
  ToolDeclaration,
  ToolOptions,
} from './core/application/handler';

// Schemas: TypeBox as `t`, the validators and the schemas services share.
export { Type, Type as t } from 'typebox';
export { Value } from './core/schemas/typebox';
export type { TSchema } from 'typebox';
export type { StaticDecode as Static, StaticEncode } from './core/schemas/json-schema';
export type { ContractSchema, SchemaOrFields } from './core/schemas/contract';
export type { SchemaKeywords } from './core/schemas/json-schema';
export { EmptyInput, OrganizationId, Uuid } from './schemas';
export { defineId } from './core/schemas/ids';
export type { IdKind, TypeId } from './core/schemas/ids';
export {
  Deleted,
  EmailAddress,
  HexColor,
  HttpsUrl,
  LanguageTag,
  Metadata,
  NamedReference,
  Nullable,
  PhoneNumber,
  PostalAddress,
  SignedUrl,
  TimeZone,
} from './core/schemas/fields';
export type { TDeleted } from './core/schemas/fields';
export {
  Conversation,
  ConversationId,
  FilePart,
  Message,
  MessageId,
  MessagePart,
  MessageRole,
  TextPart,
} from './core/schemas/messages';
export { List, ListQuery, ListLimit, listPage, listRange, sliceList } from './core/schemas/pagination';
export type {
  ListIdSchema,
  ListLimitOptions,
  ListOrder,
  ListQueryFields,
  ListRange,
  PageUrl,
  TList,
  TListQuery,
} from './core/schemas/pagination';
export type { Page } from './core/schemas/page';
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
} from './core/schemas/documents';
export type { CleanDocument } from './core/schemas/documents';
export { documentTypeCode, residenceZoneCode } from './core/schemas/ministry-codes';
export type { MinistryReport, ResidenceZone } from './core/schemas/ministry-codes';
export {
  AffiliateType,
  AffiliationStatus,
  AuthorizationStatus,
  HealthRegime,
  Sex,
} from './core/schemas/payer-codes';
export { Day, Moment, readDay, readTimestamp, Timestamp } from './core/schemas/dates';
export { Bounds, instantBounds, isInBounds } from './core/schemas/bounds';
export { Expand, Expandable } from './core/schemas/expand';
export { searchPage, SearchQuery, searchRange, SearchResult } from './core/schemas/search';
export { SearchText } from './core/schemas/search-query';
export type {
  SearchPageOptions,
  SearchQueryFields,
  SearchRange,
  TSearchConditions,
  TSearchQuery,
  TSearchResult,
} from './core/schemas/search';
export type {
  ComparedCondition,
  ContainsCondition,
  IsCondition,
  KeyCondition,
  SearchCondition,
  SearchConditions,
  SearchFields,
} from './core/schemas/search-query';
export type { TBounds } from './core/schemas/bounds';
export type { TExpand, TExpandable } from './core/schemas/expand';
export { comparableText, readName } from './core/schemas/names';
export type { DayOrder } from './core/schemas/dates';
export { payerMapping } from './core/schemas/payer-mapping';
export type {
  PayerDetail,
  PayerField,
  PayerFields,
  PayerMapping,
  PayerTable,
} from './core/schemas/payer-mapping';
export { Affiliation, Authorization, AuthorizedService, PatientSummary } from './core/schemas/payers';
export { Attachment } from './core/http/attachment';
export type { BinaryBody, BodyFailure } from './core/http/binary';

// Results and the error catalog.
export { ok, err, isResult, Result } from './core/errors/result';
export type { Success, FailureResult, TResult } from './core/errors/result';
export { defineErrors, Failure, FieldIssues, standardErrors } from './core/errors/errors';
export type {
  FailureData,
  ErrorDefinition,
  ErrorCatalog,
  ErrorFactory,
  DefinedErrors,
} from './core/errors/errors';

// Tokens and scopes.
export { Principal } from './core/identity/principal';
export type { Admitted, Claims, Credential, Refused, TokenPrincipal } from './core/identity/principal';
export type {
  AccessTokenContext,
  MachineTokenPolicy,
  TokenPolicy,
  TokenResolutionContext,
  TokenDevelopment,
} from './core/identity/admission';
export { defineScopes, matchesScopes, resolveScopeGroups } from './core/identity/scopes';
export { defineRoles } from './core/identity/roles';
export type { Roles } from './core/identity/roles';
export { readPrincipal, verifyAccessToken } from './core/identity/access-tokens';
export type { AccessTokenPolicy } from './core/identity/access-tokens';
export type { Auth, Authorized, Permission, Permissions, ScopeName } from './core/identity/auth';
export type { ScopeEntry, ScopeKey, ScopeMatch, Scopes } from './core/identity/scopes';

// Features an organization has turned on, which an operation `requires` and a handler asks with `features.has`.
export { defineFeatures, fromClaims } from './core/execution/features';
export type {
  DefinedFeatures,
  FeatureCheck,
  FeatureConfig,
  FeatureName,
  FeatureResolveContext,
  FeatureResolver,
} from './core/execution/features';

// Access to one resource, which an operation's `access` states and a handler asks with `access.check`.
export { definePolicy } from './core/execution/policy';
export type { PolicyConfig, AccessRule, ResourceName, ResourceRole } from './core/execution/policy';
export type { AccessCheck } from './core/execution/access-check';
export type {
  AccessContext,
  AccessEntity,
  AccessGrant,
  AccessPerson,
  AccessPlacement,
  PolicyProvider,
  AccessRequest,
  AccessSearch,
} from './core/execution/policy-provider';

// Streamed answers: what a handler sends the events its contract declares with.
export type { EventSink } from './core/execution/events';

// HTTP: the handler and its plain routes. Bounded body readers are in `/body`.
export { createHttpHandler } from './core/http/dispatcher';
export type { HttpOptions, HttpTransport, HttpRoute, RouteContext } from './core/http/dispatcher';

// The contract: the OpenAPI document.
export { createOpenApi } from './core/documents/openapi';

// Metering: the usage a billable call is, as a CloudEvents event, and what a handler records it with.
export type {
  MeterConfig,
  OperationMeter,
  UsageEvent,
  UsageTracker,
  UsageVerdict,
} from './core/execution/metering';

// Telemetry: Workers Logs lines and the correlation durable work keeps with the request that started it.
export { durableCorrelation, reportUnexpected } from './core/observability/telemetry';
export { describeError } from './core/observability/diagnostics';
export type { ErrorDescription } from './core/observability/diagnostics';
export type { BackgroundContext, DurableCorrelation, TelemetryConfig } from './core/observability/telemetry';

// Tasks: the state of a call that goes on after it was answered.
export type { TaskState } from './core/execution/tasks';
