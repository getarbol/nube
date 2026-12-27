import {
  Affiliation,
  Authorization,
  AuthorizedService,
  PatientSummary,
  payerMapping,
  readDay,
  readTimestamp,
  t,
  Timestamp,
} from '@arbol-ai/nube';
import { readPhone } from '@arbol-ai/nube/phone';

const timeZone = 'America/Bogota';
/** The portal writes a day as 26/12/2026, and an hour of its own clock after it. */
const day = readDay('DD/MM/YYYY');
const instant = readTimestamp('DD/MM/YYYY', timeZone);

/** Who the payer is, where, and when it said so. */
export const payer = () => ({
  payerCode: 'EPS000',
  payerName: 'EPS Ejemplo',
  timeZone,
  checkedAt: Temporal.Now.instant(),
});

/** Where the portal shows each field of an affiliation. */
export const affiliation = payerMapping(Affiliation, {
  // A word of this payer alone. Nube has those that every payer says.
  status: { title: 'Estado', words: { 'PAZ Y SALVO': 'active' } },
  regime: 'Régimen',
  affiliateType: 'Tipo de afiliado',
  validFrom: { title: 'Fecha de afiliación', read: day },
  patient: payerMapping(PatientSummary, {
    documentType: 'Tipo de documento',
    documentNumber: 'Número de documento',
    fullName: 'Nombre',
    birthDate: { title: 'Fecha de nacimiento', read: day },
    sex: 'Sexo',
    phone: { title: 'Teléfono', read: readPhone('CO') },
  }),
  // What only this payer says.
  details: {
    contributedWeeks: {
      title: 'Semanas cotizadas',
      description: 'Weeks the person has paid for.',
      schema: t.Integer({ minimum: 0 }),
      read: Number,
    },
    specialAgreement: { title: 'Convenio especial', description: 'The agreement the person is in.' },
    updatedAt: {
      title: 'Última actualización',
      description: 'When the payer last changed the record.',
      schema: Timestamp,
      read: instant,
    },
  },
});

/** Where it shows each field of a service, in a row of its authorization. */
const service = payerMapping(AuthorizedService, {
  serviceCode: 'CUPS',
  payerServiceCode: 'Código interno',
  serviceName: 'Servicio',
  quantity: { title: 'Cantidad', read: Number },
  details: { site: { title: 'Sede', description: 'Where the person receives the service.' } },
});
/** A service, whose code is of the country's list only when the portal shows it as one. */
export const readService = (shown: Readonly<Record<string, string>>) =>
  service.read(shown, 'CUPS' in shown ? { serviceCodeSystem: 'cups' } : {});

/** Where it shows each field of an authorization. */
export const authorization = payerMapping(Authorization, {
  id: 'Número',
  authorizationNumber: 'Número',
  status: 'Estado',
  issuedOn: { title: 'Fecha de emisión', read: day },
  // What the contract says of each service. The route reads the rows with the same table.
  services: service,
  details: {
    filedAt: {
      title: 'Fecha de radicación',
      description: 'When the payer received the request.',
      schema: Timestamp,
      read: instant,
    },
  },
});
