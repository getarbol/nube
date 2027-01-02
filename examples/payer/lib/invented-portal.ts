/**
 * The website of a payer that does not exist: two pages, each with an article for what it found. Every person
 * and number is invented. A real portal is on the Internet, and this file is not in its integration.
 */

/** A list of a page: what each title says, as the portal writes it. */
type Sheet = Readonly<Record<string, string>>;
/** An article of a page: a person, or an authorization followed by its services. */
export type Article = readonly Sheet[];

const glucose = { CUPS: '903841', Servicio: 'GLUCOSA EN SUERO', Cantidad: '1' };

/** What it says of each person, by document. */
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
const AUTHORIZATIONS: Readonly<Record<string, readonly Article[]>> = {
  'CC 1020304050': [
    [
      { Número: '158203347', Estado: 'DEVUELTA', 'Fecha de radicación': '26/12/2026 8:05 a. m.' },
      { 'Código interno': 'CE-01', Servicio: 'CONSULTA DE CONTROL', Cantidad: '1', Sede: 'NORTE' },
    ],
    [{ Número: '158203346', Estado: 'RADICADA', 'Fecha de radicación': '24/12/2026 3:40 p. m.' }, glucose],
    [{ Número: '158203345', Estado: 'ENTREGADA', 'Fecha de emisión': '22/12/2026' }, glucose],
    [{ Número: '158203344', Estado: 'ANULADA', 'Fecha de emisión': '20/12/2026' }, glucose],
  ],
};

const showSheet = (sheet: Sheet): string => {
  const rows = Object.entries(sheet).map(([title, text]) => `<dt>${title}</dt><dd>${text}</dd>`);
  return `<dl>${rows.join('')}</dl>`;
};
/** A page with these articles, or the one that says that it found nothing. */
export const showPage = (...articles: readonly Article[]): Response => {
  const found = articles.map((article) => `<article>${article.map(showSheet).join('')}</article>`).join('');
  return new Response(`<main>${found || '<p>Sin resultados</p>'}</main>`, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
};

/** Answers a request as the website would. */
export const askPortal = (url: string, _init?: RequestInit): Promise<Response> => {
  const { pathname, searchParams } = new URL(url);
  const document = `${searchParams.get('tipo')} ${searchParams.get('numero')}`;
  const affiliate = AFFILIATES[document];
  const affiliates = affiliate ? [[affiliate]] : [];
  const found = pathname === '/afiliados' ? affiliates : (AUTHORIZATIONS[document] ?? []);
  return Promise.resolve(showPage(...found));
};
