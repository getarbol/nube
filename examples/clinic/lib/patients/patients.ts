import { sliceList } from '@arbol-ai/nube';
import type { Context } from '@arbol-ai/nube';
import { documentIdentifier, personName } from '@arbol-ai/nube/fhir';

import { PatientId } from './schemas';
import type { ClinicPatient, CreatePatient, ListPatients } from './schemas';

export const listPatients = async ({ env, auth }: Context, input: ListPatients) =>
  sliceList(await env.HEALTH_RECORDS.getByName(auth.organizationId).patients(), input);

export const getPatient = async (
  { env, auth, errors }: Context<'PATIENT_NOT_FOUND'>,
  patientId: string,
): Promise<ClinicPatient> => {
  const patient = await env.HEALTH_RECORDS.getByName(auth.organizationId).patient(patientId);
  if (!patient) {
    throw errors.PATIENT_NOT_FOUND();
  }
  return patient;
};

export const createPatient = async (
  { env, auth }: Context,
  { document, birthDate, ...name }: CreatePatient,
): Promise<ClinicPatient> => {
  const patient: ClinicPatient = {
    resourceType: 'Patient',
    id: PatientId.create(),
    identifier: [documentIdentifier(document)],
    name: [personName(name)],
    birthDate: birthDate.toString(),
  };
  await env.HEALTH_RECORDS.getByName(auth.organizationId).save(patient);
  return patient;
};
