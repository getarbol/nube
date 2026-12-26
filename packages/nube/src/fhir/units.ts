/** The units of a `Quantity`: those of UCUM, the standard FHIR uses, and any other in its own words. */
import { UCUM } from './code-systems';
import type { Quantity } from './r4/datatypes';

/** Each unit by its class and its code of UCUM, with the other ways people write it. */
const UNITS = {
  mass: {
    kg: 'kgs|kilo|kilos|kilogramo|kilogramos|kilogram|kilograms',
    g: 'gramo|gramos|gram|grams',
    mg: 'mgs|miligramo|miligramos|milligram|milligrams',
    ug: 'µg|mcg|microgramo|microgramos|microgram|micrograms',
    ng: 'nanogramo|nanogramos|nanogram|nanograms',
    pg: 'picogramo|picogramos|picogram|picograms',
    '[lb_av]': 'lb|lbs|libra|libras|pound|pounds',
    '[oz_av]': 'oz|onza|onzas|ounce|ounces',
  },
  length: {
    m: 'mt|mts|metro|metros|meter|meters',
    cm: 'cms|centímetro|centímetros|centimeter|centimeters',
    mm: 'milímetro|milímetros|millimeter|millimeters',
    um: 'µm|micra|micras|micron|microns',
    '[in_i]': 'in|pulgada|pulgadas|inch|inches',
    '[ft_i]': 'ft|pie|pies|foot|feet',
  },
  area: { m2: 'mt2', cm2: 'cms2', '{1.73_m2}': '1.73m2|1,73m2' },
  volume: {
    L: 'lt|lts|litro|litros|liter|liters',
    dL: 'decilitro|decilitros|deciliter|deciliters',
    mL: 'cc|cm3|mililitro|mililitros|milliliter|milliliters',
    uL: 'µl|mcl|microlitro|microlitros|microliter|microliters',
    mm3: '',
    fL: 'femtolitro|femtolitros|femtoliter|femtoliters',
  },
  substance: {
    mol: 'moles',
    mmol: 'milimol|milimoles|millimole|millimoles',
    umol: 'µmol|mcmol|micromol|micromoles',
    nmol: 'nanomol|nanomoles',
    pmol: 'picomol|picomoles',
    meq: 'miliequivalente|miliequivalentes|milliequivalent|milliequivalents',
    mosm: 'miliosmol|miliosmoles',
  },
  activity: {
    U: 'unidad enzimática|enzyme unit|enzyme units',
    mU: '',
    '[IU]': 'ui|iu|unidad internacional|unidades internacionales|international unit|international units',
    'm[IU]': 'mui|miu',
    'u[IU]': 'µui|uui|µiu|uiu|mcui|mciu',
    'k[IU]': 'kui|kiu',
  },
  time: {
    a: 'año|años|year|years|yr|yrs',
    mo: 'mes|meses|month|months',
    wk: 'semana|semanas|week|weeks',
    d: 'día|días|day|days',
    h: 'hr|hrs|hora|horas|hour|hours',
    min: 'minuto|minutos|minute|minutes',
    s: 'seg|segundo|segundos|sec|second|seconds',
    ms: 'milisegundo|milisegundos|millisecond|milliseconds',
  },
  temperature: { Cel: '°c|ºc|c|celsius|grados centígrados', '[degF]': '°f|ºf|f|fahrenheit' },
  // After the temperatures: `cel` is a cell, and only `Cel` a degree.
  count: {
    '{cells}': 'cel|cells|células',
    '{copies}': 'copias|copies',
    '[CFU]': 'ufc|cfu',
    '10*3': '10^3|103|x103|x10^3|x10*3|x10e3|10e3|miles',
    '10*6': '10^6|106|x106|x10^6|x10*6|x10e6|10e6|millones',
    '10*9': '10^9|109|x109|x10^9|x10*9|x10e9|10e9',
    '10*12': '10^12|1012|x1012|x10^12|x10*12|x10e12|10e12',
    '[HPF]': 'hpf|campo|campo de alto poder|high power field',
    '[LPF]': 'lpf|campo de bajo poder|low power field',
  },
  pressure: { 'mm[Hg]': 'mmhg', 'cm[H2O]': 'cmh2o', kPa: '' },
  energy: { kcal: 'kilocaloría|kilocalorías|kilocalorie|kilocalories', kJ: '' },
  fraction: { '%': 'por ciento|percent' },
  optics: { '[diop]': 'dioptría|dioptrías|diopter|diopters' },
} as const;

/** Those written as one that no rule joins from its parts. */
const WHOLE = {
  'g/dL': 'g%|gr/dl|gr%',
  'mg/dL': 'mg%',
  '10*3/uL': 'k/ul',
  '10*6/uL': 'm/ul',
  '/min': 'bpm|rpm|latidos por minuto|respiraciones por minuto',
  '/[HPF]': 'xcampo|por campo',
  '/mm3': 'xmm3|por mm3',
} as const;

type UnitsOf<Classes> = { [Class in keyof Classes]: keyof Classes[Class] & string }[keyof Classes];
/** A unit of UCUM that stands alone, such as `mg` or `mm[Hg]`. Two or more join with `/`: `mg/dL`. */
export type Unit = UnitsOf<typeof UNITS>;

/** A unit as it is compared: `µg`, `μg` and `ΜG` are one. */
const folded = (written: string): string =>
  written.normalize('NFKD').replaceAll(/\p{M}/gu, '').toLowerCase().replaceAll(/\s+/gu, '');

/** The code of each way of writing a unit. */
const byName = (units: Readonly<Record<string, string>>): [string, string][] =>
  Object.entries(units).flatMap(([code, others]) =>
    [code, ...others.split('|')].filter(Boolean).map((name): [string, string] => [folded(name), code])
  );

let known: { codes: ReadonlySet<string>; names: ReadonlyMap<string, string> } | undefined;
/** Every unit of the tables, made when a unit is first read. */
const knownUnits = () => {
  const alone = Object.assign({}, ...Object.values(UNITS)) as Record<string, string>;
  known ??= {
    codes: new Set(Object.keys(alone)),
    names: new Map([...byName(alone), ...byName(WHOLE)]),
  };
  return known;
};

/** Units whose capital `M` may stand for a million: `MUI` is a million to some and a thousandth to others. */
const MILLI: ReadonlySet<string | undefined> = new Set(['m', 'mU', 'm[IU]']);

/** The code of a unit with no `/`, with the note UCUM allows after it, as in `g{creatinine}`. */
const codeOfPart = (written: string): string | undefined => {
  const { codes, names } = knownUnits();
  const part = written.trim();
  if (codes.has(part)) {
    return part;
  }
  const [, unit = '', note] = /^([^{}]*)(\{[\u0021-\u007A]+\})$/u.exec(part) ?? [];
  if (note) {
    const base = unit && codeOfPart(unit);
    return base === undefined ? undefined : `${base}${note}`;
  }
  const code = names.get(folded(part));
  return part.startsWith('M') && MILLI.has(code) ? undefined : code;
};

/** The code of UCUM for a unit as people write it: `readUnit('MG/DL')` is `mg/dL`. Undefined when Nube knows none like it. */
export const readUnit = (written: string): string | undefined => {
  const whole = knownUnits().names.get(folded(written));
  if (whole?.includes('/')) {
    return whole;
  }
  const [first = '', ...below] = written.split('/');
  const parts = [first.trim() || below.length === 0 ? codeOfPart(first) : '', ...below.map(codeOfPart)];
  return parts.includes(undefined) ? undefined : parts.join('/');
};

/**
 * An amount as FHIR writes it. A unit of UCUM takes its code, `quantity(95, 'mg/dL')`; any other stays in its own words with no code,
 * `quantity(2, 'tablets')`, which says that nobody can compare it with another.
 */
export const quantity = (amount: number, unit?: Unit | (string & Record<never, never>)): Quantity => {
  const code = unit && readUnit(unit);
  return { value: amount, ...(unit ? { unit } : {}), ...(code ? { system: UCUM, code } : {}) };
};
