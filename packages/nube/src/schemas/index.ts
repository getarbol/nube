/**
 * `@arbol-ai/nube/schemas`: the browser-safe schema vocabulary: TypeBox (`t`), its types, the validators
 * and the shared identifier schemas, with nothing that needs a Worker runtime. A contract module that
 * browsers import (a Dashboard reading an API's limits, a widget's settings) imports from here rather than
 * the package root.
 */
export { Type, Type as t } from 'typebox';
export type { Static, TSchema } from 'typebox';
export type { SchemaKeywords, StaticDecode } from '../core/schemas/json-schema';
export { parseInput, parseSchema, decodeInput, decodeSchema } from '../core/schemas/validation';
export type { InputIssue } from '../core/schemas/validation';

export {
  LiteralUnion,
  defaultSchema,
  StripObject,
  StrictObject,
  LooseObject,
  ExtendObject,
  normalizeSchema,
  transformSchema,
  pipeSchema,
  inspectSchema,
  refineSchema,
  urlSchema,
  inputSchema,
  SchemaValidationError,
} from '../core/schemas/input';
export type { SchemaInput, SchemaIssue } from '../core/schemas/input';
export { checkSchema, readSchema } from '../core/schemas/validation';
export type { Checked } from '../core/schemas/validation';
export { withoutSecrets } from '../core/schemas/secrets';

export { Attachment } from '../core/http/attachment';
export { defineId } from '../core/schemas/ids';
export type { IdKind, TypeId } from '../core/schemas/ids';
export { List, ListQuery, ListLimit, listOf, listSeek, sliceList } from '../core/schemas/pagination';
export {
  Deleted,
  EmailAddress,
  EmptyInput,
  HexColor,
  HttpsUrl,
  NamedReference,
  OrganizationId,
  PhoneNumber,
  PostalAddress,
  SignedUrl,
  Uuid,
} from '../core/schemas/fields';
export type { TDeleted } from '../core/schemas/fields';
export type {
  ListIdSchema,
  ListOrder,
  ListQueryFields,
  ListSeek,
  TList,
  TListQuery,
} from '../core/schemas/pagination';
