/**
 * A project's Workflow classes as the Worker exports them: each run and each of its steps has a span named after
 * it, and a step that fails is logged with its stack, since Workflows retries it without a word. What a class does
 * stays Cloudflare's: Nube changes neither its steps nor their answers.
 */
import type { WorkflowEntrypoint, WorkflowEvent, WorkflowStep } from 'cloudflare:workers';

import { inSpan, logFailure, showFinished } from '../core/observability/telemetry';
import { nameInvocation } from './tracing';

/** The constructor of a Workflow class, over any bindings. */
type WorkflowClass = new (ctx: ExecutionContext, env: never) => WorkflowEntrypoint;
/** What a step runs, once for each attempt. */
type StepWork = (context: unknown) => Promise<unknown>;

/** One step's work, in a span named after the step, whose failure is logged before Workflows retries it. */
const observedWork =
  (workflow: string, step: string, work: StepWork): StepWork =>
  async (context) => {
    const startedAt = performance.now();
    let ended = 'failed';
    try {
      const answer = await inSpan(`step ${step}`, () => work(context), { 'workflow.name': workflow });
      ended = 'ok';
      return answer;
    } catch (error) {
      logFailure('nube.workflow.step_failed', { surface: `workflow ${workflow}`, step }, error);
      throw error;
    } finally {
      showFinished(`workflow ${workflow} › ${step}`, ended, startedAt);
    }
  };

/** The steps of a run, `step.do` with its work observed and every other method Cloudflare's own. */
const observedSteps = (workflow: string, steps: WorkflowStep): WorkflowStep => {
  const observed = new Proxy(steps, {
    get(target, method) {
      if (method === 'do') {
        return (name: string, ...rest: unknown[]) => {
          const work = rest.findIndex((argument) => typeof argument === 'function');
          const given = rest.map((argument, index) =>
            index === work ? observedWork(workflow, name, argument as StepWork) : argument
          );
          const answer = (target.do as (step: string, ...args: unknown[]) => Promise<unknown>)(
            name,
            ...given
          );
          return answer;
        };
      }
      // A step's methods are remote: calling one through its owner is what reaches Workflows.
      return (...given: unknown[]) => {
        const remote = target as unknown as Record<PropertyKey, (...args: unknown[]) => unknown>;
        return remote[method]?.(...given);
      };
    },
  });
  return observed;
};

/** The class a Worker exports for a Workflow module: its own, with its runs and steps observed. */
export const observedWorkflow = <C extends WorkflowClass>(workflow: string, Module: C): C => {
  // A mixin's constructor takes any arguments, as TypeScript asks of one.
  const Base = Module as unknown as new (...given: never[]) => WorkflowEntrypoint;
  const Observed = class extends Base {
    override async run(event: Readonly<WorkflowEvent<unknown>>, step: WorkflowStep): Promise<unknown> {
      nameInvocation(`workflow ${workflow}`, {
        'workflow.name': workflow,
        'workflow.instance_id': event.instanceId,
      });
      return await super.run(event, observedSteps(workflow, step));
    }
  };
  return Observed as unknown as C;
};
