/** A service with health data, as an application meets it: one resource, a list, a diagnosis it takes and what a payer answered. */
import { validate } from '@scalar/openapi-parser';
import { expect, it } from 'vite-plus/test';

import { createOpenApi, defineErrors, defineHandler, List, ListQuery, nube, sliceList } from '../../src';
import { bindRoute } from '../../src/bind';
import { ColombianDocument, colombianIdentifier, Condition, Diagnosis, Patient } from '../../src/fhir';
import { Affiliation, Authorization, defineId } from '../../src/schemas';
import { createTestHandler } from '../../src/testing';

const PatientId = defineId('patient');
const id = '01893726-5bcd-7c4e-9f3b-2d1e0a9b8c7d';
const ana: Patient = {
  resourceType: 'Patient',
  id,
  identifier: [colombianIdentifier({ documentType: 'CC', documentNumber: '1020304050' })],
  name: [{ given: ['Ana'], family: 'Rojas' }],
};
const said = {
  payerCode: 'EPS010',
  payerName: 'EPS SURA',
  patient: null,
  checkedAt: '2026-12-26T10:00:00.000Z',
  otherFields: {},
};
const affiliation: Affiliation = {
  ...said,
  object: 'affiliation',
  status: 'active',
  payerStatus: null,
  regime: null,
  affiliateType: null,
  category: null,
  plan: null,
  contractNumber: null,
  primaryProviderName: null,
  validFrom: null,
  validTo: null,
  details: {},
};
const authorization: Authorization = {
  ...said,
  id: '158203344',
  object: 'authorization',
  status: 'approved',
  payerStatus: 'GENERADA',
  authorizationNumber: '158203344',
  issuedOn: '2026-12-20',
  expiresOn: null,
  services: [
    {
      serviceCode: '890201',
      serviceCodeSystem: 'cups',
      payerServiceCode: null,
      serviceName: 'Consulta',
      quantity: 1,
    },
  ],
  details: { site: 'Norte' },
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
        description: 'Look up whether the payer covers a person.',
        input: ColombianDocument,
        output: Affiliation,
        handler: () => ({ ...affiliation, status: 'not_found' as const }),
      }),
      { method: 'GET', path: '/v1/affiliations/lookup', name: 'lookupAffiliation' }
    ),
    bindRoute(
      base,
      defineHandler({
        ...open,
        description: 'List what the payer authorized for a person.',
        input: ListQuery(Authorization.properties.id, ColombianDocument.properties),
        output: List(Authorization),
        handler: ({ input }) => sliceList([authorization], input),
      }),
      { method: 'GET', path: '/v1/authorizations', name: 'listAuthorizations' }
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

it('answers a resource and a list of them, each saying what it is', async () => {
  expect(await answerOf(`patients/${PatientId.fromUuid(id)}`)).toStrictEqual([200, ana]);
  expect(await answerOf('patients')).toStrictEqual([200, { object: 'list', data: [ana], hasMore: false }]);
});

it('takes a diagnosis and points at the code that is written wrong', async () => {
  const coded = (code: string) => ({
    coding: [{ system: 'http://hl7.org/fhir/sid/icd-10', code }],
  });
  expect(await answerOf('conditions', coded('K26.0'))).toMatchObject([200, { code: coded('K26.0') }]);
  const [status, problem] = await answerOf('conditions', coded('26K'));
  expect(status).toBe(400);
  expect(JSON.stringify(problem)).toContain('/diagnosis/coding/0/code');
});

it('answers what a payer said: one object of one person, and a list of what it authorized', async () => {
  const person = 'documentType=CC&documentNumber=1020304050';
  expect(await answerOf(`affiliations/lookup?${person}`)).toStrictEqual([
    200,
    { ...affiliation, status: 'not_found' },
  ]);
  expect(await answerOf(`authorizations?${person}`)).toStrictEqual([
    200,
    { object: 'list', data: [authorization], hasMore: false },
  ]);
  expect(await answerOf('authorizations?documentType=XX&documentNumber=1')).toMatchObject([400, {}]);
});

it('publishes them as OpenAPI 3.1 defines it', async () => {
  const document = createOpenApi(application);
  const { valid, errors } = await validate(structuredClone(document));
  expect({ valid, errors }).toEqual({ valid: true, errors: [] });
  expect(Object.keys((document.components as { schemas: object }).schemas)).toEqual(
    expect.arrayContaining(['Patient', 'PatientList', 'Diagnosis', 'Affiliation', 'AuthorizationList'])
  );
});
