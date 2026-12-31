import { defineResourceId } from '@arbol-ai/nube/fhir';
import type { AmbulatoryRDA } from '@arbol-ai/nube/fhir/colombia';

import { inventedVisits } from '#lib/invented-visits';

export const EncounterId = defineResourceId('Encounter');

/**
 * A visit as the RDA is written of it, each record in its section, or nothing when the organization has no
 * such one. Yours reads them from your database.
 */
export const getVisit = (organizationId: string, encounterId: string): AmbulatoryRDA | undefined => {
  const visit = inventedVisits.find(
    (one) => one.organizationId === organizationId && one.encounter.id === encounterId,
  );
  return (
    visit && {
      id: visit.documentId,
      status: 'final',
      date: visit.signedAt,
      // The Ministry takes a visit of the last year. One that was sent counts it from then.
      timestamp: visit.sentAt,
      patient: visit.patient,
      encounter: visit.encounter,
      author: [visit.practitioner],
      custodian: visit.clinic,
      payers: [visit.insurer],
      problems: visit.conditions,
      allergies: visit.allergies,
      // Nothing to report: Nube writes the code and the words that the Ministry fixes.
      medications: [],
      historyOfOccupation: [],
      attendanceAllowance: [],
      riskFactors: [],
      serviceRequests: [],
      addendumDocuments: [visit.dischargeSummary],
      // Where the encounter was, which no section has.
      included: [visit.office],
    }
  );
};
