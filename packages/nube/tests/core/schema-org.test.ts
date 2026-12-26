/** What the types of `/schema-org` admit. The places and the people are invented. */
import type { TSchema } from 'typebox';
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import { toolInputSchema } from '../../src/core/tools/input';
import { List } from '../../src/index';
import * as schemaOrg from '../../src/schema-org/index';
import { DayOfWeek, Hospital, Model3D, Offer, Place } from '../../src/schema-org/index';

const hospital: Hospital = {
  '@context': 'https://schema.org',
  '@type': 'Hospital',
  name: 'Clínica del Norte',
  telephone: ['+57 601 555 0100', '+57 601 555 0101'],
  address: { '@type': 'PostalAddress', addressLocality: 'Bogotá', addressCountry: 'CO' },
  geo: { '@type': 'GeoCoordinates', latitude: 4.65, longitude: -74.05 },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'https://schema.org/Friday'],
      opens: '07:00',
      closes: '18:00',
    },
  ],
  parentOrganization: { '@type': 'Organization', name: 'Grupo Norte', taxID: '900000000' },
};

describe('a type of schema.org', () => {
  it('takes one value or several, its parts, and the things it refers to', () => {
    expect(Value.Errors(Hospital, hospital)).toStrictEqual([]);
  });

  it.each([
    ['another type', { ...hospital, '@type': 'Place' }],
    ['a field it does not have', { ...hospital, nombre: 'Clínica' }],
    ['a field of another type', { ...hospital, name: 7 }],
    [
      'a part with a field it does not have',
      { ...hospital, address: { '@type': 'PostalAddress', ciudad: 'Bogotá' } },
    ],
    ['a thing that does not say its type', { ...hospital, parentOrganization: { name: 'Grupo Norte' } }],
    [
      'a day that is none',
      {
        ...hospital,
        openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Lunes' },
      },
    ],
  ])('refuses %s', (_, written) => {
    expect(Value.Check(Hospital, written)).toBe(false);
  });

  it('has a name of its own beside a FHIR type, and says what each field is', () => {
    const named = Object.values(schemaOrg) as unknown as (TSchema & {
      $id: string;
      properties?: Record<string, { description?: string }>;
    })[];
    expect(new Set(named.map(({ $id }) => $id)).size).toBe(named.length);
    expect(named.every(({ $id }) => /^SchemaOrg[A-Z0-9]/u.test($id))).toBe(true);
    const undescribed = named.flatMap(({ properties = {} }) =>
      Object.values(properties).filter(({ description }) => !description)
    );
    expect(undescribed).toStrictEqual([]);
    expect(List(Place).$id).toBe('SchemaOrgPlaceList');
    expect(Value.Check(Model3D, { '@type': '3DModel' })).toBe(true);
    expect(Value.Check(DayOfWeek, 'https://schema.org/Monday')).toBe(true);
  });

  it('admits the same by the schema a tool lists', () => {
    const offer: Offer = { '@type': 'Offer', price: 120_000, priceCurrency: 'COP', availability: 'InStock' };
    const listed = toolInputSchema(Offer) as TSchema;
    expect(Value.Check(listed, offer)).toBe(true);
    expect(Value.Check(listed, { ...offer, availability: 'Agotado' })).toBe(false);
  });
});
