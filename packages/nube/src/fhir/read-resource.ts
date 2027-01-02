import type { FhirResource } from 'fhir/r4';
/**
 * A FHIR resource out of what a source says its own way: each fact in its field, and what FHIR has no field
 * for kept beside it.
 */
import type { TSchema } from 'typebox';

import { admitsValue, datesAsText } from '../core/schemas/typebox';
import { UNKNOWN } from './extension';
import type { Extension } from './extension';
import { typeChoices } from './fhir-object';
import type { FhirSchema } from './fhir-object';
import { integer } from './fields';
import { CodeableConcept, Coding, Quantity, Reference } from './r4/datatypes';

/** An object as a source writes it. */
type Facts = Readonly<Record<string, unknown>>;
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
/**
 * A resource with what its source said: any field may be missing, and a required one then says so in its
 * place.
 */
export type KnownResource<R extends FhirResource> = Partial<R> & Pick<R, 'resourceType'>;

const toShape = (schema: TSchema | undefined): Shape => (schema ?? {}) as Shape;
const isObject = (fact: unknown): fact is Facts =>
  typeof fact === 'object' && fact !== null && !Array.isArray(fact);

// In R4 JSON, given[i] and _given[i] are one fact. If either side carries information,
// keep its position in both lists. Omit a list made entirely of placeholders.
const alignPositions = (facts: readonly unknown[], beside: unknown) => {
  const elements = facts.map((fact) => withoutBlanks(fact) ?? null);
  const kept = Array.isArray(beside)
    ? elements.filter((element, index) => element !== null || withoutBlanks(beside[index]) !== undefined)
    : elements;
  return kept.some((element) => element !== null) ? kept : undefined;
};

const cleanField = (facts: Facts, name: string, held: unknown): unknown => {
  if (Array.isArray(held)) {
    const beside = name.startsWith('_') ? facts[name.slice(1)] : facts[`_${name}`];
    if (name.startsWith('_') || Array.isArray(beside)) {
      return alignPositions(held, beside);
    }
  }
  return withoutBlanks(held);
};

/** A fact without empty texts, lists or objects. */
const withoutBlanks = (fact: unknown): unknown => {
  if (Array.isArray(fact)) {
    const said = fact.map(withoutBlanks).filter((one) => one !== undefined);
    return said.length > 0 ? said : undefined;
  }
  if (isObject(fact)) {
    const said = Object.entries(fact)
      .map(([name, held]) => [name, cleanField(fact, name, held)] as const)
      .filter(([, held]) => held !== undefined);
    return said.length > 0 ? Object.fromEntries(said) : undefined;
  }
  return fact === null || fact === '' ? undefined : fact;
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

/** A fact in the shape of a type, when a source wrote it in a shorter one, or a concept where a coding goes. */
const fitShape = ({ $id = '', type }: Shape, fact: unknown): unknown => {
  const textField = TEXT_FIELD[$id];
  if (textField && typeof fact === 'string') {
    return { [textField]: fact };
  }
  if (typeof fact === 'number') {
    const written = type === 'string' ? String(fact) : fact;
    return $id === 'Quantity' ? { value: fact } : written;
  }
  if ($id === 'CodeableConcept' && isCoding(fact)) {
    return { coding: [fact] };
  }
  const { coding, ...others } = isObject(fact) ? fact : {};
  const isOneCoding = Array.isArray(coding) && coding.length === 1 && Object.keys(others).length === 0;
  return $id === 'Coding' && isOneCoding ? coding[0] : fact;
};

/** The types a choice such as `value[x]` takes a fact in, the best first. */
const listChoiceTypes = (fact: unknown): readonly string[] => {
  if (typeof fact === 'string') {
    const dates = /^\d{4}-\d{2}-\d{2}/v.test(fact) ? ['DateTime', 'Date'] : [];
    return [...dates, 'String', 'CodeableConcept'];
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

/** The types an extension writes an object in, when it is one of them. */
const EXTENSION_TYPES = [
  ['valueCoding', Coding],
  ['valueCodeableConcept', CodeableConcept],
  ['valueQuantity', Quantity],
  ['valueReference', Reference],
] as const;

/** A fact as an extension says it: in the field of its type, or as extensions of its own. */
const extensionValue = (fact: unknown): object => {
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
        extension: Object.entries(fact as Facts).flatMap(([name, held]) => createExtensions('', name, held)),
      };
};

/** A fact FHIR has no field for, as extensions: a list is one of each. */
const createExtensions = (base: string, name: string, fact: unknown): Extension[] =>
  [fact].flat().map((one) => ({ url: `${base}${encodeURIComponent(name)}`, ...extensionValue(one) }));

/** The required fields a source did not say, each with the mark of HL7 that says so. */
const markAbsent = (schema: TSchema, fields: Facts): Facts => {
  const { properties = {}, required = [] } = toShape(schema);
  const marks = required
    .filter((name) => !(name in fields) && !(`_${name}` in fields))
    .map((name): [string, unknown] => {
      const { items, properties: parts } = toShape(properties[name]);
      return items ? [name, [UNKNOWN]] : [parts ? name : `_${name}`, UNKNOWN];
    });
  return Object.fromEntries(marks);
};

/** What `extensionUrl` makes of a type and the facts of a source: the type, with every fact in it. */
const createReader = (extensionUrl: string) => {
  /** A fact as a schema takes it, or undefined when there is no room for it. */
  const fit = (schema: TSchema, fact: unknown): unknown => {
    const shape = toShape(schema);
    if (shape.$ref !== undefined || admitsValue(schema, fact)) {
      return fact;
    }
    const { items } = shape;
    const [only, ...others] = [fact].flat();
    if (items) {
      const fitted = [only, ...others].map((one) => fit(items, one));
      return fitted.includes(undefined) ? undefined : fitted;
    }
    const written = fitShape(shape, only);
    if (others.length > 0) {
      return undefined;
    }
    // An open type, such as `Extension`, takes what it is given.
    if (!shape.properties || shape.additionalProperties === true || !isObject(written)) {
      return admitsValue(schema, written) ? written : undefined;
    }
    const fields = placeFields(schema, written);
    return Object.keys(fields).some((name) => name !== 'extension')
      ? { ...fields, ...markAbsent(schema, fields) }
      : undefined;
  };

  /** The field that takes a fact, among those no other fact has: one field has each choice. */
  const findPlace = (schema: TSchema, taken: Facts, [name, fact]: readonly [string, unknown]) => {
    const { properties = {} } = toShape(schema);
    const choices = typeChoices.get(schema) ?? [];
    const isFree = (field: string) =>
      [field, ...choices.filter((names) => names.includes(field)).flat()].every((one) => !(one in taken));
    return (properties[name] ? [name] : listChoiceTypes(fact).map((type) => `${name}${type}`))
      .filter((field) => properties[field] && isFree(field))
      .map((field) => [field, fit(properties[field] as TSchema, fact)] as const)
      .find(
        ([field, held]) =>
          held !== undefined && (field === name || !isObject(held) || !('extension' in held)),
      );
  };

  /** The fields so far with one more fact: in its field, or in an extension of its name. */
  const withFact = (schema: TSchema, taken: Facts, [name, fact]: readonly [string, unknown]): Facts => {
    const place = findPlace(schema, taken, [name, fact]);
    if (place) {
      return { ...taken, [place[0]]: place[1] };
    }
    const { items } = toShape(toShape(schema).properties?.[name]);
    const facts = items && Array.isArray(fact) ? fact : [fact];
    // Of a list, what fits stays in it.
    const fitted = items ? facts.map((one) => fit(items, one)) : [];
    const kept = fitted.filter((one) => one !== undefined);
    const left = facts.filter((_, index) => fitted[index] === undefined);
    return {
      ...taken,
      ...(kept.length > 0 ? { [name]: kept } : {}),
      extension: [
        ...((taken.extension as Extension[] | undefined) ?? []),
        ...left.flatMap((one) => createExtensions(extensionUrl, name, one)),
      ],
    };
  };

  /** The facts of an object in the fields of a type. A field that holds one takes the first of a list. */
  const placeFields = (schema: TSchema, { extension, ...facts }: Facts): Facts => {
    const { properties = {} } = toShape(schema);
    const oneByOne = Object.entries(facts).flatMap(([name, fact]) =>
      Array.isArray(fact) && properties[name] && !toShape(properties[name]).items
        ? fact.map((one) => [name, one] as const)
        : [[name, fact] as const],
    );
    let fields: Facts = extension ? { extension } : {};
    for (const fact of oneByOne) {
      fields = withFact(schema, fields, fact);
    }
    return fields;
  };
  return placeFields;
};

/**
 * What a source says, as a FHIR resource. Name each fact as FHIR does, in any shape. What FHIR has no field
 * for is an extension, and a required field nobody said has `data-absent-reason`.
 *
 * @example
 *   readResource(Encounter, { status: 'finished', class: { code: 'AMB' }, room: '12' }, { extensionUrl: 'https://acme.example/fhir/' });
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md#read-what-a-source-says)
 */
export const readResource = <R extends FhirResource>(
  /** The resource, such as `Encounter`. */
  schema: FhirSchema<R>,
  /** What the source says. A date may be one of `Temporal`. */
  facts: Facts,
  options: {
    /**
     * What the name of a field of the source is written after, in the `url` of its extension: an address, or
     * a `urn:`.
     */
    extensionUrl: string;
  },
): KnownResource<R> => {
  const { resourceType: ofType } = toShape(schema).properties ?? {};
  const { const: resourceType } = ofType as unknown as { const: string };
  const said = withoutBlanks(datesAsText({ ...facts, resourceType })) as Facts;
  const fields = createReader(options.extensionUrl)(schema, said);
  return { ...fields, ...markAbsent(schema, fields) } as KnownResource<R>;
};
