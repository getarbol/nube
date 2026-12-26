import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler } from '@arbol-ai/nube/testing';
import { expect, it } from 'vite-plus/test';

import { app } from '../.nube/app';
import { worker } from '../.nube/config';

const PAYER_API_KEY = 'payer_a-key-for-tests-alone';
const handler = createTestHandler(app, { ...worker.http, transports: [mcp({ scope: false })] });
const ask = async (path: string, key = PAYER_API_KEY) => {
  const headers = { authorization: `Bearer ${key}` };
  const response = await handler(new Request(`https://payer.example.com/api/v1/${path}`, { headers }), {
    PAYER_API_KEY,
  });
  return { status: response.status, body: await response.json() };
};
const ana = 'documentType=CC&documentNumber=1020304050';

it('says that the payer covers a person, in the words every payer shares and in its own', async () => {
  expect(await ask(`affiliations/lookup?${ana}`)).toMatchObject({
    status: 200,
    body: {
      status: 'active',
      payerStatus: 'ACTIVO',
      affiliateType: 'contributor',
      regime: 'contributory',
      validFrom: '2020-01-01',
      details: { contributedWeeks: 412 },
    },
  });
});

it('answers not_found for somebody the payer does not know', async () => {
  const { status, body } = await ask('affiliations/lookup?documentType=CC&documentNumber=99999999');
  expect([status, body]).toMatchObject([200, { status: 'not_found' }]);
});

it('keeps a delivered authorization apart from a voided one', async () => {
  const { body } = await ask(`authorizations?${ana}`);
  expect(body).toMatchObject({
    object: 'list',
    data: [
      { status: 'delivered', payerStatus: 'ENTREGADA', services: [{ serviceCode: '903841', quantity: 1 }] },
      { status: 'voided', payerStatus: 'ANULADA' },
    ],
  });
});

it('refuses a key that is not the one of the clinic', async () => {
  expect(await ask(`affiliations/lookup?${ana}`, 'payer_another')).toMatchObject({ status: 401 });
});
