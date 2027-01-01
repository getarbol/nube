import { FieldIssues, t } from '@arbol-ai/nube';
import { defineResourceId } from '@arbol-ai/nube/fhir';

export const EncounterId = defineResourceId('Encounter');

/** What a summary lacks before it can go out. With none, it can. */
export const EncounterSummaryIssues = t.Object(
  { issues: FieldIssues },
  { $id: 'EncounterSummaryIssues', description: 'What to correct before the summary goes out.' },
);
