/** What the compiler says of the errors that a declaration throws, in a project that registers its catalog. */
import { defineHandler, t } from '../../src';

/** The seconds that are left go with an error that says to wait, and with no other. */
export const signIn = defineHandler({
  description: 'Sign in to a portal.',
  permissions: false,
  errors: ['LOGIN_COOLING_DOWN', 'NOTE_NOT_FOUND', 'VERSION_CONFLICT'],
  output: { signedIn: t.Boolean() },
  handler: ({ errors }) => {
    const waits = [
      errors.LOGIN_COOLING_DOWN(),
      errors.LOGIN_COOLING_DOWN({ retryAfter: 840 }),
      errors.RATE_LIMITED({ retryAfter: 12 }),
      // @ts-expect-error -- the seconds are a number.
      errors.LOGIN_COOLING_DOWN({ retryAfter: '840' }),
      // @ts-expect-error -- no such field: the wait is `retryAfter`.
      errors.LOGIN_COOLING_DOWN({ seconds: 840 }),
      // @ts-expect-error -- a caller that repeats it gets the same answer.
      errors.VERSION_CONFLICT({ retryAfter: 840 }),
      // @ts-expect-error -- the same of an error of the project.
      errors.NOTE_NOT_FOUND({ retryAfter: 840 }),
    ];
    if (waits.length > 0) {
      // @ts-expect-error -- the route does not list it.
      throw errors.SESSION_EXPIRED();
    }
    return { signedIn: true };
  },
});
