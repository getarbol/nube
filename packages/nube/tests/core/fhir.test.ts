/**
 * What `/fhir` admits: codes written as WHO and Colombia write them, and a diagnosis in one classification or in both, in
 * the shape a FHIR `Condition` takes. The codes are public ones, of nobody's record.
 */
import { Value } from 'typebox/value';
import { describe, expect, it } from 'vite-plus/test';

import { createOpenApi, nube, ok, standardErrors, t } from '../../src';
import { registerOperation } from '../../src/core/application/builder';
import {
  CodeableConcept,
  Coding,
  Diagnosis,
  ICD_10,
  ICD_10_CM,
  ICD_11,
  Icd10CmCode,
  Icd10CmCoding,
  Icd10Code,
  Icd10Coding,
  Icd11Code,
  Icd11Coding,
} from '../../src/fhir';
import { checkSchema } from '../../src/schemas';

const GASTROENTERITIS = { system: ICD_10, code: 'A09.0', display: 'Gastroenteritis' } as const;
const DIABETES = { system: ICD_10_CM, code: 'E11.9' } as const;
const COLI_ENTERITIS = { system: ICD_11, code: '1A03.0' } as const;

describe('an ICD-10 code', () => {
  it.each(['A09', 'A09.0', 'A090', 'I10X', 'U07.1', 'S02.00'])('admits %s', (code) => {
    expect(Value.Check(Icd10Code, code)).toBe(true);
  });

  it.each(['', 'a09', 'A9', 'A09.', '1A03.0', 'A09.000', 'I10.X', ' A09', 'A09\n'])('refuses %j', (code) => {
    expect(Value.Check(Icd10Code, code)).toBe(false);
  });
});

describe('an ICD-10-CM code', () => {
  it.each(['P09', 'E11.9', 'S52.501A', 'C4A.0', 'W00.1XXA', 'U07.1'])('admits %s', (code) => {
    expect(Value.Check(Icd10CmCode, code)).toBe(true);
  });

  it.each(['', 'e11.9', 'E119', 'E11.', 'EE1.9', 'S52.501AB', '1A03.0', 'E11.9\n'])('refuses %j', (code) => {
    expect(Value.Check(Icd10CmCode, code)).toBe(false);
  });
});

describe('an ICD-11 code', () => {
  it.each(['1A00', '1A03.0', 'CA20.1Z', 'ME24.90', '9B71.0Z', 'BA41.0'])('admits %s', (code) => {
    expect(Value.Check(Icd11Code, code)).toBe(true);
  });

  it.each([
    'DA63.Z/ME24.90',
    '1C41&XN6P4/1G40',
    'BA41.0&XA7RE3&XA7NQ7',
    '4B00.01/PL00&XM8UG6/PL13.2',
    'DD51&XK8G/ME24.2&XT5R',
  ])('admits %s, one condition by several', (code) => {
    expect(Value.Check(Icd11Code, code)).toBe(true);
  });

  it.each([
    ['', 'nothing'],
    ['1a03.0', 'lowercase'],
    ['A09.0', 'a code of ICD-10'],
    ['1A03.', 'a point with nothing after it'],
    ['1O03', 'the letter O, which reads as 0'],
    ['0A03', 'a chapter 0'],
    ['1AA3', 'a letter where the number goes'],
    ['XN6P4', 'an extension alone'],
    ['XN6P4&1C41', 'an extension before its code'],
    ['1C41/XN6P4', 'an extension joined as a code'],
    ['1C41 & XN6P4', 'spaces'],
    ['1C41/', 'an open end'],
    [`1C41${'/1C41'.repeat(60)}`, 'more than 256 characters'],
  ])('refuses %j: %s', (code) => {
    expect(Value.Check(Icd11Code, code)).toBe(false);
  });
});

describe('a diagnosis', () => {
  it.each([
    ['ICD-10 alone', [GASTROENTERITIS]],
    ['ICD-11 alone', [COLI_ENTERITIS]],
    ['ICD-10-CM alone', [DIABETES]],
    ['both', [GASTROENTERITIS, COLI_ENTERITIS]],
    ['one of each', [DIABETES, GASTROENTERITIS, COLI_ENTERITIS]],
    ['both, in the other order', [COLI_ENTERITIS, GASTROENTERITIS]],
    ['Colombia’s edition of ICD-10', [{ system: ICD_10, version: 'CO', code: 'A090', userSelected: true }]],
  ])('takes %s', (_, coding) => {
    expect(Value.Check(Diagnosis, { coding, text: 'Diarrea aguda' })).toBe(true);
  });

  const issuesOf = (value: unknown) => {
    const checked = checkSchema(Diagnosis, value);
    return checked.success
      ? []
      : checked.error.issues.map(({ path, message }) => `/${path.join('/')} ${message}`);
  };

  it.each([
    ['no code', [], '/coding must not have fewer than 1 items'],
    [
      'two of ICD-10',
      [GASTROENTERITIS, { system: ICD_10, code: 'I10X' }],
      '/coding must have one code of each classification at most',
    ],
    [
      'two of ICD-10-CM',
      [DIABETES, { system: ICD_10_CM, code: 'I10' }],
      '/coding must have one code of each classification at most',
    ],
    [
      'two of ICD-11',
      [COLI_ENTERITIS, { system: ICD_11, code: 'DA63.Z' }],
      '/coding must have one code of each classification at most',
    ],
  ])('refuses %s', (_, coding, issue) => {
    expect(issuesOf({ coding })).toStrictEqual([issue]);
  });

  it('names the code that is written wrong, by the classification it says it is of', () => {
    expect(issuesOf({ coding: [{ system: ICD_10, code: '1A03.0' }] })).toStrictEqual([
      expect.stringMatching(/^\/coding\/0\/code must match pattern/u),
    ]);
    expect(issuesOf({ coding: [{ system: ICD_10_CM, code: 'E119' }] })).toStrictEqual([
      expect.stringMatching(/^\/coding\/0\/code must match pattern/u),
    ]);
    expect(issuesOf({ coding: [GASTROENTERITIS, { system: ICD_11, code: 'A09.0' }] })).toStrictEqual([
      expect.stringMatching(/^\/coding\/1\/code must match pattern/u),
    ]);
  });

  it('is a CodeableConcept, and each of its codes a Coding', () => {
    const diagnosis: Diagnosis = {
      coding: [GASTROENTERITIS, COLI_ENTERITIS],
      text: 'Diarrea aguda',
    };
    const concept: CodeableConcept = diagnosis;
    expect(Value.Check(CodeableConcept, concept)).toBe(true);
    expect(diagnosis.coding.every((coding) => Value.Check(Coding, coding))).toBe(true);
  });
});

describe('an operation that publishes a diagnosis', () => {
  it('has nothing left to describe', () => {
    for (const schema of [Diagnosis, Icd10Coding, Icd10CmCoding, Icd11Coding]) {
      const fields: { description?: string }[] = [schema, ...Object.values(schema.properties)];
      expect(fields.filter(({ description }) => !description)).toStrictEqual([]);
    }
  });

  it('passes the build’s checks and names each schema once', () => {
    const app = registerOperation(
      nube<Record<string, string>>({
        name: 'charts',
        namespace: 'charts',
        title: 'Charts',
        version: '1',
        origin: 'https://charts.example.test',
        tokens: { audience: 'https://charts.example.test/mcp' },
        errors: standardErrors,
      }),
      'addCondition',
      {
        scope: 'charts:conditions:write',
        title: 'Add a condition',
        description: 'Add a condition to a chart.',
        effect: 'write',
        input: t.Object({ diagnosis: Diagnosis }, { additionalProperties: false }),
        output: t.Object(
          { diagnosis: Diagnosis, reason: CodeableConcept },
          { $id: 'ChartCondition', additionalProperties: false }
        ),
        http: { method: 'POST', path: '/v1/conditions' },
        openapi: true,
      },
      async () => ok({ diagnosis: { coding: [GASTROENTERITIS] }, reason: { text: 'Fiebre' } })
    ).build();
    const { components } = createOpenApi(app) as {
      components: { schemas: Record<string, unknown> };
    };
    expect(Object.keys(components.schemas)).toEqual(
      expect.arrayContaining([
        'CodeableConcept',
        'Coding',
        'ChartCondition',
        'Diagnosis',
        'Icd10CmCoding',
        'Icd10Coding',
        'Icd11Coding',
      ])
    );
  });
});
