/** What one message says: which order and what happened to it, never its content. */
export interface Notification {
  kind: 'shipped';
  organizationId: string;
  orderId: string;
}

/** Sends one email for each message. A message that throws is delivered again, alone, a minute later. */
const notify: ExportedHandlerQueueHandler<Env, Notification> = async (batch, env) => {
  for (const message of batch.messages) {
    const { kind, orderId } = message.body;
    try {
      await env.EMAIL.send({
        from: 'orders@example.com',
        to: 'warehouse@example.com',
        subject: `Order ${kind}`,
        text: `Order ${orderId} is ${kind}.`,
      });
      message.ack();
    } catch (error) {
      console.error(error);
      message.retry({ delaySeconds: 60 });
    }
  }
};

export default notify;
