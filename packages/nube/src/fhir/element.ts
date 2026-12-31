/**
 * The two kinds of a type that is part of a resource: an element, and one whose extensions may change what it
 * means.
 */
import { Element, Extension } from './extension';
import { fhirObject } from './fhir-object';
import type { FhirSchema, Fields, Rules } from './fhir-object';
import { many, one, string } from './fields';

/** What a `modifierExtension` is. */
export const UNKNOWN_MODIFIER =
  'What an extension adds that changes what it means. Whoever does not know one must not use it.';

/** The fields of every element. */
const elementFields = () => ({
  id: one(string, 'Its id inside the resource.'),
  extension: many(Extension, 'What an extension adds to it.'),
});

/** Those of every element that is part of a resource. */
const backboneFields = () => ({
  ...elementFields(),
  modifierExtension: many(Extension, UNKNOWN_MODIFIER),
});

/** A datatype, such as `HumanName`. */
export const element = <T>(
  name: string,
  description: string,
  fields: Fields,
  rules: Rules = {},
): FhirSchema<T> => fhirObject(name, description, { common: elementFields, fields, element: Element, rules });

/** A part of a resource, such as `EncounterParticipant`. */
export const backbone = <T>(
  name: string,
  description: string,
  fields: Fields,
  rules: Rules = {},
): FhirSchema<T> =>
  fhirObject(name, description, { common: backboneFields, fields, element: Element, rules });
