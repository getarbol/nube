import { Expand, instantBounds, isInBounds, Moment, SearchQuery } from '@arbol-ai/nube';
import type { SearchCondition, SearchConditions } from '@arbol-ai/nube';

import { LabRequest, PatientId } from '#lib/records';

/** The clinic's time zone, whose days a caller names. */
export const TIME_ZONE = 'America/Bogota';

/** What a search of requests may ask of, each with the schema of its value. */
const LabRequestFields = {
  status: LabRequest.properties.status,
  patientId: PatientId.schema,
  authoredOn: Moment,
};
export const SearchLabRequests = SearchQuery(LabRequestFields, { expand: Expand({ totalCount: false }) });

/** Whether a request was asked for in a range of days or instants. */
export const isAskedIn = (request: LabRequest, bounds: Parameters<typeof instantBounds>[0]): boolean =>
  request.authoredOn !== undefined &&
  isInBounds(Temporal.Instant.from(request.authoredOn), instantBounds(bounds, TIME_ZONE));

/** Whether a request is what one condition says. */
const meets = (request: LabRequest, condition: SearchCondition<typeof LabRequestFields>): boolean => {
  switch (condition.field) {
    case 'status': {
      return condition.values.includes(request.status);
    }
    case 'patientId': {
      return condition.values.some((id) => request.subject.reference === `Patient/${id}`);
    }
    default: {
      return isAskedIn(request, { [condition.operator]: condition.value });
    }
  }
};

/** The requests a search finds, in the order they are given. */
export const findLabRequests = (
  requests: readonly LabRequest[],
  { match, conditions }: SearchConditions<typeof LabRequestFields>,
): LabRequest[] =>
  requests.filter((request) => {
    const isMet = (condition: (typeof conditions)[number]) => meets(request, condition) !== condition.negated;
    return match === 'all' ? conditions.every(isMet) : conditions.some(isMet);
  });
