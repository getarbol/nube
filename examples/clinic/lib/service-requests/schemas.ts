import { Bounds, Expand, List, ListQuery, Moment, SearchQuery, SearchResult, t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';
import { defineResourceId, ServiceRequest } from '@arbol-ai/nube/fhir';
import type { StaticDecode } from '@arbol-ai/nube/schemas';

import { PatientId } from '#lib/patients/schemas';

export const ServiceRequestId = defineResourceId('ServiceRequest');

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
export const LabRequests = List(LabRequest, { url: true });
export const FoundLabRequests = SearchResult(LabRequest);

export const CreateLabRequest = t.Object({
  patientId: PatientId.schema,
  code: t.String({ description: 'The LOINC code of the test.', examples: ['2339-0'], maxLength: 10 }),
  name: t.String({ description: 'What the test is called.', examples: ['Glucose'], maxLength: 80 }),
});
export type CreateLabRequest = StaticDecode<typeof CreateLabRequest>;

/** `?authoredOn[gte]=2026-12-01` is since that day. */
export const ListLabRequests = ListQuery(ServiceRequestId, { authoredOn: t.Optional(Bounds(Moment)) });
export type ListLabRequests = StaticDecode<typeof ListLabRequests>;

/** What a search may ask of, each with the schema of its value. */
export const LabRequestFields = {
  status: LabRequest.properties.status,
  patientId: PatientId.schema,
  authoredOn: Moment,
};
export const SearchLabRequests = SearchQuery(LabRequestFields, { expand: Expand({ totalCount: false }) });
export type SearchLabRequests = StaticDecode<typeof SearchLabRequests>;
