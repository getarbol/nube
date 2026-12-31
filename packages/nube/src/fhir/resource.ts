/** The two kinds of a resource, and any of them. */
import type { FhirResource } from 'fhir/r4';
import { Type } from 'typebox';

import { UNKNOWN_MODIFIER } from './element';
import { Element, Extension } from './extension';
import { fhirObject } from './fhir-object';
import type { FhirSchema, Fields, Rules } from './fhir-object';
import { code, id, many, one, uri } from './fields';
import { Meta, Narrative } from './r4/datatypes';
import { RESOURCE_TYPES } from './r4/resource-types';

/** Which resource of FHIR R4 something is, such as `Patient`, as `resourceType` says it, named `ResourceType`. */
export const ResourceType = Type.Enum(RESOURCE_TYPES, {
  $id: 'ResourceType',
  description: 'Which resource of FHIR R4 it is.',
});
/** Which resource of FHIR R4 something is, as `resourceType` says it. */
export type ResourceType = FhirResource['resourceType'];

/** Any resource, by its `resourceType`. Check the rest of its fields with the schema of its own type. */
export const Resource: Type.TUnsafe<FhirResource> = Type.Unsafe<FhirResource>({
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
export type Resource = FhirResource;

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
  rules: Rules = {},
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
  rules: Rules = {},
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
