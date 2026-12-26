/**
 * A FHIR resource out of the facts of a source that writes them its own way: a coding where a concept goes, one value where a list
 * goes, a field FHIR does not have. It knows of no source in particular, and it loses nothing.
 */
import type { TSchema } from 'typebox';

import { admitsValue } from '../core/schemas/typebox';
import type { Element, Extension } from './extension';
import { choicesOf } from './fhir-object';
import type { FhirSchema } from './fhir-object';
import { integer } from './fields';
import { CodeableConcept, Coding, Quantity, Reference } from './r4/datatypes';
import type { Resource as AnyResource } from './r4/index';

/** An object as a source writes it. */
type Facts = Readonly<Record<string, unknown>>;

/** A resource with what its source said: any field may be missing, and a required one then says so in its place. */
export type ResourceFrom<R extends AnyResource> = Partial<R> & Pick<R, 'resourceType'>;

/** What FHIR writes in the place of a required value that nobody knows. */
const UNKNOWN: Element = {
  extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/data-absent-reason', valueCode: 'unknown' }],
};

const isObject = (value: unknown): value is Facts =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A fact without what says nothing: FHIR writes no null, no empty text, no empty list and no empty object. */
const withoutBlanks = (fact: unknown): unknown => {
  if (fact === null || fact === '') {
    return undefined;
  }
  if (Array.isArray(fact)) {
    const said = fact.map(withoutBlanks).filter((one) => one !== undefined);
    return said.length > 0 ? said : undefined;
  }
  if (!isObject(fact)) {
    return fact;
  }
  const said = Object.entries(fact)
    .map(([name, held]): [string, unknown] => [name, withoutBlanks(held)])
    .filter(([, held]) => held !== undefined);
  return said.length > 0 ? Object.fromEntries(said) : undefined;
};

/** Whether an object is a `Coding`: a code or its name, and none of the fields of a concept or a quantity. */
const isCoding = (fact: unknown): fact is Facts =>
  isObject(fact) &&
  ('code' in fact || 'display' in fact) &&
  !['coding', 'text', 'value', 'unit'].some((name) => name in fact);

/** The field of a type where a text alone goes. */
const TEXT_FIELD: Readonly<Record<string, string>> = {
  Address: 'text',
  Annotation: 'text',
  CodeableConcept: 'text',
  Coding: 'display',
  HumanName: 'text',
  Identifier: 'value',
  Reference: 'display',
};

/** A fact in the shape of a type of FHIR, when a source wrote it in a shorter one, or a concept where a coding goes. */
const inShapeOf = (type: string, fact: unknown): unknown => {
  const field = TEXT_FIELD[type];
  if (field && typeof fact === 'string') {
    return { [field]: fact };
  }
  if (type === 'Quantity' && typeof fact === 'number') {
    return { value: fact };
  }
  if (type === 'CodeableConcept' && isCoding(fact)) {
    return { coding: [fact] };
  }
  if (type === 'Coding' && isObject(fact) && Object.keys(fact).join(',') === 'coding') {
    const [only, ...others] = [fact['coding']].flat();
    return others.length > 0 ? fact : only;
  }
  return fact;
};

/** The parts of a schema this file reads. */
interface Shape {
  readonly $id?: string;
  readonly $ref?: string;
  readonly type?: string;
  readonly items?: TSchema;
  readonly properties?: Readonly<Record<string, TSchema>>;
  readonly required?: readonly string[];
  readonly additionalProperties?: boolean;
}
const shapeOf = (schema: TSchema): Shape => schema as Shape;

/** The types a choice such as `value[x]` takes a fact in, the best first. */
const choicesFor = (fact: unknown): readonly string[] => {
  if (typeof fact === 'string') {
    return /^\d{4}-\d{2}-\d{2}/u.test(fact)
      ? ['DateTime', 'Date', 'String', 'CodeableConcept']
      : ['String', 'CodeableConcept'];
  }
  if (typeof fact === 'number') {
    return ['Quantity', 'Decimal', 'Integer'];
  }
  if (typeof fact === 'boolean') {
    return ['Boolean'];
  }
  return isCoding(fact)
    ? ['CodeableConcept', 'Coding']
    : ['Quantity', 'CodeableConcept', 'Reference', 'Period', 'Range', 'Ratio'];
};

/** A fact as a field takes it, or undefined when it says something the field has no room for. */
type Fit = (schema: TSchema, fact: unknown) => unknown;

/** A field and the fact it takes, by the name FHIR gives it, or undefined when FHIR has no such field. */
const placed = (
  properties: Readonly<Record<string, TSchema>>,
  [name, fact]: readonly [string, unknown],
  fit: Fit
): readonly [string, unknown] | undefined => {
  const names = properties[name] ? [name] : choicesFor(fact).map((type) => `${name}${type}`);
  for (const candidate of names) {
    const schema = properties[candidate];
    const fitted = schema && fit(schema, fact);
    const isWhole = !isObject(fitted) || candidate === name || !('extension' in fitted);
    if (fitted !== undefined && isWhole) {
      return [candidate, fitted];
    }
  }
  return undefined;
};

/** The types an extension writes an object in, when it is one of them. */
const EXTENSION_TYPES = [
  ['valueCoding', Coding],
  ['valueCodeableConcept', CodeableConcept],
  ['valueQuantity', Quantity],
  ['valueReference', Reference],
] as const;

/** What writes a fact FHIR has no field for as extensions. */
type Extend = (url: string, fact: unknown) => Extension[];

/** A fact as the value of an extension, or an object as extensions of its own, which `extend` writes. */
const extensionValue = (fact: unknown, extend: Extend): object => {
  if (typeof fact === 'string') {
    return { valueString: fact };
  }
  if (typeof fact === 'boolean') {
    return { valueBoolean: fact };
  }
  if (typeof fact === 'number') {
    return admitsValue(integer, fact) ? { valueInteger: fact } : { valueDecimal: fact };
  }
  const [field] = EXTENSION_TYPES.find(([, schema]) => admitsValue(schema, fact)) ?? [];
  return field
    ? { [field]: fact }
    : {
        extension: Object.entries(fact as Facts).flatMap(([name, held]) =>
          extend(encodeURIComponent(name), held)
        ),
      };
};

/** A fact FHIR has no field for, as extensions: a list is one of each. */
const extensionsOf: Extend = (url, fact) =>
  [fact].flat().map((one) => ({ url, ...extensionValue(one, extensionsOf) }));

/** The facts of an object in their fields, and in extensions those FHIR has no field for. */
const inFields = (
  schema: TSchema,
  facts: Facts,
  { extensionUrl, fit }: { extensionUrl: string; fit: Fit }
): Facts => {
  const { properties = {} } = shapeOf(schema);
  const choices = choicesOf.get(schema) ?? [];
  const fields: Record<string, unknown> = {};
  const added: Extension[] = [];
  // One fact has each field, and one field each choice: `valueQuantity` leaves no room for a `valueString`.
  const isFree = (field: string): boolean =>
    [field, ...choices.filter((names) => names.includes(field)).flat()].every((name) => !(name in fields));
  const keep = (name: string, fact: unknown): void => {
    const place = placed(properties, [name, fact], fit);
    if (place && isFree(place[0])) {
      const [field, fitted] = place;
      fields[field] = fitted;
      return;
    }
    const { items: kept } = shapeOf(properties[name] ?? {});
    if (!Array.isArray(fact) || !properties[name]) {
      added.push(...extensionsOf(`${extensionUrl}${encodeURIComponent(name)}`, fact));
    } else if (kept) {
      // Of a list, what fits stays in it.
      const fitted = fact.map((one) => fit(kept, one));
      const others = fact.filter((_, index) => fitted[index] === undefined);
      if (others.length < fact.length) {
        fields[name] = fitted.filter((one) => one !== undefined);
      }
      added.push(...extensionsOf(`${extensionUrl}${encodeURIComponent(name)}`, others));
    } else {
      for (const one of fact) {
        keep(name, one);
      }
    }
  };
  for (const [name, fact] of Object.entries(facts)) {
    keep(name, fact);
  }
  const { extension = [] } = fields as { extension?: readonly Extension[] };
  return added.length > 0 ? { ...fields, extension: [...extension, ...added] } : fields;
};

/** What a required field says when its source said nothing FHIR takes. */
const absent = (name: string, schema: TSchema): readonly [string, unknown] => {
  const { items: kept, properties } = shapeOf(schema);
  if (kept) {
    return [name, [UNKNOWN]];
  }
  return properties ? [name, UNKNOWN] : [`_${name}`, UNKNOWN];
};

/** The marks of the required fields that a source did not say, by name. */
const absentFrom = (schema: TSchema, fields: Facts): Facts => {
  const { properties = {}, required = [] } = shapeOf(schema);
  return Object.fromEntries(
    required.flatMap((name) => {
      const held = properties[name];
      return held && !(name in fields) ? [absent(name, held)] : [];
    })
  );
};

/** What fits a fact in a field, with the extensions of its source. */
const fitting = (extensionUrl: string): Fit => {
  /** The objects with a mark inside. Their fields were fitted one by one, and a schema would ask for the value. */
  const marked = new WeakSet<object>();
  const isMarked = (fact: unknown): boolean => [fact].flat().some((one) => isObject(one) && marked.has(one));

  const fitObject: Fit = (schema, fact) => {
    const fields = inFields(schema, fact as Facts, { extensionUrl, fit });
    if (Object.keys(fields).every((name) => name === 'extension')) {
      return undefined;
    }
    const marks = absentFrom(schema, fields);
    if (Object.keys(marks).length > 0 || Object.values(fields).some(isMarked)) {
      const whole = { ...fields, ...marks };
      marked.add(whole);
      return whole;
    }
    return admitsValue(schema, fields) ? fields : undefined;
  };
  const fitOne: Fit = (schema, fact) => {
    const { $id = '', additionalProperties, properties, type } = shapeOf(schema);
    const written = type === 'string' && typeof fact === 'number' ? String(fact) : inShapeOf($id, fact);
    // An open type, such as `Extension`, takes what it is given.
    if (properties && additionalProperties !== true && isObject(written)) {
      return fitObject(schema, written);
    }
    return admitsValue(schema, written) ? written : undefined;
  };
  const fit: Fit = (schema, fact) => {
    const { $ref, items: kept } = shapeOf(schema);
    if ($ref !== undefined || admitsValue(schema, fact)) {
      return fact;
    }
    const facts = [fact].flat();
    if (kept) {
      const all = facts.map((one) => fit(kept, one));
      return all.includes(undefined) ? undefined : all;
    }
    return facts.length === 1 ? fitOne(schema, facts[0]) : undefined;
  };
  return fit;
};

/**
 * What a source said of something, as a resource of FHIR: `resourceFrom(Encounter, facts, { extensionUrl: 'https://acme.example/fhir/' })`.
 * The facts are under the names FHIR gives them, in whatever shape the source has.
 *
 * - A shorter shape is written whole: a text or a coding where a `CodeableConcept` goes, one value where a list goes, `value` for
 *   `valueQuantity`.
 * - What FHIR has no field for, or not with that value, is an extension of its name after `extensionUrl`, so nothing is lost.
 * - Of two facts for one field or one choice, the first has it, and the other is an extension.
 * - A blank is left out. A field FHIR requires and the source did not say has the `data-absent-reason` of HL7 in its place.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md#from-the-words-of-a-source)
 */
export const resourceFrom = <R extends AnyResource>(
  /** The resource, such as `Encounter`. */
  schema: FhirSchema<R>,
  /** What the source said, under the names of FHIR and its own. */
  facts: Facts,
  options: {
    /** What the name of a field of the source is written after, in the `url` of its extension: an address, or a `urn:`. */
    extensionUrl: string;
  }
): ResourceFrom<R> => {
  const { properties = {} } = shapeOf(schema);
  const { const: resourceType } = properties['resourceType'] as unknown as { const: string };
  const said = withoutBlanks({ ...facts, resourceType }) as Facts;
  const fields = inFields(schema, said, { ...options, fit: fitting(options.extensionUrl) });
  return { ...fields, ...absentFrom(schema, fields) } as ResourceFrom<R>;
};
