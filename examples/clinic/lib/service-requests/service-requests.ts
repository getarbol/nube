import { sliceList } from '@arbol-ai/nube';
import type { Context } from '@arbol-ai/nube';
import { Loinc, referenceTo } from '@arbol-ai/nube/fhir';

import { getPatient } from '#lib/patients/patients';

import { ServiceRequestId } from './schemas';
import type { CreateLabRequest, LabRequest, ListLabRequests } from './schemas';
import { wasOrdered } from './search';

export const listLabRequests = async ({ env, auth }: Context, { authoredOn, ...page }: ListLabRequests) => {
  const requests = await env.HEALTH_RECORDS.getByName(auth.organizationId).requests();
  return sliceList(
    authoredOn ? requests.filter((request) => wasOrdered(request, authoredOn)) : requests,
    page,
  );
};

export const getLabRequest = async (
  { env, auth, errors }: Context<'SERVICE_REQUEST_NOT_FOUND'>,
  serviceRequestId: string,
): Promise<LabRequest> => {
  const request = await env.HEALTH_RECORDS.getByName(auth.organizationId).request(serviceRequestId);
  if (!request) {
    throw errors.SERVICE_REQUEST_NOT_FOUND();
  }
  return request;
};

/** Keeps the request and starts its run, which asks the payer and waits for the laboratory. */
export const createLabRequest = async (
  context: Context<'PATIENT_NOT_FOUND'>,
  { patientId, code, name }: CreateLabRequest,
): Promise<LabRequest> => {
  const { env, auth, background } = context;
  const { organizationId } = auth;
  const patient = await getPatient(context, patientId);
  const request: LabRequest = {
    resourceType: 'ServiceRequest',
    id: ServiceRequestId.create(),
    status: 'active',
    intent: 'order',
    code: { coding: [Loinc.coding(code, name)], text: name },
    subject: referenceTo('Patient', patient.id),
    authoredOn: Temporal.Now.instant().toString(),
  };
  await env.HEALTH_RECORDS.getByName(organizationId).save(request);
  // The run takes the request's id, so the result that arrives later finds it.
  await env.PROCESS_LAB_REQUEST.create({
    id: request.id,
    params: { organizationId, patientId, serviceRequestId: request.id },
  });
  // After the response: the nightly summary counts the organizations it finds here.
  background?.waitUntil(env.SUMMARIES.put(`organizations/${organizationId}`, 'active'));
  // Which test, and never whose.
  env.ACTIVITY.writeDataPoint({ indexes: [organizationId], blobs: [code], doubles: [1] });
  return request;
};

/** The file that the Workflow left in R2, streamed. */
export const getLabReport = async (
  { env, auth, errors }: Context<'REPORT_NOT_READY'>,
  serviceRequestId: string,
) => {
  const report = await env.REPORTS.get(`${auth.organizationId}/${serviceRequestId}.txt`);
  if (!report) {
    throw errors.REPORT_NOT_READY();
  }
  return {
    body: report.body,
    contentType: 'text/plain',
    filename: `${serviceRequestId}.txt`,
    byteLength: report.size,
  };
};

/** How many requests are in each status of FHIR, for the nightly summary. */
export const countByStatus = (
  requests: readonly LabRequest[],
): Partial<Record<LabRequest['status'], number>> =>
  Object.fromEntries(
    Object.entries(Object.groupBy(requests, ({ status }) => status)).map(([status, found]) => [
      status,
      found.length,
    ]),
  );
