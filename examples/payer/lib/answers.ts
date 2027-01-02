import {
  Affiliation,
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
export const day = readDay('DD/MM/YYYY');
export const instant = readTimestamp('DD/MM/YYYY', timeZone);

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
