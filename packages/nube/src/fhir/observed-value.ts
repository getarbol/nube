/** The result of a test or a measurement, as an `Observation` has it: an amount, a range, a ratio or words. */
import type { Observation } from './r4/observation';
import { quantity, readUnit } from './units';

/** The field of an `Observation` that a result goes in. */
type ObservedValue = Pick<
  Observation,
  'valueBoolean' | 'valueQuantity' | 'valueRange' | 'valueRatio' | 'valueString'
>;

/** How a source writes a result. */
export interface ValueRules {
  /** Its unit, when the source keeps it apart. */
  unit?: string | undefined;
  /** The mark it writes before the decimals. While nobody states it, `1,234` stays as text: it may be either. */
  decimal?: '.' | ',';
}

const COMPARATORS = { '<': '<', '<=': '<=', '≤': '<=', '>': '>', '>=': '>=', '≥': '>=' } as const;

/** Whether what follows a number is a unit, or nothing. */
const isUnit = (rest = ''): boolean => rest === '' || readUnit(rest) !== undefined;

/** How numbers are written, and what each means: with thousands apart only where the decimal mark is stated. */
const numbersWith = (decimal: '.' | ',', thousands?: '.' | ',') => {
  const grouped = thousands ? `\\d{1,3}(?:[${thousands}]\\d{3})+(?:[${decimal}]\\d+)?|` : '';
  const amount = `(${grouped}\\d+(?:[${decimal}]\\d+)?)`;
  return {
    alone: new RegExp(`^(<=|>=|[<>≤≥])?\\s*([+-]?)${amount}(?!\\d)\\s*(.*)$`, 'su'),
    range: new RegExp(`^${amount}\\s*[-–]\\s*${amount}(?!\\d)\\s*(.*)$`, 'su'),
    ratio: new RegExp(`^${amount}\\s*:\\s*${amount}$`, 'u'),
    numberOf: (text: string) => Number(text.replaceAll(thousands ?? ' ', '').replace(decimal, '.')),
  };
};

/**
 * What a source wrote as a result, in the field of an `Observation` that takes it: `95`, `<0.5`, `3-5`, `1:80`, or words such as
 * `Negative`. What is not surely an amount stays as text.
 *
 * @example
 * const glucose: Observation = {
 *   resourceType: 'Observation',
 *   status: 'final',
 *   code: { coding: [Loinc.coding('2345-7')] },
 *   ...readObservedValue('95', { unit: 'mg/dL' }),
 * };
 */
export const readObservedValue = (
  written: string | number | boolean,
  { unit, decimal }: ValueRules = {}
): ObservedValue => {
  if (typeof written === 'boolean') {
    return { valueBoolean: written };
  }
  if (typeof written === 'number') {
    return { valueQuantity: quantity(written, unit) };
  }
  const text = written.trim();
  if (!text) {
    return {};
  }
  const { alone, range, ratio, numberOf } = decimal
    ? numbersWith(decimal, decimal === ',' ? '.' : ',')
    : numbersWith('.');

  const [, low = '', high = '', rangeUnit] = range.exec(text) ?? [];
  if (low && numberOf(low) <= numberOf(high) && isUnit(rangeUnit)) {
    const bound = (amount: string) => quantity(numberOf(amount), rangeUnit || unit);
    return { valueRange: { low: bound(low), high: bound(high) } };
  }
  const [, part, whole = ''] = ratio.exec(text) ?? [];
  if (part) {
    return { valueRatio: { numerator: { value: numberOf(part) }, denominator: { value: numberOf(whole) } } };
  }
  const [, comparator, sign = '', amount, ownUnit] = alone.exec(text) ?? [];
  return amount && isUnit(ownUnit)
    ? {
        valueQuantity: {
          ...quantity(Number(`${sign}${numberOf(amount)}`), ownUnit || unit),
          ...(comparator ? { comparator: COMPARATORS[comparator as keyof typeof COMPARATORS] } : {}),
        },
      }
    : { valueString: text };
};
