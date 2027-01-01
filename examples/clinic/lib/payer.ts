import { Affiliation } from '@arbol-ai/nube';
import { createFetch } from '@arbol-ai/nube/fetch';
import { readDocuments } from '@arbol-ai/nube/fhir';

import type { ClinicPatient } from '#lib/patients/schemas';

/**
 * Asks the payer's API about a patient, or answers undefined for one without a Colombian document. The call
 * goes through the Service Binding, so it never leaves Cloudflare, and it is the same HTTP API that anybody
 * with a key calls.
 */
export const readAffiliation = async (env: Env, { identifier }: ClinicPatient) => {
  const [document] = readDocuments(identifier, 'CO');
  const callPayer = createFetch({
    origin: 'https://payer.example.com/api/v1',
    headers: { authorization: `Bearer ${env.PAYER_API_KEY}` },
    fetcher: env.PAYER,
  });
  return (
    document && (await callPayer('/affiliations/lookup', { query: { ...document }, answer: Affiliation }))
  );
};
