import { instantBounds, isInBounds, searchOf, searchRange } from '@arbol-ai/nube';
import type { SearchCondition, SearchConditions } from '@arbol-ai/nube';

import type { Context } from '#lib/context';

import type { LabRequest, LabRequestFields, SearchLabRequests } from './schemas';

/** The clinic's time zone, whose days a caller names. */
const TIME_ZONE = 'America/Bogota';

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

const matches = (
  request: LabRequest,
  { match, conditions }: SearchConditions<typeof LabRequestFields>,
): boolean => {
  const isMet = (condition: (typeof conditions)[number]) => meets(request, condition) !== condition.negated;
  return match === 'all' ? conditions.every(isMet) : conditions.some(isMet);
};

export const searchLabRequests = async ({ env, auth }: Context, search: SearchLabRequests) => {
  const requests = await env.HEALTH_RECORDS.getByName(auth.organizationId).requests();
  const found = requests.filter((request) => matches(request, search.query));
  const { after, limit } = searchRange(search);
  // Newest first: what comes after a request has a smaller id.
  const rows = found.filter(({ id }) => after === undefined || id < after).slice(0, limit);
  return searchOf(rows, search, {
    totalCount: search.expand.includes('totalCount') ? found.length : undefined,
  });
};
