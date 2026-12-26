import { defineTool, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { ServiceRequestId } from '#lib/records';

/** The MCP tool explain_lab_request, which only agents call: Workers AI writes the sentence. */
export default defineTool({
  description: 'Say in a sentence where a test is, for the person who waits for it.',
  effect: 'read',
  permissions: [Scope.SERVICE_REQUESTS_READ],
  input: { serviceRequestId: ServiceRequestId.schema },
  output: { sentence: t.String({ description: 'A sentence for the person.' }) },
  errors: ['SERVICE_REQUEST_NOT_FOUND'],
  async handler({ input, env, auth, errors }) {
    const records = env.HEALTH_RECORDS.getByName(auth.organizationId);
    const request = await records.request(input.serviceRequestId);
    if (!request) {
      throw errors.SERVICE_REQUEST_NOT_FOUND();
    }
    const answer = await env.AI.run('@cf/zai-org/glm-4.7-flash', {
      messages: [
        { role: 'system', content: 'Write one friendly sentence. State only what you are given.' },
        // The test and where it is, and never whose it is.
        { role: 'user', content: JSON.stringify({ test: request.code?.text, status: request.status }) },
      ],
    });
    return { sentence: answer.choices[0]?.message.content ?? '' };
  },
});
