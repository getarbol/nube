/** A service with health data, as an application meets it: one resource, a list, a diagnosis it takes and what an insurer answered. */
import { validate } from '@scalar/openapi-parser';
import { expect, it } from 'vite-plus/test';

import {
  createHttpHandler,
  createOpenApi,
  defineErrors,
  defineHandler,
  List,
  ListQuery,
  Lookup,
  nube,
  t,
} from '../../src';
import { bindRoute } from '../../src/bind';
import {
  Authorization,
  authorization,
  ColombianDocument,
  colombianIdentifier,
  colombianInsurer,
  Condition,
  Diagnosis,
  Patient,
} from '../../src/fhir';
import { Hospital } from '../../src/schema-org';
import { defineId } from '../../src/schemas';
import { createTestHandler } from '../../src/testing';

const PatientId = defineId('patient');
const id = '01893726-5bcd-7c4e-9f3b-2d1e0a9b8c7d';
const ana: Patient = {
  resourceType: 'Patient',
  id,
  identifier: [colombianIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [{ given: ['Ana'], family: 'Rojas' }],
};

const base = nube({
  name: 'charts',
  namespace: 'charts',
  title: 'Charts',
  version: '1',
  origin: 'https://charts.example.test',
  tokens: {},
  errors: defineErrors({}),
});
const open = { openapi: true, permissions: false } as const;
const application = base
  .mount(
    bindRoute(
      base,
      defineHandler({
        ...open,
        description: 'Get a patient.',
        input: { patientId: PatientId.schema },
        output: Patient,
        handler: ({ input }) => ({ ...ana, id: PatientId.toUuid(input.patientId) }),
      }),
      { method: 'GET', path: '/v1/patients/{patientId}', name: 'getPatient' }
    ),
    bindRoute(
      base,
      defineHandler({
        ...open,
        description: 'List the patients.',
        input: ListQuery(PatientId),
        output: List(Patient),
        handler: () => ({ object: 'list' as const, data: [ana], hasMore: false }),
      }),
      { method: 'GET', path: '/v1/patients', name: 'listPatients' }
    ),
    bindRoute(
      base,
      defineHandler({
        ...open,
        description: 'Add a condition.',
        input: { diagnosis: Diagnosis },
        output: Condition,
        handler: ({ input }) => ({
          resourceType: 'Condition' as const,
          code: input.diagnosis,
          subject: { reference: `Patient/${id}` },
        }),
      }),
      { method: 'POST', path: '/v1/conditions', name: 'addCondition' }
    ),
    bindRoute(
      base,
      defineHandler({
        ...open,
        description: 'Look up what the insurer authorized.',
        input: ColombianDocument,
        output: Lookup(Authorization),
        handler: ({ input }) => ({
          object: 'lookup' as const,
          result: 'found' as const,
          data: [
            authorization({
              number: '158203344',
              decision: 'approved',
              statusText: 'GENERADA',
              patient: { identifier: [colombianIdentifier(input)] },
              insurer: colombianInsurer({ code: 'EPS010', name: 'EPS SURA' }),
              issuedOn: '2026-12-20',
            }),
          ],
          hasMore: false,
          checkedAt: '2026-12-26T10:00:00.000Z',
          notices: [],
          reportedFields: [{ section: null, label: 'Sede', value: 'Norte' }],
          reportedTables: [],
        }),
      }),
      { method: 'GET', path: '/v1/authorizations/lookup', name: 'lookupAuthorizations' }
    ),
    bindRoute(
      base,
      defineHandler({
        ...open,
        description: 'Get the site.',
        input: t.Object({}, { additionalProperties: false }),
        output: Hospital,
        handler: () => ({ '@type': 'Hospital' as const, name: 'Clínica del Norte' }),
      }),
      { method: 'GET', path: '/v1/site', name: 'getSite' }
    )
  )
  .build();

const answerOf = async (path: string, diagnosis?: unknown): Promise<[number, unknown]> => {
  const dispatch = createTestHandler(application, {
    verify: async () => ({ sub: 'user_1', client_id: 'client_web', org_id: 'org_1' }),
  });
  const response = await dispatch(
    new Request(`https://charts.example.test/v1/${path}`, {
      ...(diagnosis ? { method: 'POST', body: JSON.stringify({ diagnosis }) } : {}),
      headers: { 'content-type': 'application/json', authorization: 'Bearer token' },
    }),
    {}
  );
  return [response.status, await response.json()];
};

it('answers a resource, a list of them and a site, each saying what it is', async () => {
  expect(await answerOf(`patients/${PatientId.fromUuid(id)}`)).toStrictEqual([200, ana]);
  expect(await answerOf('patients')).toStrictEqual([200, { object: 'list', data: [ana], hasMore: false }]);
  expect(await answerOf('site')).toStrictEqual([200, { '@type': 'Hospital', name: 'Clínica del Norte' }]);
});

it('takes a diagnosis and points at the code that is written wrong', async () => {
  const coded = (code: string) => ({ coding: [{ system: 'http://hl7.org/fhir/sid/icd-10', code }] });
  expect(await answerOf('conditions', coded('K26.0'))).toMatchObject([200, { code: coded('K26.0') }]);
  const [status, problem] = await answerOf('conditions', coded('26K'));
  expect(status).toBe(400);
  expect(JSON.stringify(problem)).toContain('/diagnosis/coding/0/code');
});

it('answers what an insurer said, with the fields it has no name for', async () => {
  const [status, found] = await answerOf('authorizations/lookup?documentType=CC&documentNumber=1020304050');
  expect(status).toBe(200);
  expect(found).toMatchObject({
    result: 'found',
    data: [{ resourceType: 'ClaimResponse', preAuthRef: '158203344', disposition: 'GENERADA' }],
    reportedFields: [{ section: null, label: 'Sede', value: 'Norte' }],
  });
  expect(await answerOf('authorizations/lookup?documentType=XX&documentNumber=1')).toMatchObject([400, {}]);
});

it('publishes them as OpenAPI 3.1 defines it', async () => {
  const document = createOpenApi(application);
  const { valid, errors } = await validate(structuredClone(document));
  expect({ valid, errors }).toEqual({ valid: true, errors: [] });
  expect(Object.keys((document.components as { schemas: object }).schemas)).toEqual(
    expect.arrayContaining([
      'Patient',
      'PatientList',
      'Diagnosis',
      'AuthorizationLookup',
      'SchemaOrgHospital',
    ])
  );
});
