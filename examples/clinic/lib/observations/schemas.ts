import { t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';
import { defineResourceId, Observation } from '@arbol-ai/nube/fhir';

import { ServiceRequestId } from '#lib/service-requests/schemas';

export const ObservationId = defineResourceId('Observation');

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

/** What the laboratory sends. */
export const CreateLabResult = t.Object({
  serviceRequestId: ServiceRequestId.schema,
  value: t.String({ maxLength: 80 }),
  unit: t.Optional(t.String({ maxLength: 20 })),
});
export type CreateLabResult = Static<typeof CreateLabResult>;
