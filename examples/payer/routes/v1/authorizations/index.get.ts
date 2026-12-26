import { Authorization, defineHandler, List, ListQuery, sliceList } from '@arbol-ai/nube';
import { ColombianDocument } from '@arbol-ai/nube/fhir';

import { Scope } from '#auth';
import { authorization, authorizedService, payer } from '#lib/answers';
import { readAuthorizations } from '#lib/portal';

/** GET /api/v1/authorizations, also the MCP tool list_authorizations. */
export default defineHandler({
  description: 'List what the payer authorized for a person, newest first.',
  permissions: [Scope.AUTHORIZATIONS_READ],
  mcp: 'list_authorizations',
  input: ListQuery(Authorization.properties.id, ColombianDocument.properties),
  output: List(authorization.schema),
  handler({ input }) {
    const found = readAuthorizations(input).map(({ sheet, services }) =>
      authorization.read(sheet, {
        ...payer(),
        services: services.map((service) => authorizedService.read(service, { serviceCodeSystem: 'cups' })),
      })
    );
    return sliceList(found, input);
  },
});
