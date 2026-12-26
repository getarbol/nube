/** The two kinds of a resource, and any of them. */
import { Type } from 'typebox';

import { UNKNOWN_MODIFIER } from './element';
import { Element, Extension } from './extension';
import { fhirObject } from './fhir-object';
import type { Fields, FhirSchema, Rules } from './fhir-object';
import { code, id, many, one, uri } from './fields';
import { Meta, Narrative } from './r4/datatypes';
import type { Resource as AnyResource } from './r4/index';
import { RESOURCE_TYPES } from './r4/resource-types';

/** What every resource may say. */
export interface BaseResource {
  /** The id of the resource, once a server keeps it. */
  id?: string;
  /** Its version, when it changed and the profiles it follows. */
  meta?: Meta;
  /** The rules it was written under, which whoever reads it must know. */
  implicitRules?: string;
  /** The id and the extensions of implicitRules. */
  _implicitRules?: Element;
  /** The language of its text, such as `es-CO`. */
  language?: string;
  /** The id and the extensions of language. */
  _language?: Element;
}

/** What every resource but `Bundle`, `Binary` and `Parameters` may say. */
export interface DomainResource extends BaseResource {
  /** What it says, for a person to read. */
  text?: Narrative;
  /** The resources that exist only inside this one. */
  contained?: AnyResource[];
  /** What an extension adds to it. */
  extension?: Extension[];
  /** What an extension adds that changes what it means. Whoever does not know one must not use it. */
  modifierExtension?: Extension[];
}

/** Which resource of FHIR R4 something is, such as `Patient`, as `resourceType` says it, named `ResourceType`. */
export const ResourceType = Type.Enum([...RESOURCE_TYPES], {
  $id: 'ResourceType',
  description: 'Which resource of FHIR R4 it is.',
});
/** Which resource of FHIR R4 something is, as `resourceType` says it. */
export type ResourceType = AnyResource['resourceType'];

/**
 * Any resource of FHIR R4, by its `resourceType`. It says which type it is and leaves the rest of its fields unread: a resource
 * inside another, or in a `Bundle`, is checked with the schema of its own type.
 */
export const Resource: Type.TUnsafe<AnyResource> = Type.Unsafe<AnyResource>({
  $id: 'Resource',
  type: 'object',
  description: 'Any resource of FHIR R4.',
  required: ['resourceType'],
  properties: {
    resourceType: { type: 'string', enum: RESOURCE_TYPES, description: 'Which resource it is.' },
    id: one(id, 'The id of the resource, once a server keeps it.'),
  },
  additionalProperties: true,
});
/** A FHIR resource of any type. */
export type Resource = AnyResource;

/** The fields of every resource. */
const baseFields = (name: string) => ({
  resourceType: Type.Literal(name, { description: 'Which resource it is.' }),
  id: one(id, 'The id of the resource, once a server keeps it.'),
  meta: one(Meta, 'Its version, when it changed and the profiles it follows.'),
  implicitRules: one(uri, 'The rules it was written under, which whoever reads it must know.'),
  _implicitRules: one(Element, 'The id and the extensions of implicitRules.'),
  language: one(code, 'The language of its text, such as `es-CO`.'),
  _language: one(Element, 'The id and the extensions of language.'),
});

/** `Bundle`, `Binary` or `Parameters`, which carry no text and no extension. */
export const baseResource = <T>(
  name: string,
  description: string,
  fields: Fields,
  rules: Rules = {}
): FhirSchema<T> =>
  fhirObject(name, description, {
    common: () => baseFields(name),
    fields,
    element: Element,
    rules: { ...rules, required: ['resourceType', ...(rules.required ?? [])] },
  });

/** Any other resource, such as `Patient`. */
export const domainResource = <T>(
  name: string,
  description: string,
  fields: Fields,
  rules: Rules = {}
): FhirSchema<T> =>
  fhirObject(name, description, {
    common: () => ({
      ...baseFields(name),
      text: one(Narrative, 'What it says, for a person to read.'),
      contained: many(Resource, 'The resources that exist only inside this one.'),
      extension: many(Extension, 'What an extension adds to it.'),
      modifierExtension: many(Extension, UNKNOWN_MODIFIER),
    }),
    fields,
    element: Element,
    rules: { ...rules, required: ['resourceType', ...(rules.required ?? [])] },
  });
