/** One way to compare what people and systems write. Every person here is invented. */
import { describe, expect, it } from 'bun:test';

import { comparableText } from '../../src';
import { folded } from '../../src/core/schemas/payer-codes';
import * as schemas from '../../src/schemas';

describe('comparableText', () => {
  it.each([
    ['accents', 'María José Núñez Güell', 'MARIA JOSE NUNEZ GUELL'],
    ['accents that are a character of their own', 'Nu\u0301n\u0303ez', 'NUNEZ'],
    ['punctuation', 'Peña, José-María (hijo).', 'PENA JOSE MARIA HIJO'],
    ['double spaces, tabs and new lines', '  Ana \t María\u00A0\n Rojas ', 'ANA MARIA ROJAS'],
    ['small letters', 'cédula de ciudadanía', 'CEDULA DE CIUDADANIA'],
    ['numbers, which stay', 'Calle 26 # 69-76', 'CALLE 26 69 76'],
    ['punctuation alone', ' -- . ', ''],
    ['nothing', '', ''],
  ])('compares without regard to %s', (_, written, compared) => {
    expect(comparableText(written)).toBe(compared);
    expect(comparableText(compared)).toBe(compared);
  });

  it('keeps the name of a person, which the step for the words of payers would change', () => {
    expect(comparableText('María Fernanda')).toBe('MARIA FERNANDA');
    expect(comparableText('ANULADA')).not.toBe(comparableText('ANULADO'));
    expect(folded('Anulada')).toBe(folded('ANULADO'));
    expect(folded('María Fernanda')).toBe('MARIO FERNANDO');
  });

  it('is in the entry that a browser imports', () => {
    expect(schemas.comparableText).toBe(comparableText);
  });
});
