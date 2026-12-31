/**
 * The phone numbers of Colombia and of the United States, as people and portals write them. Every number is
 * invented.
 */
import { expect, it } from 'bun:test';

import { PatientSummary, payerMapping } from '../../src/index';
import { readPhone } from '../../src/phone/index';

it.each([
  ['CO', '3001234567', '+573001234567'],
  ['CO', '300 123 45 67', '+573001234567'],
  ['CO', '(601) 234-5678', '+576012345678'],
  ['CO', '573001234567', '+573001234567'],
  ['CO', '+1 212 555 0123', '+12125550123'],
  ['US', '(212) 555-0123', '+12125550123'],
  ['US', '1-212-555-0123', '+12125550123'],
] as const)('%s: reads %s', (country, text, number) => {
  expect(readPhone(country)(text)).toBe(number);
});

it.each(['2345678', '0', 'N/A', '3001234567 - 6012345678', '3001234567 ext 12', '300***4567'])(
  'leaves %s as it is, so that nobody calls another number',
  (text) => {
    expect(readPhone('CO')(text)).toBe(text);
    const patient = payerMapping(PatientSummary, { phone: { title: 'Teléfono', read: readPhone('CO') } });
    expect(patient.read({ Teléfono: text }, {})).toStrictEqual({ customFields: { Teléfono: text } });
  },
);
