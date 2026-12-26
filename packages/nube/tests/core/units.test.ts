/** Units, amounts and codes as sources write them, and as FHIR takes them. */
import { describe, expect, it } from 'vite-plus/test';

import { admitsValue } from '../../src/core/schemas/typebox';
import {
  Cups,
  Cvx,
  defineCodeSystem,
  Icd10,
  Loinc,
  Observation,
  quantity,
  readObservedValue,
  readUnit,
  SnomedCt,
  UCUM,
} from '../../src/fhir';

describe('readUnit', () => {
  it.each([
    ['mg/dL', 'mg/dL'],
    ['MG/DL', 'mg/dL'],
    ['mcg/ml', 'ug/mL'],
    ['µg/mL', 'ug/mL'],
    ['gr/dL', 'g/dL'],
    ['UI/L', '[IU]/L'],
    ['mUI/L', 'm[IU]/L'],
    ['mm Hg', 'mm[Hg]'],
    ['ºC', 'Cel'],
    ['kg/m²', 'kg/m2'],
    ['mL/min/1.73 m²', 'mL/min/{1.73_m2}'],
    ['x10^3/uL', '10*3/uL'],
    ['10³/µL', '10*3/uL'],
    ['K/uL', '10*3/uL'],
    ['cel/mm3', '{cells}/mm3'],
    ['mg/kg/día', 'mg/kg/d'],
    ['xCampo', '/[HPF]'],
    ['lbs', '[lb_av]'],
    ['mg/g{creat}', 'mg/g{creat}'],
  ])('reads %s as %s', (written, code) => {
    expect(readUnit(written)).toBe(code);
  });

  it.each(['tablets', 'MUI/L', 'gr', 'lpm', '', '/', 'constructor', 'mg/tablet'])(
    'does not guess what %j is',
    (written) => {
      expect(readUnit(written)).toBeUndefined();
    }
  );
});

describe('quantity', () => {
  it('has the code of a unit of UCUM, and any other in its own words', () => {
    expect(quantity(36.5, '°C')).toStrictEqual({ value: 36.5, unit: '°C', system: UCUM, code: 'Cel' });
    expect(quantity(2, 'tablets')).toStrictEqual({ value: 2, unit: 'tablets' });
    expect(quantity(3)).toStrictEqual({ value: 3 });
  });
});

describe('readObservedValue', () => {
  const glucose = { unit: 'mg/dL' };
  const amount = (measured: number, unit?: string) => ({ valueQuantity: quantity(measured, unit) });
  it.each([
    [95, glucose, amount(95, 'mg/dL')],
    ['95', glucose, amount(95, 'mg/dL')],
    ['95 mg/dL', {}, amount(95, 'mg/dL')],
    ['-2.5', {}, amount(-2.5)],
    ['<0.5', glucose, { valueQuantity: { ...quantity(0.5, 'mg/dL'), comparator: '<' } }],
    ['≥ 90', glucose, { valueQuantity: { ...quantity(90, 'mg/dL'), comparator: '>=' } }],
    ['0,5', { decimal: ',' }, amount(0.5)],
    ['1.234,5', { decimal: ',' }, amount(1234.5)],
    ['1,234', { decimal: '.' }, amount(1234)],
    ['3-5 /campo', {}, { valueRange: { low: quantity(3, '/campo'), high: quantity(5, '/campo') } }],
    ['1:80', {}, { valueRatio: { numerator: { value: 1 }, denominator: { value: 80 } } }],
    [true, {}, { valueBoolean: true }],
    [' Negative ', {}, { valueString: 'Negative' }],
    ['', {}, {}],
  ] as const)('reads %j with %j', (written, rules, expected) => {
    const observed = readObservedValue(written, rules);
    expect(observed).toStrictEqual(expected);
    const observation = {
      resourceType: 'Observation',
      status: 'final',
      code: { coding: [Loinc.coding('2345-7')] },
    };
    expect(admitsValue(Observation, { ...observation, ...observed })).toBe(true);
  });

  it.each(['0,5', '1,234', '120/80', '12-05-2026', '2026-12-05', '1+', '10^5', '5 tablets'])(
    'keeps %j as text: it may be something else',
    (written) => {
      expect(readObservedValue(written)).toStrictEqual({ valueString: written });
    }
  );
  it('reads no point as a decimal where the source writes a comma', () => {
    expect(readObservedValue('1.2', { decimal: ',' })).toStrictEqual({ valueString: '1.2' });
  });
});

describe('a code system', () => {
  it('reads a code written as text or as a number', () => {
    expect(Cups.read(890_201)).toBe('890201');
    expect(Icd10.read(' a09.0 ')).toBe('A09.0');
    expect(Cvx.read('08')).toBe('08');
  });
  it('reads no code that has lost digits, nor one of another system', () => {
    expect(Cvx.read(8)).toBeUndefined();
    expect(SnomedCt.read(Number('900000000000207008'))).toBeUndefined();
    expect(Cups.read('CE-01')).toBeUndefined();
  });
  it('writes a code as FHIR does', () => {
    expect(Loinc.coding('2345-7', 'Glucose')).toStrictEqual({
      system: 'http://loinc.org',
      code: '2345-7',
      display: 'Glucose',
    });
  });
  it('is one of your own too', () => {
    const LabTest = defineCodeSystem({
      $id: 'LabTest',
      name: 'the tests of the laboratory',
      system: 'https://acme.example/codes/tests',
      pattern: '^[a-z]{3}[0-9]{2}$',
      examples: ['glu01'],
    });
    expect(LabTest.read('glu01')).toBe('glu01');
    expect(LabTest.Coding).toMatchObject({ $id: 'LabTestCoding' });
    expect(admitsValue(LabTest.Coding, LabTest.coding('glu01'))).toBe(true);
    expect(admitsValue(LabTest.Coding, LabTest.coding('GLU01'))).toBe(false);
  });
});
