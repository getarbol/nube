/**
 * `@arbol-ai/nube/fhir`: HL7 FHIR R4, the standard of health data, as schemas: every resource, such as `Patient`, `Condition` or
 * `Encounter`, and every datatype, each a schema and a TypeScript type of the same name. A service keeps, takes and answers
 * the same shape. It also holds the rules of a diagnosis in ICD-10 (CIE-10) and ICD-11 (CIE-11). Like `/schemas`, it needs no
 * Worker runtime.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md)
 */
export * from './colombia';
export * from './diagnosis';
export * from './insurance';
export type { FhirSchema } from './fhir-object';
export * from './r4/index';
export { Element, Extension } from './extension';
export type { BackboneElement, BaseElement } from './r4/extension';
export { Resource } from './resource';
export type { BaseResource, DomainResource } from './resource';
