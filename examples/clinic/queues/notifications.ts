/** What one message says: which request and what happened to it, never what the record holds. */
export interface Notification {
  kind: 'report-ready';
  serviceRequestId: string;
}

/** Sends one email for each message. A message that throws is delivered again, alone, a minute later. */
const notify: ExportedHandlerQueueHandler<Env, Notification> = async (batch, env) => {
  for (const message of batch.messages) {
    try {
      await env.EMAIL.send({
        from: 'records@example.com',
        to: 'nurses@example.com',
        subject: 'A report is ready',
        text: `The report of ${message.body.serviceRequestId} is ready.`,
      });
      message.ack();
    } catch (error) {
      console.error(error);
      message.retry({ delaySeconds: 60 });
    }
  }
};

export default notify;
