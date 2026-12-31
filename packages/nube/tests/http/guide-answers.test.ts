import { describe, expect, it } from 'bun:test';

/** A service that answers what a guide asks for, as whoever calls it sees it. */
import { validate } from '@scalar/openapi-parser';
import { Value } from 'typebox/value';

import { createOpenApi, defineErrors, defineHandler, List, nube, sliceList, Type } from '../../src';
import { bindRoute } from '../../src/bind';
import { Bundle } from '../../src/fhir';
import { AmbulatoryRDA, PatientRDA } from '../../src/fhir/guides/colombia';
import { SummaryIPS } from '../../src/fhir/guides/international';
import { UsCorePatient } from '../../src/fhir/guides/united-states';
import { createTestHandler } from '../../src/testing';
import { PATIENT, patient, summary, visit } from '../core/guides/record';

const open = { openapi: true, permissions: false } as const;
const { allergies: _allergies, ...rest } = visit;
/** A visit whose note has no PDF yet. */
const unsigned: AmbulatoryRDA = { ...visit, addendumDocuments: [] };
const { birthDate: _birthDate, ...unborn } = patient;

const serviceOf = (
  path: string,
  handler: ReturnType<typeof defineHandler>,
  method: 'GET' | 'POST' = 'GET',
) => {
  const base = nube({
    name: 'visits',
    namespace: 'visits',
    title: 'Visits',
    version: '1',
    origin: 'https://visits.example.test',
    tokens: {},
    errors: defineErrors({}),
  });
  return base.mount(bindRoute(base, handler, { method, path: '/v1/answer', name: path })).build();
};
const ask = async (handler: unknown, body?: unknown) => {
  const app = serviceOf('getAnswer', handler as never, body === undefined ? 'GET' : 'POST');
  const dispatch = createTestHandler(app, {
    verify: async () =>
      await Promise.resolve({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app' }),
  });
  const response = await dispatch(
    new Request('https://visits.example.test/v1/answer', {
      method: body === undefined ? 'GET' : 'POST',
      headers: { authorization: 'Bearer token', 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
    {},
  );
  return { status: response.status, body: (await response.json()) as Record<string, never> };
};

describe('a route whose output is a guide', () => {
  const one = (said: AmbulatoryRDA) =>
    defineHandler({ ...open, description: 'Read a visit.', output: AmbulatoryRDA, handler: () => said });

  it('answers the document', async () => {
    const { status, body } = await ask(one(visit));
    expect(status).toBe(200);
    expect(body).toStrictEqual(structuredClone(Value.Encode(AmbulatoryRDA, visit)) as never);
  });

  it('says each field that is missing, where the visit has it', async () => {
    const { status, body } = await ask(one({ ...unsigned, patient: unborn }));
    expect(status).toBe(409);
    expect(body).toMatchObject({
      code: 'RECORD_INCOMPLETE',
      errors: [
        { pointer: '/addendumDocuments', code: 'MISSING', detail: 'must have at least one' },
        { pointer: '/patient/birthDate', code: 'MISSING', detail: 'must be present' },
      ],
    });
  });

  it('answers two documents, a list and a patient of another country', async () => {
    const both = await ask(
      defineHandler({
        ...open,
        description: 'Read a visit.',
        output: { consultation: AmbulatoryRDA, summary: SummaryIPS },
        handler: () => ({ consultation: unsigned, summary }),
      }),
    );
    expect(both.status).toBe(409);
    expect(both.body).toMatchObject({
      errors: [{ pointer: '/consultation/addendumDocuments', code: 'MISSING' }],
    });

    const list = await ask(
      defineHandler({
        ...open,
        description: 'List the patients.',
        output: List(UsCorePatient),
        handler: () => sliceList([{ ...patient, id: PATIENT }], { limit: 10 }),
      }),
    );
    expect(list.status).toBe(200);
    expect(list.body).toMatchObject({
      data: [
        {
          resourceType: 'Patient',
          meta: { profile: ['http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient'] },
        },
      ],
    });
  });

  it('is asked by TypeScript for what the guide asks for', () => {
    defineHandler({
      ...open,
      description: 'Read a visit.',
      output: AmbulatoryRDA,
      // @ts-expect-error -- `allergies` is missing.
      handler: () => rest,
    });
    expect(rest).not.toHaveProperty('allergies');
  });
});

it('refuses a guide in the input of a route, as it only says how a record goes out', () => {
  const take = defineHandler({
    ...open,
    description: 'Take a visit.',
    input: { document: AmbulatoryRDA },
    output: { id: Type.String() },
    handler: ({ input: { document } }) => ({ id: document.id }),
  });
  expect(() => serviceOf('takeVisit', take as never, 'POST')).toThrow('its input holds a guide');
});

describe('the document of an API with guides', () => {
  const specOf = (output: unknown) =>
    createOpenApi(
      serviceOf(
        'getAnswer',
        defineHandler({
          ...open,
          description: 'Read a visit.',
          output: output as never,
          handler: () => visit as never,
        }) as never,
      ),
    );

  const schemasOf = (spec: object): Record<string, unknown> =>
    (spec as { components: { schemas: Record<string, unknown> } }).components.schemas;

  it('has the schemas that FHIR has, and none of a guide', async () => {
    const plain = schemasOf(specOf(Bundle));
    const guided = specOf({ consultation: AmbulatoryRDA, summary: SummaryIPS });
    const { RecordIncompleteProblem, ...schemas } = schemasOf(guided);
    expect(RecordIncompleteProblem).toBeDefined();
    const { Bundle: bundle } = schemas;
    expect(bundle).toStrictEqual(plain.Bundle);
    // The route's own answer, with its two fields, is the only one that is not of FHIR.
    const names = Object.keys(schemas).filter((name) => !(name in plain));
    expect(names).toStrictEqual(['GetAnswerResult']);
    const { valid } = await validate(structuredClone(guided) as never);
    expect(valid).toBe(true);
  });

  it('says that a record may lack something, only where a guide writes it', () => {
    expect(JSON.stringify(specOf(AmbulatoryRDA))).toContain('RECORD_INCOMPLETE');
    expect(JSON.stringify(specOf({ patients: Type.Array(PatientRDA) }))).toContain('RECORD_INCOMPLETE');
    expect(JSON.stringify(specOf(Bundle))).not.toContain('RECORD_INCOMPLETE');
  });
});
