import { t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';
import {
  defineResourceId,
  documentIdentifier,
  Loinc,
  Observation,
  Patient,
  personName,
  readObservedValue,
  referenceTo,
  ServiceRequest,
} from '@arbol-ai/nube/fhir';
import type { IdentityDocument, NameParts } from '@arbol-ai/nube/fhir';

export const PatientId = defineResourceId('Patient');
export const ServiceRequestId = defineResourceId('ServiceRequest');
export const ObservationId = defineResourceId('Observation');

/** A patient, in the fields of FHIR's `Patient` that this clinic keeps. It loads and answers no other. */
export const ClinicPatient = t.Object(
  {
    ...t.Pick(Patient, ['resourceType', 'identifier', 'name', 'birthDate']).properties,
    id: PatientId.schema,
  },
  { $id: 'ClinicPatient', description: 'A patient of the clinic.' },
);
export type ClinicPatient = Static<typeof ClinicPatient>;

/** A test asked of a laboratory: FHIR's `ServiceRequest`, which is any service that somebody asks for. */
export const LabRequest = t.Object(
  {
    ...t.Pick(ServiceRequest, ['resourceType', 'status', 'intent', 'code', 'subject', 'authoredOn'])
      .properties,
    id: ServiceRequestId.schema,
  },
  { $id: 'LabRequest', description: 'A test asked of a laboratory.' },
);
export type LabRequest = Static<typeof LabRequest>;

/** What the laboratory found: FHIR's `Observation`. */
export const LabResult = t.Object(
  {
    ...t.Pick(Observation, [
      'resourceType',
      'status',
      'code',
      'subject',
      'basedOn',
      'valueQuantity',
      'valueString',
    ]).properties,
    id: ObservationId.schema,
  },
  { $id: 'LabResult', description: 'What the laboratory found.' },
);
export type LabResult = Static<typeof LabResult>;

/** What the front desk writes of somebody new. */
interface NewPatient {
  document: IdentityDocument;
  name: NameParts;
  birthDate: Temporal.PlainDate;
}

export const newPatient = ({ document, name, birthDate }: NewPatient): ClinicPatient => ({
  resourceType: 'Patient',
  id: PatientId.create(),
  identifier: [documentIdentifier(document)],
  name: [personName(name)],
  birthDate: birthDate.toString(),
});

/** A request for the test a LOINC code names. */
export const newLabRequest = (patientId: string, test: { code: string; name: string }): LabRequest => ({
  resourceType: 'ServiceRequest',
  id: ServiceRequestId.create(),
  status: 'active',
  intent: 'order',
  code: { coding: [Loinc.coding(test.code, test.name)], text: test.name },
  subject: referenceTo('Patient', patientId),
  authoredOn: Temporal.Now.instant().toString(),
});

/** The result a laboratory sends: a number with its unit is an amount, and a word stays a word. */
export const newLabResult = (request: LabRequest, found: { value: string; unit?: string }): LabResult => ({
  resourceType: 'Observation',
  id: ObservationId.create(),
  status: 'final',
  code: request.code ?? {},
  subject: request.subject,
  basedOn: [referenceTo('ServiceRequest', request.id)],
  ...readObservedValue(found.value, { unit: found.unit, decimal: '.' }),
});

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
