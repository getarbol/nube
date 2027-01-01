import { expect, it } from 'bun:test';

import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler, operationScopes } from '@arbol-ai/nube/testing';

import { getEncounterSummary } from '#lib/encounters/encounters';
import { createLabResult } from '#lib/observations/observations';
import { PatientId } from '#lib/patients/schemas';
import type { ClinicPatient } from '#lib/patients/schemas';
import type { LabRequest } from '#lib/service-requests/schemas';
import { countByStatus } from '#lib/service-requests/service-requests';

import { app } from '../.nube/app';
import { worker } from '../.nube/config';
import { Scope } from '../auth';

/** The clinic's API as its Worker serves it, with the records of one organization in memory. */
const createClinic = (requests: LabRequest[] = []) => {
  const patients: ClinicPatient[] = [];
  const records = {
    save: (one: ClinicPatient | LabRequest) =>
      one.resourceType === 'Patient' ? patients.unshift(one) : requests.unshift(one),
    patient: (id: string) => patients.find((one) => one.id === id),
    requests: () => requests,
  };
  const handler = createTestHandler(app, { ...worker.http, transports: [mcp({ scope: false })] });
  return async (path: string, body?: object) => {
    const response = await handler(
      new Request(`https://clinic.example.com/api/v1${path}`, {
        headers: { authorization: 'Bearer clinic_test', 'content-type': 'application/json' },
        ...(body && { method: 'POST', body: JSON.stringify(body) }),
      }),
      {
        CLINIC_API_KEY: 'clinic_test',
        HEALTH_RECORDS: { getByName: () => records },
        PROCESS_LAB_REQUEST: { create: () => ({}) },
        ACTIVITY: { writeDataPoint: () => {} },
      } as never,
    );
    return { status: response.status, answer: (await response.json()) as Record<string, unknown> };
  };
};

const ana = {
  document: { documentType: 'CC', documentNumber: '1020304050' },
  given: ['Ana'],
  family: ['Rojas', 'Díaz'],
  birthDate: '1990-04-02',
};
const glucose: LabRequest = {
  resourceType: 'ServiceRequest',
  id: 'service-request-01jgfjjz00e008000000000001',
  status: 'active',
  intent: 'order',
  code: { text: 'Glucose' },
  subject: { reference: 'Patient/patient-01jgfjjz00e008000000000001' },
};

it('registers a patient and asks for a test of them', async () => {
  const call = createClinic();
  const { status, answer: patient } = await call('/patients', ana);
  expect(status).toBe(201);
  expect(PatientId.is(patient.id)).toBe(true);
  const test = { patientId: patient.id, code: '2339-0', name: 'Glucose' };
  const { answer: request } = await call('/service-requests', test);
  expect(request).toMatchObject({
    status: 'active',
    subject: { reference: `Patient/${String(patient.id)}` },
  });
  const { answer: list } = await call('/service-requests');
  expect(list).toEqual({ object: 'list', url: '/api/v1/service-requests', hasMore: false, data: [request] });
});

it('refuses a test of a patient that the organization does not have', async () => {
  const call = createClinic();
  const test = { patientId: PatientId.create(), code: '2339-0', name: 'Glucose' };
  const { status, answer } = await call('/service-requests', test);
  expect([status, answer.code]).toEqual([404, 'PATIENT_NOT_FOUND']);
});

it('gives an agent the same operation, with the same scope', () => {
  const { createServiceRequest } = app.operations;
  expect(createServiceRequest.mcp?.name).toBe('request_lab_test');
  expect(operationScopes(createServiceRequest)).toEqual([Scope.SERVICE_REQUESTS_WRITE]);
});

it('finds requests by status, patient and day of the clinic', async () => {
  // 02:00 of the 2nd in UTC is still the 1st in Bogotá.
  const late: LabRequest = { ...glucose, authoredOn: '2026-12-02T02:00:00Z' };
  const done: LabRequest = {
    ...glucose,
    id: 'service-request-01jgfjjz00e008000000000002',
    status: 'completed',
    authoredOn: '2026-12-02T15:00:00Z',
  };
  const call = createClinic([done, late]);
  const search = async (query: string) =>
    (await call(`/service-requests/search?query=${encodeURIComponent(query)}`)).answer.data;
  expect(await search('')).toEqual([done, late]);
  expect(await search("status:'active,on-hold' AND patientId:'patient-01jgfjjz00e008000000000001'")).toEqual([
    late,
  ]);
  expect(await search("authoredOn>='2026-12-02'")).toEqual([done]);
  expect(await search("-authoredOn>='2026-12-02' OR status:'completed'")).toEqual([done, late]);
  expect((await call('/service-requests?authoredOn[lte]=2026-12-01')).answer.data).toEqual([late]);
});

it('keeps an amount with its unit, and words as words', () => {
  expect(createLabResult(glucose, { value: '95', unit: 'mg/dL' })).toMatchObject({
    valueQuantity: { value: 95, code: 'mg/dL' },
  });
  expect(createLabResult(glucose, { value: 'Negative' })).toMatchObject({ valueString: 'Negative' });
});

it('counts requests by status', () => {
  expect(countByStatus([glucose, glucose, { ...glucose, status: 'completed' }])).toEqual({
    active: 2,
    completed: 1,
  });
});

const summary = (number: number) => `/encounters/encounter-01jgfjjz00e00800000000000${number}/summary`;

it("answers Ana's encounter as Colombia asks for it, with the ids of the Ministry's manual", async () => {
  const call = createClinic();
  const { status, answer } = await call(summary(1));
  expect(status).toBe(200);
  expect(answer).toMatchObject({ resourceType: 'Bundle', type: 'document' });
  expect(JSON.stringify(answer)).toContain('"id":"CC-1020304050"');
  expect((await call(`${summary(1)}/issues`)).answer).toEqual({ issues: [] });
});

it("says what Luis's lacks, before and when it is asked for", async () => {
  const call = createClinic();
  const { status, answer } = await call(summary(2));
  expect([status, answer.code]).toEqual([409, 'RECORD_INCOMPLETE']);
  expect((await call(`${summary(2)}/issues`)).answer).toEqual({
    issues: [{ code: 'MISSING', path: '/patient/birthDate', message: 'must be present' }],
  });
});

it('shows no encounter to another organization', () => {
  const context = {
    auth: { organizationId: 'org_another' },
    errors: { ENCOUNTER_NOT_FOUND: () => new Error('none') },
  } as never;
  expect(() => getEncounterSummary(context, 'encounter-01jgfjjz00e008000000000001')).toThrow('none');
});
