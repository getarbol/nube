import type { ColombianDocument } from '@arbol-ai/nube/fhir';

/** What the portal shows, title by title, as it writes it. */
type Sheet = Readonly<Record<string, string>>;
/** An authorization, with a row for each of its services. */
interface AuthorizationSheet {
  sheet: Sheet;
  services: readonly Sheet[];
}

/** Invented people. A real integration signs in to the portal here and reads its page. */
const AFFILIATES: Readonly<Record<string, Sheet>> = {
  'CC 1020304050': {
    Estado: 'ACTIVO',
    'Tipo de afiliado': 'COTIZANTE',
    Régimen: 'CONTRIBUTIVO',
    Nombre: 'ANA MARIA ROJAS DIAZ',
    'Fecha de afiliación': '01/01/2020',
    'Semanas cotizadas': '412',
  },
};
const AUTHORIZATIONS: Readonly<Record<string, readonly AuthorizationSheet[]>> = {
  'CC 1020304050': [
    {
      sheet: { Número: '158203345', Estado: 'ENTREGADA', 'Fecha de emisión': '22/12/2026' },
      services: [{ CUPS: '903841', Servicio: 'GLUCOSA EN SUERO', Cantidad: '1' }],
    },
    {
      sheet: { Número: '158203344', Estado: 'ANULADA', 'Fecha de emisión': '20/12/2026' },
      services: [{ CUPS: '903841', Servicio: 'GLUCOSA EN SUERO', Cantidad: '1' }],
    },
  ],
};

const keyOf = ({ documentType, documentNumber }: ColombianDocument) => `${documentType} ${documentNumber}`;

/** What the portal says of a person, or undefined when it knows nobody with that document. */
export const readAffiliate = (document: ColombianDocument): Sheet | undefined => AFFILIATES[keyOf(document)];

/** Each authorization the portal lists for a person, newest first. */
export const readAuthorizations = (document: ColombianDocument): readonly AuthorizationSheet[] =>
  AUTHORIZATIONS[keyOf(document)] ?? [];
