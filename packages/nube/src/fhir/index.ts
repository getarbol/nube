/**
 * `@arbol-ai/nube/fhir`: HL7 FHIR R4 as schemas, each with its type; codes, units and diagnoses; and the documents of
 * Colombia and the United States. It needs no Worker runtime.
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
export { defineDocument } from './guides/document';
export type { DocumentGuide, DocumentParts } from './guides/document';
export { defineExtension } from './guides/extension';
export type { ExtensionProfile } from './guides/extension';
export { defineProfile } from './guides/profile';
export type { Profile, Written } from './guides/profile';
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
export type { BackboneElement, BaseElement } from './r4/extension';
export { Resource, ResourceType } from './resource';
export type { BaseResource, DomainResource } from './resource';
