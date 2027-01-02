/** What the portal shows in each case. Every person, number and word of a person in it is invented. */
import type { IntegrationCases } from '@arbol-ai/nube/testing';

import { showPage } from '#lib/invented-portal';
import type { Sheet } from '#lib/portal';

import { createService } from './support/service';
import type { Portal } from './support/service';

const person = { documentType: 'CC', documentNumber: '1020304050' } as const;
const { openService, openEveryOperation } = createService(person, {
  PAYER_API_KEY: 'payer_a-key-for-tests-alone',
});

/** The person, with every field that the portal has. */
const ana: Sheet = {
  Estado: 'ACTIVO',
  'Tipo de afiliado': 'COTIZANTE',
  Régimen: 'CONTRIBUTIVO',
  'Tipo de documento': 'CÉDULA DE CIUDADANÍA',
  'Número de documento': '1.020.304.050',
  Nombre: 'ANA MARIA ROJAS DE LA CRUZ',
  'Fecha de nacimiento': '21/03/1985',
  Sexo: 'F',
  Teléfono: '300 123 4567',
  'Fecha de afiliación': '01/01/2020',
  'Semanas cotizadas': '412',
  'Convenio especial': 'DOCENTES',
  'Última actualización': '26/12/2026 9:15 a. m.',
};
/** A portal that shows these people. */
const shows =
  (...people: Sheet[]): Portal =>
  () =>
    showPage(...people.map((sheet) => [sheet]));

export const cases: IntegrationCases = {
  person,
  active: () => openService(shows(ana)),
  inactive: () => openService(shows({ ...ana, Estado: 'RETIRADO' })),
  notFound: () => openService(shows()),
  unknownWord: (word) => openService(shows({ ...ana, Estado: word })),
  unknownField: ({ title, value }) => openService(shows({ ...ana, [title]: value })),
  blankFields: () => openService(shows({ ...ana, Teléfono: '', 'Semanas cotizadas': '-' })),
  severalResults: { doesNotApply: 'The portal shows one person for a document.' },
  portalDown: () => openEveryOperation(() => new Response('Service Unavailable', { status: 503 })),
  credentialsRefused: { doesNotApply: 'The portal asks for no login.' },
  pageChanged: () => openEveryOperation(() => new Response('<h1>Nuevo portal</h1>')),
  sessionExpired: { doesNotApply: 'The portal asks for no login.' },
  passwordUnanswered: { doesNotApply: 'The portal asks for no login.' },
  twoOrganizations: { doesNotApply: 'The portal says the same to everybody, and nothing is kept.' },
  bookingUnanswered: { doesNotApply: 'It reads, and never books.' },
  sameSlot: { doesNotApply: 'It reads, and never books.' },
};
