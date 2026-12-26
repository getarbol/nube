# Publish everything else

`@arbol-ai/nube/schema-org` is the vocabulary of [schema.org](https://schema.org/docs/full.html) as schemas: a `Place`, a `Hospital`, an
`Organization`, a `Person`, an `Event`, an `Offer` and more than seven hundred others, each a schema and a TypeScript type of the same name. Search
engines and other systems read it, so a page can publish what your API answers. Health data has its own standard: see
[Publish health data](fhir.md).

```ts
import { Hospital } from '@arbol-ai/nube/schema-org';

const site: Hospital = {
  '@type': 'Hospital',
  name: 'Clínica del Norte',
  telephone: ['+57 601 555 0100', '+57 601 555 0101'],
  address: { '@type': 'PostalAddress', addressLocality: 'Bogotá', addressCountry: 'CO' },
  geo: { '@type': 'GeoCoordinates', latitude: 4.65, longitude: -74.05 },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Friday'],
      opens: '07:00',
      closes: '18:00',
    },
  ],
  parentOrganization: { '@type': 'Organization', name: 'Grupo Norte' },
};
```

`@type` says what it is. Every other field is optional and takes one value or a list, because schema.org limits none.

## Take the fields you need

A type has all the fields schema.org gives it, more than a hundred for a `Hospital`. For the input of an operation or a tool, pick yours and say which it
never lacks:

```ts
import { t } from '@arbol-ai/nube';
import { Hospital, PostalAddress } from '@arbol-ai/nube/schema-org';

export const Site = t.Object(
  {
    ...t.Pick(Hospital, ['@type', 'geo', 'openingHoursSpecification']).properties,
    name: t.String({ minLength: 1, description: 'The name patients know it by.' }),
    address: PostalAddress,
  },
  { $id: 'Site', additionalProperties: false }
);
```

## What it checks

| A field that holds                                                  | Is checked as                                                                        |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| A text, a number, a date                                            | That. A number written as a text is refused where schema.org asks for a number alone |
| A value of a list, such as `dayOfWeek`                              | One of them, `Monday` or `https://schema.org/Monday`                                 |
| A part, such as an address, coordinates, hours, a price or a rating | Its own schema, with all its fields                                                  |
| A thing of its own, such as the organization a place is of          | An object that says its `@type`. Check it with the schema of that type for the rest  |

A few parts hold each other, such as a `QuantitativeValue` inside a `PropertyValue`: there the inner one is checked as a thing of its own.

In OpenAPI each type is named `SchemaOrgPlace`, `SchemaOrgPerson` and so on, since FHIR has an `Organization` and a `Person` too. `3DModel` is `Model3D` in
code, and `3DModel` in its `@type`.

## Where it comes from

`scripts/generate-schema-org.ts` writes it from version 30.1 of the vocabulary, whose names and structure it takes. Schema.org publishes its
texts under [CC BY-SA 3.0](https://schema.org/docs/terms.html), so Nube copies none: each field links to its page. Left out are the terms schema.org has
replaced, and those of health, but for places and organizations such as a clinic.
