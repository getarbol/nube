import { expect, it } from 'bun:test';

import { Value } from '@arbol-ai/nube';
import { guideIssues } from '@arbol-ai/nube/fhir';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';
import { readSchema } from '@arbol-ai/nube/schemas';
import { operationScopes } from '@arbol-ai/nube/testing';

import { findLabRequests, isAskedIn, SearchLabRequests } from '#lib/lab-request-search';
import { countByStatus, newLabRequest, newLabResult, newPatient, PatientId } from '#lib/records';
import type { LabRequest } from '#lib/records';
import { getVisit } from '#lib/visits';

import { app } from '../.nube/app';
import { Scope } from '../auth';

const ana = newPatient({
  document: { documentType: 'CC', documentNumber: '1020304050' },
  name: { given: ['Ana'], family: ['Rojas', 'Díaz'] },
  birthDate: Temporal.PlainDate.from('1990-04-02'),
});
const glucose = newLabRequest(ana.id, { code: '2339-0', name: 'Glucose' });

it('asks for a test an agent can ask for too, with one scope for both', () => {
  const { createServiceRequest } = app.operations;
  expect(createServiceRequest.http).toMatchObject({ method: 'POST', path: '/v1/service-requests' });
  expect(createServiceRequest.mcp?.name).toBe('request_lab_test');
  expect(operationScopes(createServiceRequest)).toEqual([Scope.SERVICE_REQUESTS_WRITE]);
});

it('names a patient by an id that a FHIR resource takes', () => {
  expect(PatientId.is(ana.id)).toBe(true);
  expect(glucose.subject.reference).toBe(`Patient/${ana.id}`);
});

it('keeps an amount with its unit, and words as words', () => {
  expect(newLabResult(glucose, { value: '95', unit: 'mg/dL' })).toMatchObject({
    valueQuantity: { value: 95, code: 'mg/dL' },
  });
  expect(newLabResult(glucose, { value: 'Negative' })).toMatchObject({ valueString: 'Negative' });
});

it('counts requests by status', () => {
  expect(countByStatus([glucose, glucose, { ...glucose, status: 'completed' }])).toEqual({
    active: 2,
    completed: 1,
  });
});

it('finds requests by status, patient and day of the clinic', () => {
  // 02:00 of the 2nd in UTC is still the 1st in Bogotá.
  const late: LabRequest = { ...glucose, authoredOn: '2026-12-02T02:00:00Z' };
  const done: LabRequest = { ...glucose, status: 'completed', authoredOn: '2026-12-02T15:00:00Z' };
  const found = (query: string) =>
    findLabRequests([done, late], readSchema(SearchLabRequests, { query }).query);
  expect(found('')).toEqual([done, late]);
  expect(found(`status:'active,on-hold' AND patientId:'${ana.id}'`)).toEqual([late]);
  expect(found("authoredOn>='2026-12-02'")).toEqual([done]);
  expect(found("-authoredOn>='2026-12-02' OR status:'completed'")).toEqual([done, late]);
  expect(isAskedIn(late, { lte: Temporal.PlainDate.from('2026-12-01') })).toBe(true);
});

/** One of the two invented visits: Ana's is 1 and Luis's is 2. */
const visitOf = (number: 1 | 2) => {
  const visit = getVisit('org_example', `encounter-01jgfjjz00e00800000000000${number}`);
  if (!visit) {
    throw new Error(`Visit ${number} is missing.`);
  }
  return visit;
};

it("writes Ana's visit as Colombia asks for it, with the ids of the Ministry's manual", () => {
  const { type, entry = [] } = Value.Encode(AmbulatoryRDA, visitOf(1));
  expect(type).toBe('document');
  expect(entry.map(({ resource }) => resource?.id)).toContain('CC-1020304050');
});

it("says what Luis's visit lacks, and shows no visit to another organization", () => {
  const visit = visitOf(2);
  expect(guideIssues(AmbulatoryRDA, visit)).toEqual([
    { code: 'MISSING', path: '/patient/birthDate', message: 'must be present' },
  ]);
  expect(getVisit('org_another', visit.encounter.id ?? '')).toBeUndefined();
});
