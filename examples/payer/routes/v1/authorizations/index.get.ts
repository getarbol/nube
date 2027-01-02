import { Authorization, defineHandler, List, ListQuery, sliceList } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { authorization, readAuthorizations } from '#lib/authorizations';
import { Document, PORTAL_ERRORS } from '#lib/portal';

/** GET /api/v1/authorizations, also the MCP tool list_authorizations. */
export default defineHandler({
  description: 'List what the payer authorized for a person, newest first.',
  permissions: [Scope.AUTHORIZATIONS_READ],
  mcp: true,
  input: ListQuery(Authorization.properties.id, Document),
  output: List(authorization.schema, { $id: 'PayerAuthorizationList' }),
  errors: PORTAL_ERRORS,
  handler: async ({ input, ...context }) => sliceList(await readAuthorizations(context, input), input),
});
