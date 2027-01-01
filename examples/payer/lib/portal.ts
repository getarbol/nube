import type { ColombianDocument } from '@arbol-ai/nube/fhir';

/** What the portal shows, title by title, as it writes it. */
type Sheet = Readonly<Record<string, string>>;
/** An authorization, with a row for each of its services. */
interface AuthorizationSheet {
  sheet: Sheet;
  services: readonly Sheet[];
}

const glucose = { CUPS: '903841', Servicio: 'GLUCOSA EN SUERO', Cantidad: '1' };

/** Invented people. A real integration signs in to the portal here and reads its page. */
const AFFILIATES: Readonly<Record<string, Sheet>> = {
  'CC 1020304050': {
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
    'Convenio especial': '',
    'Última actualización': '26/12/2026 9:15 a. m.',
  },
  // A newborn: the clinic gives the certificate of live birth, before there is a civil registry.
  'CN 261200045': {
    Estado: 'PAZ Y SALVO',
    'Tipo de afiliado': 'BENEFICIARIO',
    Régimen: 'CONTRIBUTIVO',
    'Tipo de documento': 'NACIDO VIVO',
    'Número de documento': '261200045',
    Nombre: 'HIJO DE ANA ROJAS',
    'Fecha de nacimiento': '24/12/2026',
    Sexo: 'M',
  },
  // Words that nobody has mapped, and a field that is new in the portal.
  'PE 900100200': {
    Estado: 'EN VERIFICACIÓN',
    'Tipo de afiliado': 'COTIZANTE',
    Régimen: 'SUBSIDIADO',
    'Tipo de documento': 'ME',
    'Número de documento': '900100200',
    Nombre: 'LUIS PEREZ',
    'Zona de atención': 'NORTE',
  },
};
const AUTHORIZATIONS: Readonly<Record<string, readonly AuthorizationSheet[]>> = {
  'CC 1020304050': [
    {
      sheet: { Número: '158203347', Estado: 'DEVUELTA', 'Fecha de radicación': '26/12/2026 8:05 a. m.' },
      services: [
        { 'Código interno': 'CE-01', Servicio: 'CONSULTA DE CONTROL', Cantidad: '1', Sede: 'NORTE' },
      ],
    },
    {
      sheet: { Número: '158203346', Estado: 'RADICADA', 'Fecha de radicación': '24/12/2026 3:40 p. m.' },
      services: [glucose],
    },
    {
      sheet: { Número: '158203345', Estado: 'ENTREGADA', 'Fecha de emisión': '22/12/2026' },
      services: [glucose],
    },
    {
      sheet: { Número: '158203344', Estado: 'ANULADA', 'Fecha de emisión': '20/12/2026' },
      services: [glucose],
    },
  ],
};

const documentKey = ({ documentType, documentNumber }: ColombianDocument) =>
  `${documentType} ${documentNumber}`;

/** What the portal says of a person, or undefined when it knows nobody with that document. */
export const readAffiliate = (document: ColombianDocument): Sheet | undefined =>
  AFFILIATES[documentKey(document)];

/** Each authorization the portal lists for a person, newest first. */
export const readAuthorizations = (document: ColombianDocument): readonly AuthorizationSheet[] =>
  AUTHORIZATIONS[documentKey(document)] ?? [];
