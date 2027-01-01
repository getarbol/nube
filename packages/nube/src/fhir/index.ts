/**
 * `@arbol-ai/nube/fhir`: HL7 FHIR R4 as schemas, each with its type; codes, units and diagnoses; and the
 * documents of Colombia and the United States. It needs no Worker runtime.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md)
 */
export * from './code-systems';
export { ColombianDocument } from './colombia';
export * from './diagnosis';
export * from './person-name';
export {
  documentIdentifier,
  IdentityDocument,
  payerReference,
  providerReference,
  readDocuments,
} from './people';
export type { KnownOrganization } from './people';
export { ColombianDocumentType, UsDocumentType } from '../core/schemas/documents';
export { defineDocument } from './guides/document/document';
export type { DocumentParts, DocumentSchema } from './guides/document/parts';
export { defineExtension } from './guides/extension';
export type { CodeExtension, GuideExtension } from './guides/extension';
export { RecordIncompleteError } from './guides/issues';
export { defineProfile } from './guides/profile';
export { guideIssues, guideOmissions } from './guides/schema';
export type { DocumentRules, ElementRule, ProfileRules } from './guides/rules';
export type { EmptyReason } from './guides/section';
export { readResource } from './read-resource';
export type { KnownResource } from './read-resource';
export { readObservedValue } from './observed-value';
export type { ValueRules } from './observed-value';
export { referenceTo } from './references';
export { defineResourceId } from './resource-id';
export type { ResourceIdKind } from './resource-id';
export { UsDocument } from './united-states';
export { quantity, readUnit } from './units';
export type { Unit } from './units';
export type { FhirSchema } from './fhir-object';
export * from './r4/index';
export { Element, Extension } from './extension';
export { Resource, ResourceType } from './resource';
