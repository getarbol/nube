import { defineMeter } from '@arbol-ai/nube/meter';

/**
 * What the clinic charges for. Usage goes to its own ledger here; a billing provider takes the same events by
 * HTTP.
 */
export default defineMeter({
  features: ['lab_requests'],
  async send(events, env) {
    const organizations = Map.groupBy(events, ({ subject }) => subject);
    await Promise.all(
      [...organizations].map(async ([organizationId, used]) => {
        await env.HEALTH_RECORDS.getByName(organizationId).countUsage(used);
      }),
    );
  },
});
