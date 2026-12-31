import { guideIssues } from '@arbol-ai/nube/fhir';
import { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import type { Context } from '#lib/context';

import { inventedEncounters } from './invented-encounters';

/** An encounter with each record in its section, as the RDA is written of it. Yours reads your database. */
export const getEncounterSummary = (
  { auth, errors }: Pick<Context<'ENCOUNTER_NOT_FOUND'>, 'auth' | 'errors'>,
  encounterId: string,
): AmbulatoryRDA => {
  const found = inventedEncounters.find(
    ({ organizationId, encounter }) => organizationId === auth.organizationId && encounter.id === encounterId,
  );
  if (!found) {
    throw errors.ENCOUNTER_NOT_FOUND();
  }
  return {
    id: found.documentId,
    status: 'final',
    date: found.signedAt,
    // The Ministry takes an encounter of the last year. One that was sent counts it from then.
    timestamp: found.sentAt,
    patient: found.patient,
    encounter: found.encounter,
    author: [found.practitioner],
    custodian: found.clinic,
    payers: [found.insurer],
    problems: found.conditions,
    allergies: found.allergies,
    // Nothing to report: Nube writes the code and the words that the Ministry fixes.
    medications: [],
    historyOfOccupation: [],
    attendanceAllowance: [],
    riskFactors: [],
    serviceRequests: [],
    addendumDocuments: [found.dischargeSummary],
    // Where the encounter was, which no section has.
    included: [found.office],
  };
};

export const listEncounterSummaryIssues = (
  context: Parameters<typeof getEncounterSummary>[0],
  encounterId: string,
) => ({ issues: guideIssues(AmbulatoryRDA, getEncounterSummary(context, encounterId)) });
