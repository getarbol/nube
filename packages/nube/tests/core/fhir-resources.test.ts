import { describe, expect, expectTypeOf, it } from 'bun:test';

/**
 * What the resources of `/fhir` admit: what HL7 FHIR R4 says, no more and no less. The people are invented,
 * as those of HL7's own examples are.
 */
import { Type } from 'typebox';
import type { Static, TSchema } from 'typebox';
import { Value } from 'typebox/value';

import { createOpenApi, List, ListQuery, nube, ok, standardErrors } from '../../src';
import { registerOperation } from '../../src/core/application/builder';
import { toolInputSchema } from '../../src/core/tools/input';
import { toolOutputFaults, toolOutputSchema } from '../../src/core/tools/output';
import * as fhir from '../../src/fhir';
import { Bundle, Condition, Diagnosis, Extension, Icd10, Patient, Questionnaire } from '../../src/fhir';
import { RESOURCE_TYPES } from '../../src/fhir/r4/resource-types';
import { checkSchema } from '../../src/schemas';

const FATHERS_NAME = 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName';

/**
 * A patient as Colombia's health record writes one: each family name in an extension of the primitive
 * `family`.
 */
const patient: Patient = {
  resourceType: 'Patient',
  identifier: [{ use: 'official', system: 'https://example.test/cc', value: '1000000001' }],
  name: [
    {
      family: 'Prueba Ejemplo',
      _family: { extension: [{ url: FATHERS_NAME, valueString: 'Prueba' }] },
      given: ['Ana', 'María'],
    },
  ],
  gender: 'female',
  birthDate: '1985-03',
};
const condition: Condition = {
  resourceType: 'Condition',
  subject: { reference: 'Patient/1' },
  code: { coding: [{ system: Icd10.system, code: 'A09.0' }] },
  onsetDateTime: '2026-12-01',
};

/** What is wrong with a value, one line for each fault. */
const listIssues = (schema: TSchema, value: unknown): string[] => {
  const checked = checkSchema(schema, value);
  return checked.success
    ? []
    : checked.error.issues.map(({ path, message }) => `/${path.join('/')} ${message}`);
};

describe('every resource', () => {
  it.each(RESOURCE_TYPES)('%s is exported by its name and says which it is', (name) => {
    const schema = (
      fhir as unknown as Record<string, { $id: string; properties: { resourceType: { const: string } } }>
    )[name];
    expect([schema?.$id, schema?.properties.resourceType.const]).toStrictEqual([name, name]);
  });

  it('has nothing left to describe', () => {
    const undescribed = Object.values(fhir).flatMap((schema) => {
      const { $id, properties = {} } = schema as {
        $id?: string;
        properties?: Record<string, { description?: string }>;
      };
      return Object.entries(properties)
        .filter(([, { description }]) => !description)
        .map(([field]) => `${$id}.${field}`);
    });
    expect(undescribed).toStrictEqual([]);
  });
});

describe('a resource', () => {
  it('is what its type says', () => {
    expect(listIssues(Patient, patient)).toStrictEqual([]);
    expect(listIssues(Condition, condition)).toStrictEqual([]);
    expectTypeOf<Static<typeof Patient>['birthDate']>().toEqualTypeOf<Patient['birthDate']>();
    expectTypeOf<Static<typeof Condition>['subject']>().toEqualTypeOf<fhir.Reference>();
  });

  it.each<[string, TSchema, unknown, RegExp]>([
    ['another resource', Patient, condition, /resourceType/v],
    ['no subject, which a condition needs', Condition, { resourceType: 'Condition' }, /subject/v],
    ['a code that is not of the list', Patient, { ...patient, gender: 'F' }, /^\/gender /v],
    ['a day that does not exist', Patient, { ...patient, birthDate: '1985-13-01' }, /^\/birthDate /v],
    ['a date as Colombia writes it', Patient, { ...patient, birthDate: '21/03/1985' }, /^\/birthDate /v],
    ['an empty list', Patient, { ...patient, name: [] }, /^\/name /v],
    ['an empty text', Patient, { ...patient, name: [{ family: '' }] }, /^\/name\/0\/family /v],
    ['an id with an underscore', Patient, { ...patient, id: 'patient_1' }, /^\/id /v],
    [
      'two values of one choice',
      Condition,
      { ...condition, onsetString: 'ayer' },
      /must have at most one onset\[x\]: onsetDateTime, onsetAge/v,
    ],
    [
      'no value of a choice that needs one',
      fhir.MedicationRequest,
      { resourceType: 'MedicationRequest', status: 'active', intent: 'order', subject: { display: 'Ana' } },
      /must have one medication\[x\]: medicationCodeableConcept, medicationReference/v,
    ],
  ])('refuses %s', (_, schema, written, issue) => {
    expect(listIssues(schema, written).join('\n')).toMatch(issue);
  });

  it.each(['1900-02-29', '2025-02-29', '2026-04-31', '0000-02-29'])(
    'refuses the nonexistent day %s',
    (day) => {
      expect(Value.Check(Patient, { ...patient, birthDate: day })).toBe(false);
      expect(Value.Check(Condition, { ...condition, onsetDateTime: `${day}T12:00:00Z` })).toBe(false);
      expect(Value.Check(Patient, { ...patient, meta: { lastUpdated: `${day}T00:00:00+05:00` } })).toBe(
        false,
      );
    },
  );

  it.each(['0004-02-29', '2000-02-29', '2024-02-29', '2026-04-30', '2026-12-31'])('takes %s', (day) => {
    expect(Value.Check(Patient, { ...patient, birthDate: day })).toBe(true);
    expect(Value.Check(Condition, { ...condition, onsetDateTime: `${day}T12:00:00Z` })).toBe(true);
  });

  it('has no field but those of FHIR, and those `checkSchema` reads leave out', () => {
    const written = { ...patient, documento: '1' };
    expect(Value.Check(Patient, written)).toBe(false);
    expect(checkSchema(Patient, written)).toStrictEqual({ success: true, data: patient });
  });

  it('takes the fields a service picks', () => {
    const Summary = Type.Pick(Patient, ['name', 'birthDate'], { additionalProperties: false });
    expect(listIssues(Summary, { name: patient.name, birthDate: '1985-03' })).toStrictEqual([]);
    expect(listIssues(Summary, { birthDate: 'ayer' })).toHaveLength(1);
  });

  it('holds others of its own kind, checked as deep as they go', () => {
    const group = { linkId: '1', type: 'group' };
    const form = (inner: object) => ({
      resourceType: 'Questionnaire',
      status: 'draft',
      item: [{ ...group, item: [{ ...group, item: [inner] }] }],
    });
    expect(listIssues(Questionnaire, form(group))).toStrictEqual([]);
    expect(listIssues(Questionnaire, form({ type: 'group' })).join('\n')).toMatch(/linkId/v);
  });

  it('holds another resource by its type, and leaves its fields to the schema of that type', () => {
    const bundle = (resource: object) => ({
      resourceType: 'Bundle',
      type: 'collection',
      entry: [{ resource }],
    });
    expect(listIssues(Bundle, bundle(patient))).toStrictEqual([]);
    expect(listIssues(Bundle, bundle({ resourceType: 'Paciente' }))).not.toStrictEqual([]);
  });
});

describe('a concept whose list of codes FHIR closes', () => {
  const VERIFICATION = 'http://terminology.hl7.org/CodeSystem/condition-ver-status';
  const verified = (coding: object) => ({ ...condition, verificationStatus: { coding: [coding] } });

  it.each([
    ['of its system', { system: VERIFICATION, code: 'confirmed' }],
    ['with no system, as Colombia’s examples have it', { code: 'confirmed' }],
  ])('takes a code %s', (_, coding) => {
    expect(listIssues(Condition, verified(coding))).toStrictEqual([]);
  });

  it.each([
    ['that is not of the list', { system: VERIFICATION, code: 'seguro' }],
    ['of another system', { system: Icd10.system, code: 'confirmed' }],
    ['that is missing', { display: 'Confirmed' }],
  ])('refuses a code %s', (_, coding) => {
    expect(listIssues(Condition, verified(coding)).join('\n')).toMatch(
      /^\/verificationStatus must have a code of http.*confirmed/v,
    );
  });
});

describe('an extension', () => {
  const url = 'https://example.test/extension';

  it.each([
    ['a text', { url, valueString: 'Prueba' }],
    ['a day', { url, valueDate: '2026-12-26' }],
    ['a number', { url, valueInteger: 3 }],
    ['a no', { url, valueBoolean: false }],
    ['a coded value', { url, valueCoding: { system: Icd10.system, code: 'A09' } }],
    ['extensions of its own', { url, extension: [{ url: 'one', valueString: '1' }] }],
  ])('holds %s', (_, extension) => {
    expect(listIssues(Extension, extension)).toStrictEqual([]);
  });

  it.each([
    ['nothing', { url }],
    ['no URL', { valueString: 'Prueba' }],
    ['two values', { url, valueString: 'a', valueCode: 'a' }],
    ['a value and extensions', { url, valueString: 'a', extension: [{ url, valueString: 'b' }] }],
    ['a value of another type', { url, valueDate: 'ayer' }],
    ['an impossible day', { url, valueDate: '2025-02-29' }],
    ['a misspelled primitive companion', { url, xvalueString: { id: 'one' } }],
    ['a value of no type', { url, valor: 'a' }],
    ['extensions that hold nothing', { url, extension: [{ url }] }],
  ])('refuses %s', (_, extension) => {
    expect(listIssues(Extension, extension)).not.toStrictEqual([]);
  });
});

describe('a diagnosis', () => {
  it('is the code of a condition', () => {
    const code: Diagnosis = { coding: [{ system: Icd10.system, code: 'A09.0' }], text: 'Diarrea aguda' };
    const diagnosed: Condition = { ...condition, code };
    expect(listIssues(Diagnosis, code)).toStrictEqual([]);
    expect(listIssues(Condition, diagnosed)).toStrictEqual([]);
  });
});

describe('an application that answers resources', () => {
  const app = nube<Record<string, string>>({
    name: 'charts',
    namespace: 'charts',
    title: 'Charts',
    version: '1',
    origin: 'https://charts.example.test',
    tokens: { audience: 'https://charts.example.test/mcp' },
    errors: standardErrors,
  });

  it('publishes each type once, by the name FHIR gives it', () => {
    const built = registerOperation(
      app,
      'listPatients',
      {
        scope: 'charts:patients:read',
        title: 'List patients',
        description: 'List the patients.',
        effect: 'read',
        input: ListQuery(Type.String()),
        output: List(Patient),
        http: { method: 'GET', path: '/v1/patients' },
        openapi: true,
      },
      async () => ok({ object: 'list' as const, data: [patient], hasMore: false }),
    ).build();
    const document = createOpenApi(built) as { components: { schemas: Record<string, unknown> } };
    expect(Object.keys(document.components.schemas)).toEqual(
      expect.arrayContaining(['Extension', 'HumanName', 'Identifier', 'Patient', 'PatientList', 'Reference']),
    );
    expect(JSON.stringify(document.components.schemas.PatientList)).toContain('#/components/schemas/Patient');
  });

  it('gives an agent’s tool a resource, each type written once', () => {
    const input = toolInputSchema(Patient);
    expect(Object.keys(input.$defs as object)).toEqual(expect.arrayContaining(['HumanName', 'Identifier']));
    expect(toolOutputFaults(toolOutputSchema(Patient), input)).toStrictEqual([]);
    // The entries of a bundle are a collection, which a tool answers by pages.
    expect(toolOutputFaults(toolOutputSchema(Bundle), input)).not.toStrictEqual([]);
  });

  it('admits the same values by the schema a tool lists', () => {
    const listed = toolInputSchema(Patient) as TSchema;
    expect(Value.Check(listed, patient)).toBe(true);
    expect(Value.Check(listed, { ...patient, name: [{ familia: 'Prueba' }] })).toBe(false);
  });
});
