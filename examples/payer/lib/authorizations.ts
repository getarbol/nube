import { Authorization, AuthorizedService, payerMapping, Timestamp } from '@arbol-ai/nube';

import { day, instant, payer } from '#lib/answers';
import { searchPortal } from '#lib/portal';
import type { Document, PortalContext } from '#lib/portal';

/** Where it shows each field of a service, in a row of its authorization. */
const service = payerMapping(AuthorizedService, {
  serviceCode: 'CUPS',
  payerServiceCode: 'Código interno',
  serviceName: 'Servicio',
  quantity: { title: 'Cantidad', read: Number },
  details: { site: { title: 'Sede', description: 'Where the person receives the service.' } },
});
/** Where it shows each field of an authorization. */
export const authorization = payerMapping(Authorization, {
  id: 'Número',
  authorizationNumber: 'Número',
  status: 'Estado',
  issuedOn: { title: 'Fecha de emisión', read: day },
  // What the contract says of each service. Each row is read with the same table.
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

/** What the payer authorized for a person, newest first: an article for each, with a row for each service. */
export const readAuthorizations = async (context: PortalContext, document: Document) => {
  const articles = await searchPortal(context, '/autorizaciones', document);
  return articles.map(([sheet = {}, ...rows]) =>
    authorization.read(sheet, {
      ...payer(),
      // A code is of the country's list only when the portal shows it as one.
      services: rows.map((row) => service.read(row, 'CUPS' in row ? { serviceCodeSystem: 'cups' } : {})),
    }),
  );
};
