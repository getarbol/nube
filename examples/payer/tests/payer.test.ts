import { afterEach, expect, it, mock, spyOn } from 'bun:test';

import { UpstreamError } from '@arbol-ai/nube/fetch';
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler, verifyIntegration } from '@arbol-ai/nube/testing';

import * as portal from '#lib/portal';

import { app } from '../.nube/app';
import { worker } from '../.nube/config';

const PAYER_API_KEY = 'payer_a-key-for-tests-alone';
const handler = createTestHandler(app, { ...worker.http, transports: [mcp({ scope: false })] });
const call = async (path: string, key = PAYER_API_KEY) => {
  const headers = { authorization: `Bearer ${key}` };
  return await handler(new Request(`https://payer.example.com/api/v1/${path}`, { headers }), {
    PAYER_API_KEY,
  });
};
const ask = async (path: string, key?: string) => {
  const response = await call(path, key);
  return { status: response.status, body: await response.json() };
};
const ana = 'documentType=CC&documentNumber=1020304050';
const said = {
  payerCode: 'EPS000',
  payerName: 'EPS Ejemplo',
  timeZone: 'America/Bogota',
  checkedAt: expect.stringMatching(/Z$/v),
};

it('says that the payer covers a person, in the words every payer shares and in its own', async () => {
  expect(await ask(`affiliations/lookup?${ana}`)).toStrictEqual({
    status: 200,
    body: {
      object: 'affiliation',
      status: 'active',
      payerStatus: 'ACTIVO',
      ...said,
      regime: 'contributory',
      payerRegime: 'CONTRIBUTIVO',
      affiliateType: 'contributor',
      payerAffiliateType: 'COTIZANTE',
      validFrom: '2020-01-01',
      patient: {
        documentType: 'CC',
        documentNumber: '1020304050',
        fullName: 'Ana Maria Rojas de la Cruz',
        birthDate: '1985-03-21',
        sex: 'female',
        phone: '+573001234567',
      },
      details: { contributedWeeks: 412, updatedAt: '2026-12-26T14:15:00Z' },
      blankFields: ['details.specialAgreement'],
    },
  });
});

it('finds a newborn by the certificate of live birth, and reads a word that only this payer says', async () => {
  expect(await ask('affiliations/lookup?documentType=CN&documentNumber=261200045')).toMatchObject({
    status: 200,
    body: {
      status: 'active',
      payerStatus: 'PAZ Y SALVO',
      affiliateType: 'beneficiary',
      patient: { documentType: 'CN', fullName: 'Hijo de Ana Rojas', birthDate: '2026-12-24', sex: 'male' },
    },
  });
});

it('says custom for a word that nobody has mapped, with the word beside it', async () => {
  const { body } = await ask('affiliations/lookup?documentType=PE&documentNumber=900100200');
  expect(body).toMatchObject({
    status: 'custom',
    payerStatus: 'EN VERIFICACIÓN',
    regime: 'subsidized',
    patient: { documentType: 'custom', payerDocumentType: 'ME' },
    customFields: { 'Zona de atención': 'NORTE' },
  });
});

it('answers not_found for somebody the payer does not know', async () => {
  expect(await ask('affiliations/lookup?documentType=CC&documentNumber=99999999')).toStrictEqual({
    status: 200,
    body: { object: 'affiliation', status: 'not_found', ...said },
  });
});

it('refuses a cédula with letters before it asks the payer', async () => {
  const { status, body } = await ask('authorizations?documentType=CC&documentNumber=AB123456');
  expect(status).toBe(400);
  expect(JSON.stringify(body)).toContain('A CC has 3 to 10 digits.');
});

it('gives each authorization the status of its own word, and takes none for another', async () => {
  const { body } = await ask(`authorizations?${ana}`);
  expect(body).toMatchObject({
    object: 'list',
    data: [
      {
        status: 'custom',
        payerStatus: 'DEVUELTA',
        services: [
          { payerServiceCode: 'CE-01', serviceName: 'CONSULTA DE CONTROL', details: { site: 'NORTE' } },
        ],
      },
      { status: 'filed', payerStatus: 'RADICADA', details: { filedAt: '2026-12-24T20:40:00Z' } },
      { status: 'delivered', issuedOn: '2026-12-22', services: [{ serviceCode: '903841', quantity: 1 }] },
      { status: 'voided', payerStatus: 'ANULADA' },
    ],
    hasMore: false,
  });
});

it('refuses a key that is not the one of the clinic', async () => {
  expect(await ask(`affiliations/lookup?${ana}`, 'payer_another')).toMatchObject({ status: 401 });
});

afterEach(() => {
  mock.restore();
});

it('answers as every integration does', async () => {
  const person = { documentType: 'CC', documentNumber: '1020304050' } as const;
  const sheet = portal.readAffiliate(person);
  /** The service over a portal that shows this of the person. */
  const over = (shown: typeof sheet) => {
    spyOn(portal, 'readAffiliate').mockReturnValue(shown);
    return { ask: async () => await call(`affiliations/lookup?${ana}`) };
  };
  await verifyIntegration({
    person,
    active: () => over(sheet),
    inactive: () => over({ ...sheet, Estado: 'RETIRADO' }),
    notFound: () => over(undefined),
    unknownWord: (word) => over({ ...sheet, Estado: word }),
    unknownField: ({ title, value }) => over({ ...sheet, [title]: value }),
    blankFields: () => over({ ...sheet, Teléfono: '', 'Semanas cotizadas': '-' }),
    severalResults: { doesNotApply: 'The portal shows one person for a document.' },
    portalDown: () => {
      const isDown = () => {
        throw new UpstreamError('unreachable', { method: 'GET' });
      };
      spyOn(portal, 'readAffiliate').mockImplementation(isDown);
      spyOn(portal, 'readAuthorizations').mockImplementation(isDown);
      const paths = [`affiliations/lookup?${ana}`, `authorizations?${ana}`];
      return { ask: async () => await Promise.all(paths.map(async (path) => await call(path))) };
    },
    credentialsRefused: { doesNotApply: 'The portal asks for no login.' },
    pageChanged: { doesNotApply: 'The people are written in lib/portal.ts, and no page is read.' },
    sessionExpired: { doesNotApply: 'The portal asks for no login.' },
    passwordUnanswered: { doesNotApply: 'The portal asks for no login.' },
    twoOrganizations: { doesNotApply: 'One clinic has the only key, and nothing is kept.' },
    bookingUnanswered: { doesNotApply: 'It reads, and never books.' },
    sameSlot: { doesNotApply: 'It reads, and never books.' },
  });
});
