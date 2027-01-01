import { WorkflowEntrypoint } from 'cloudflare:workers';
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';

import { createLabResult } from '#lib/observations/observations';
import type { CreateLabResult } from '#lib/observations/schemas';
import { readAffiliation } from '#lib/payer';

/** What a run starts from: ids, never the record itself. */
interface LabRequestParams {
  organizationId: string;
  serviceRequestId: string;
  patientId: string;
}

/**
 * Takes a request from the payer to the report. A run lasts as long as it takes: each step is retried until
 * it succeeds and never runs again after that, whatever is deployed or fails in between.
 */
export default class ProcessLabRequest extends WorkflowEntrypoint<Env, LabRequestParams> {
  override async run({ payload }: Readonly<WorkflowEvent<LabRequestParams>>, step: WorkflowStep) {
    const { organizationId, serviceRequestId, patientId } = payload;
    const records = () => this.env.HEALTH_RECORDS.getByName(organizationId);
    const coverage = await step.do(
      'ask the payer',
      { retries: { limit: 5, delay: '10 seconds', backoff: 'exponential' } },
      async () => {
        const patient = await records().patient(patientId);
        const affiliation = patient && (await readAffiliation(this.env, patient));
        // A step's answer is stored: keep what later steps read, and no more.
        return { status: affiliation?.status ?? 'not_found', payerName: affiliation?.payerName ?? 'nobody' };
      },
    );
    if (coverage.status !== 'active') {
      await step.do('revoke it', async () => {
        await records().moveRequest(serviceRequestId, 'revoked');
      });
      return { serviceRequestId, status: 'revoked' };
    }
    // Costs nothing while it waits.
    const received = await step.waitForEvent<Omit<CreateLabResult, 'serviceRequestId'>>(
      'wait for the laboratory',
      {
        type: 'lab-result',
        timeout: '30 days',
      },
    );
    await step.do('keep the result', async () => {
      const request = await records().moveRequest(serviceRequestId, 'completed');
      if (!request) {
        throw new Error('The request is gone.');
      }
      await records().save(createLabResult(request, received.payload));
    });
    await step.do('write the report', async () => {
      const { value, unit = '' } = received.payload;
      const report = `Request ${serviceRequestId}\nResult ${value} ${unit}\nCovered by ${coverage.payerName}\n`;
      await this.env.REPORTS.put(`${organizationId}/${serviceRequestId}.txt`, report);
    });
    await step.do('tell the team', async () => {
      await this.env.NOTIFICATIONS.send({ kind: 'report-ready', serviceRequestId });
    });
    return { serviceRequestId, status: 'completed' };
  }
}
