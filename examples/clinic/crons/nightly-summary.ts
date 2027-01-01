import { countByStatus } from '#lib/service-requests/service-requests';

/** Every night at 7:00 UTC. */
export const cron = '0 7 * * *';

/**
 * Keeps in KV how many requests each organization has in each status, for a page that reads it in
 * milliseconds.
 */
const summarize: ExportedHandlerScheduledHandler<Env> = async (_controller, env) => {
  const { keys } = await env.SUMMARIES.list({ prefix: 'organizations/' });
  await Promise.all(
    keys.map(async ({ name }) => {
      const organizationId = name.slice('organizations/'.length);
      const requests = await env.HEALTH_RECORDS.getByName(organizationId).requests();
      await env.SUMMARIES.put(`summaries/${organizationId}`, JSON.stringify(countByStatus(requests)));
    }),
  );
};

export default summarize;
