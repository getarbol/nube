/**
 * `@arbol-ai/nube/fhir`: HL7 FHIR R4 as schemas, each with its type; codes, units and diagnoses; and the documents of
 * Colombia and the United States.
 * It needs no Worker runtime.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md)
 */
export * from './code-systems';
export * from './colombia';
export * from './diagnosis';
export * from './person-name';
export { defineDocument } from './guides/document';
export type { DocumentGuide, DocumentParts, EmptyReason } from './guides/document';
export { defineExtension } from './guides/extension';
export type { ExtensionProfile } from './guides/extension';
export { defineProfile } from './guides/profile';
export type { DocumentRules, ElementRule, Profile, ProfileRules, Written } from './guides/profile';
export { readResource } from './read-resource';
export type { KnownResource } from './read-resource';
export { readObservedValue } from './observed-value';
export type { ValueRules } from './observed-value';
export { referenceTo } from './references';
export type { KnownOrganization } from './references';
export * from './united-states';
export { quantity, readUnit } from './units';
export type { Unit } from './units';
export type { FhirSchema } from './fhir-object';
export * from './r4/index';
export { Element, Extension } from './extension';
export type { BackboneElement, BaseElement } from './r4/extension';
export { Resource, ResourceType } from './resource';
export type { BaseResource, DomainResource } from './resource';
