import { readObservedValue, referenceTo } from '@arbol-ai/nube/fhir';

import type { LabRequest } from '#lib/service-requests/schemas';

import { ObservationId } from './schemas';
import type { CreateLabResult, LabResult } from './schemas';

/** The result of a request: a number with its unit is an amount, and a word stays a word. */
export const createLabResult = (
  request: LabRequest,
  { value, unit }: Omit<CreateLabResult, 'serviceRequestId'>,
): LabResult => ({
  resourceType: 'Observation',
  id: ObservationId.create(),
  status: 'final',
  code: request.code ?? {},
  subject: request.subject,
  basedOn: [referenceTo('ServiceRequest', request.id)],
  ...readObservedValue(value, { unit, decimal: '.' }),
});
