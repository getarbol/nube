/**
 * What a handler asked or told of access, and whether it waited for the answer. A promise is always true, so
 * `if (!access.check(…))` refuses nobody, and the compiler says nothing of it: a call that answers with something of its
 * access never awaited fails instead.
 */
import { ProjectError } from '../internal/checks';
import type { AccessCheck } from './access-check';

/**
 * The answer to one question, which says when somebody waits for it. It is no native promise: `await` and a Worker's
 * `waitUntil` read `then` of any other object that has one, and take a native one without reading anything of it.
 */
const observed = (answer: Promise<unknown>, onAwaited: () => void): Promise<unknown> => {
  const method = <Name extends 'then' | 'catch' | 'finally'>(name: Name): Promise<unknown>[Name] => {
    onAwaited();
    return answer[name].bind(answer) as Promise<unknown>[Name];
  };
  return {
    // oxlint-disable-next-line unicorn/no-thenable -- it is a promise, and this is how it knows that somebody awaits it.
    get then() {
      return method('then');
    },
    get catch() {
      return method('catch');
    },
    get finally() {
      return method('finally');
    },
    [Symbol.toStringTag]: 'Promise',
  };
};

/** How a call reads in the source, without the ids it was given: `access.check('edit', 'project', …)`. */
const writtenAs = (verb: string, asked: readonly unknown[]): string => {
  const names = asked.slice(0, verb === 'check' || verb === 'list' ? 2 : 1);
  return `access.${verb}(${names.map((name) => `'${String(name)}'`).join(', ')}, …)`;
};

/** The access one call of an operation is given, and the refusal of a call that did not wait for all it asked. */
export const awaitedAccess = (access: AccessCheck): { access: AccessCheck; refuseUnawaited: () => void } => {
  const unawaited = new Set<ProjectError>();
  const verbs = Object.entries(access).map(([verb, ask]) => {
    const asking = (...asked: unknown[]) => {
      const call = writtenAs(verb, asked);
      // Made here, so that its stack names the line to correct.
      const mistake = new ProjectError(
        `${call} was never awaited, so its answer decided nothing. Write await before it.`
      );
      unawaited.add(mistake);
      const answer = (ask as (...given: unknown[]) => Promise<unknown>)(...asked);
      return observed(answer, () => unawaited.delete(mistake));
    };
    return [verb, asking];
  });
  return {
    access: Object.fromEntries(verbs) as AccessCheck,
    refuseUnawaited() {
      const [mistake] = unawaited;
      if (mistake) {
        throw mistake;
      }
    },
  };
};
