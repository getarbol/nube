import {
  Affiliation,
  Authorization,
  AuthorizedService,
  PatientSummary,
  payerMapping,
  readDay,
  t,
} from '@arbol-ai/nube';

const readPortalDay = readDay('DD/MM/YYYY');

/** Who the payer is, and when it said so. */
export const payer = () => ({
  payerCode: 'EPS000',
  payerName: 'EPS Ejemplo',
  checkedAt: Temporal.Now.instant(),
});

/** Where the portal shows each field of an affiliation. */
export const affiliation = payerMapping(Affiliation, {
  status: 'Estado',
  regime: 'Régimen',
  affiliateType: 'Tipo de afiliado',
  validFrom: { title: 'Fecha de afiliación', read: readPortalDay },
  patient: payerMapping(PatientSummary, { fullName: 'Nombre' }),
  // What only this payer says.
  details: {
    contributedWeeks: {
      title: 'Semanas cotizadas',
      description: 'Weeks the person has paid for.',
      schema: t.Integer({ minimum: 0 }),
      read: Number,
    },
  },
});

/** Where it shows each field of an authorization, and of each service in it. */
export const authorization = payerMapping(Authorization, {
  id: 'Número',
  authorizationNumber: 'Número',
  status: 'Estado',
  issuedOn: { title: 'Fecha de emisión', read: readPortalDay },
});
export const authorizedService = payerMapping(AuthorizedService, {
  serviceCode: 'CUPS',
  serviceName: 'Servicio',
  quantity: { title: 'Cantidad', read: Number },
});
