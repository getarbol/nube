import { countByStatus } from '#lib/orders';

/** Every night at 7:00 UTC. */
export const cron = '0 7 * * *';

/** Keeps in KV how many orders each organization has in each status, for a page that reads it in milliseconds. */
const summarize: ExportedHandlerScheduledHandler<Env> = async (_controller, env) => {
  const { keys } = await env.SUMMARIES.list({ prefix: 'organizations/' });
  await Promise.all(
    keys.map(async ({ name }) => {
      const organizationId = name.slice('organizations/'.length);
      const orders = await env.ORDER_BOOK.getByName(organizationId).all();
      await env.SUMMARIES.put(`summaries/${organizationId}`, JSON.stringify(countByStatus(orders)));
    })
  );
};

export default summarize;
