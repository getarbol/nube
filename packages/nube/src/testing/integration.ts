/**
 * The tests that every integration with a payer shares. The project prepares its service over a portal that
 * does what each case says, and Nube asks it and judges the answer: so all of them are asked the same.
 */
import { isRecord } from '../core/internal/checks';
import { readDocument } from '../core/schemas/documents';
import type { DocumentType } from '../core/schemas/documents';
import { AffiliationStatus } from '../core/schemas/payer-codes';

/** Asks the service once, as its Worker is asked. Each call is a request of its own. */
type Ask = () => Response | Promise<Response>;

/** The service of one case, which keeps nothing of another, over a portal that does what the case says. */
interface PreparedService {
  /** Asks for what the portal says of `person`: the affiliation, or the list of authorizations. */
  ask: Ask;
}
/** The same, over a portal that fails. */
interface FailingService {
  /** Asks each operation that reads the portal: one answer, or one for each. */
  ask: () => Response | readonly Response[] | Promise<Response | readonly Response[]>;
}
/** The same, which signs in to the portal. */
interface SigningService extends PreparedService {
  /** How many times the portal received the password. */
  passwordsSent: () => number | Promise<number>;
}
/** The same, for two organizations, each with its own account of the portal. */
interface SharedService extends PreparedService {
  /** Asks for the same person, for the other organization. */
  askAsAnother: Ask;
}
/** A service that books, over a portal whose answer is lost. */
interface UnansweredBooking {
  /** Books once. */
  ask: Ask;
  /** How many bookings the portal received. */
  bookingsSent: () => number | Promise<number>;
}
/** A service that books, asked for one slot by everybody. */
interface SlotBooking {
  /** Books the slot. */
  ask: Ask;
  /** How many bookings of the slot the portal made. */
  bookingsMade: () => number | Promise<number>;
}
/** A field that the portal shows and that the service does not know. */
interface ShownField {
  /** How the portal titles it, which is its name in `customFields`. */
  title: string;
  /** What it says, which the service answers as it is. */
  value: string;
}
/** A case that does not apply. */
interface DoesNotApply {
  /** Why, in a sentence that the output shows: `The portal asks for no login.` */
  doesNotApply: string;
}

/** What prepares the service of a case, or why the case does not apply. */
type Case<Prepared, Given extends readonly unknown[] = []> =
  | ((...given: Given) => Prepared | Promise<Prepared>)
  | DoesNotApply;

/** What the portal of an integration does in each case. Every person and number in them is invented. */
export interface IntegrationCases {
  /** The invented person that every case asks for. */
  person: {
    /** The type of their document. */
    documentType: DocumentType;
    /** Its number. */
    documentNumber: string;
  };
  /** The portal says that the person is covered today. The service answers `active`. */
  active: Case<PreparedService>;
  /** The portal knows the person and does not cover them today. The service says why: `inactive`, `withdrawn`… */
  inactive: Case<PreparedService>;
  /** The portal says that it knows nobody with the document. Answered as `not_found`, or as an empty list. */
  notFound: Case<PreparedService>;
  /** The portal shows this word as the status. The service answers `custom`, with the word beside it. */
  unknownWord: Case<PreparedService, [word: string]>;
  /** The portal shows this field besides the others. The service answers it in `customFields`. */
  unknownField: Case<PreparedService, [field: ShownField]>;
  /** The portal shows the person of `active` with some fields blank, which the service names in `blankFields`. */
  blankFields: Case<PreparedService>;
  /**
   * The portal lists several results, such as two people who have the number with another type. The service
   * answers that of `person`, or `AFFILIATION_UNRESOLVED`.
   */
  severalResults: Case<PreparedService>;
  /** The portal does not answer. So does the service: `UPSTREAM_UNAVAILABLE` or `UPSTREAM_TIMEOUT`. */
  portalDown: Case<FailingService>;
  /**
   * The portal refuses the user or the password. The service answers `CREDENTIALS_REJECTED`, or
   * `LOGIN_FORM_RETURNED` when the portal shows its form again and does not say why.
   */
  credentialsRefused: Case<FailingService>;
  /**
   * The portal shows a page that the service cannot read. It answers `PROVIDER_PROTOCOL_CHANGED`, or
   * `AFFILIATION_UNRESOLVED` or `AUTHORIZATIONS_UNRESOLVED` when it cannot be sure of what it read. A call of
   * `createFetch` that nobody catches says `UPSTREAM_UNAVAILABLE`, which is as true.
   */
  pageChanged: Case<FailingService>;
  /**
   * The portal forgot the session that the service keeps. The service signs in again and answers, in that
   * call or, after a `SESSION_EXPIRED`, in the next one.
   */
  sessionExpired: Case<PreparedService>;
  /**
   * The portal receives the password and its answer is lost. The service answers `SIGN_IN_OUTCOME_UNKNOWN`,
   * and does not send the password again while it waits.
   */
  passwordUnanswered: Case<SigningService>;
  /** The portal knows the person in the account of one organization, and nobody in that of the other. */
  twoOrganizations: Case<SharedService>;
  /**
   * The portal takes the booking and its answer is lost. The service answers `OUTCOME_UNKNOWN`, and sends no
   * other.
   */
  bookingUnanswered: Case<UnansweredBooking>;
  /** One slot is asked for three times, two of them at once. The portal books it once. */
  sameSlot: Case<SlotBooking>;
}

/** The name of a case. */
type CaseName = Exclude<keyof IntegrationCases, 'person'>;

/** What became of each case: `passed`, or `does not apply` and why. */
export type IntegrationReport = Readonly<Record<CaseName, string>>;

/** A word that no payer says, with one inside that they do: whoever looks for a part of it chooses a code. */
const UNKNOWN_WORD = 'PREACTIVO EN REVISIÓN';
/** A field that no payer shows. */
const UNKNOWN_FIELD = { title: 'Campo de prueba', value: 'VALOR DE PRUEBA' };
/** The statuses of a person whom the payer knows and does not cover today. */
const NOT_COVERED = new Set<unknown>(
  AffiliationStatus.enum.filter(
    (status) => !['active', 'job_protected', 'not_found', 'custom', 'not_reported'].includes(status),
  ),
);

/** The fields of an answer. */
type Facts = Readonly<Record<string, unknown>>;
/** What the service answered, read once. */
interface Answer {
  /** Its HTTP status. */
  status: number;
  /** The code of a failure. */
  failure: string | undefined;
  /** What it says: the affiliation, or the first authorization of a list. Undefined for an empty list. */
  facts: Facts | undefined;
}

/** Asks once and reads the answer. */
const readAnswer = async (asked: Response | Promise<Response>): Promise<Answer> => {
  const response = await asked;
  const json: unknown = await response.json().catch(() => undefined);
  const body = isRecord(json) ? json : {};
  const list = body.object === 'list' && Array.isArray(body.data) ? (body.data as Facts[]) : undefined;
  return {
    status: response.status,
    failure: response.ok || typeof body.code !== 'string' ? undefined : body.code,
    facts: list ? list[0] : body,
  };
};
/** Whether it says that the portal knows nobody: an affiliation that is `not_found`, or an empty list. */
const isNobody = ({ status, facts }: Answer): boolean =>
  status < 300 && (facts === undefined || facts.status === 'not_found');
/** Whether it says something of a person. */
const isFound = (answer: Answer): boolean => answer.status < 300 && !isNobody(answer);

/** An answer in a few words, which say nothing of a person. */
const describeAnswer = ({ status, failure, facts }: Answer): string => {
  if (status >= 400) {
    return `${failure ?? 'a failure with no code'} (${status})`;
  }
  if (!facts) {
    return 'an empty list';
  }
  return typeof facts.status === 'string' ? `"${facts.status}"` : `a ${status} with no status`;
};
/** What a service did wrong, and what to do instead. */
class FaultError extends Error {
  override readonly name = 'FaultError';
}
/** Ends a case whose service did wrong. `did` says what, or is the answer that should have been another. */
const blame = (isWrong: boolean, did: string | Answer, instead: string): void => {
  if (isWrong) {
    throw new FaultError(`${typeof did === 'string' ? did : `answered ${describeAnswer(did)}`}. ${instead}.`);
  }
};

/** Each field of an answer that holds something, by its path, such as `patient.phone`. */
type Fields = readonly (readonly [path: string, held: unknown])[];
const listFields = (held: unknown, path = ''): Fields =>
  typeof held === 'object' && held !== null
    ? Object.entries(held).flatMap(([name, inside]) => listFields(inside, path ? `${path}.${name}` : name))
    : [[path, held]];
/** The path of each field that an answer names as blank: each object in it names its own. */
const listBlankFields = (fields: Fields): string[] =>
  fields.flatMap(([path, name]) => {
    const owner = /^(?<owner>.*)blankFields\.\d+$/v.exec(path)?.groups?.owner;
    return owner === undefined ? [] : [`${owner}${String(name)}`];
  });
/**
 * The path of each field that an answer names, as `blankFields` would. The word of the payer goes with the
 * code beside it, and what is under a title of the portal has another name when it is blank.
 */
const listNamedFields = (fields: Fields): string[] =>
  fields
    .map(([path]) => path)
    .filter((path) => !/(?:^|\.)(?:payer[A-Z]|customFields\.|blankFields\.)/v.test(path));

/** Whether an affiliation names the document of its person, and it is that of `person`. */
const isOfPerson = ({ facts }: Answer, person: IntegrationCases['person']): boolean => {
  const asked = readDocument(person);
  const shown = isRecord(facts?.patient)
    ? readDocument(facts.patient as unknown as IntegrationCases['person'])
    : undefined;
  return (
    shown !== undefined &&
    shown.documentType === asked?.documentType &&
    shown.documentNumber === asked.documentNumber
  );
};

/** What the portal does in a case, and who judges what the service did then. */
interface Experiment<Prepared> {
  /** What the portal did, for the sentence of a fault. */
  portal: string;
  /** What the portal is to show, which the case receives. */
  shows?: unknown;
  /** Throws a `FaultError` when the service did wrong. */
  judge: (prepared: Prepared, cases: IntegrationCases) => Promise<void>;
}
/** Judges the answer of a service that is asked once. */
const judgeAnswer =
  (
    judge: (answer: Answer, cases: IntegrationCases) => void | Promise<void>,
  ): Experiment<PreparedService>['judge'] =>
  async ({ ask }, cases) =>
    await judge(await readAnswer(ask()), cases);
/** Judges a service whose portal fails: each answer is the error that says so, or another that is as true. */
const judgeFailure =
  (code: string, ...asTrue: readonly string[]): Experiment<FailingService>['judge'] =>
  async ({ ask }) => {
    const answers = await Promise.all([await ask()].flat().map(readAnswer));
    const instead = `Answer ${code}: a failure says what happened, and nothing of the person`;
    blame(answers.length === 0, 'was asked nothing', instead);
    for (const answer of answers) {
      blame(![code, ...asTrue].includes(answer.failure ?? ''), answer, instead);
    }
  };
/** Blames a service that sent the portal what it is to receive once another number of times. */
const blameResent = (sent: number, instead: string): void =>
  blame(sent !== 1, sent === 0 ? 'never sent it' : `sent it ${sent} times`, `Send it once: ${instead}`);

const EXPERIMENTS: {
  readonly [Name in CaseName]: Experiment<Awaited<ReturnType<Exclude<IntegrationCases[Name], DoesNotApply>>>>;
} = {
  active: {
    portal: 'the portal said that the person is covered',
    judge: judgeAnswer((answer) => blame(answer.facts?.status !== 'active', answer, 'Answer "active"')),
  },
  inactive: {
    portal: 'the portal said that the person is not covered today',
    judge: judgeAnswer((answer) =>
      blame(!NOT_COVERED.has(answer.facts?.status), answer, `Answer one of ${[...NOT_COVERED].join(', ')}`),
    ),
  },
  notFound: {
    portal: 'the portal said that it knows nobody with the document',
    judge: judgeAnswer((answer) => {
      blame(!isNobody(answer), answer, 'Answer "not_found", or an empty list of authorizations');
      blame(
        answer.facts?.patient !== undefined,
        'answered "not_found" with a person beside it',
        'Leave the person out',
      );
    }),
  },
  unknownWord: {
    portal: `the portal said "${UNKNOWN_WORD}", which no payer says`,
    shows: UNKNOWN_WORD,
    judge: judgeAnswer((answer) => {
      const instead = 'Answer "custom", with the word in payerStatus: the closest code is never chosen';
      blame(answer.facts?.status !== 'custom', answer, instead);
      blame(answer.facts?.payerStatus !== UNKNOWN_WORD, 'answered "custom" without the word', instead);
    }),
  },
  unknownField: {
    portal: `the portal showed one more field, "${UNKNOWN_FIELD.title}"`,
    shows: UNKNOWN_FIELD,
    judge: judgeAnswer((answer) => {
      const instead = 'Answer it in customFields, under the title of the portal';
      blame(!isFound(answer), answer, instead);
      const { title, value } = UNKNOWN_FIELD;
      const isShown = listFields(answer.facts).some(
        ([path, held]) => path.endsWith(`customFields.${title}`) && held === value,
      );
      blame(!isShown, 'left it out without saying so', instead);
    }),
  },
  blankFields: {
    portal: 'the portal left some fields blank',
    judge: judgeAnswer(async (answer, { active }) => {
      const instead = 'Leave each one out, and name it in blankFields';
      blame(!isFound(answer), answer, instead);
      const fields = listFields(answer.facts);
      for (const [path, held] of fields) {
        const isEmpty = held === null || held === '' || held === '-';
        blame(isEmpty, `answered ${JSON.stringify(held)} in ${path}`, instead);
      }
      const blank = listBlankFields(fields);
      blame(blank.length === 0, 'named none of them', instead);
      // What the same person has when nothing is blank.
      const whole = typeof active === 'function' ? await readAnswer((await active()).ask()) : answer;
      const named = new Set(listNamedFields(fields));
      const lost = listNamedFields(listFields(whole.facts)).filter(
        (path) => !named.has(path) && !blank.some((name) => `${path}.`.startsWith(`${name}.`)),
      );
      blame(lost.length > 0, `left out ${lost.join(', ')} without saying so`, instead);
    }),
  },
  severalResults: {
    portal: 'the portal listed several results',
    judge: judgeAnswer((answer, { person }) => {
      const instead = 'Answer the one that has the document that was asked for, or AFFILIATION_UNRESOLVED';
      if (answer.failure !== 'AFFILIATION_UNRESOLVED') {
        blame(!isFound(answer), answer, instead);
        const isOther = !isOfPerson(answer, person);
        blame(isOther, 'answered one that does not have the document that was asked for', instead);
      }
    }),
  },
  portalDown: {
    portal: 'the portal did not answer',
    judge: judgeFailure('UPSTREAM_UNAVAILABLE', 'UPSTREAM_TIMEOUT'),
  },
  credentialsRefused: {
    portal: 'the portal refused the login',
    judge: judgeFailure('CREDENTIALS_REJECTED', 'LOGIN_FORM_RETURNED'),
  },
  pageChanged: {
    portal: 'the portal showed a page that the service cannot read',
    judge: judgeFailure(
      'PROVIDER_PROTOCOL_CHANGED',
      'AFFILIATION_UNRESOLVED',
      'AUTHORIZATIONS_UNRESOLVED',
      'UPSTREAM_UNAVAILABLE',
    ),
  },
  sessionExpired: {
    portal: 'the portal had forgotten the session',
    judge: async ({ ask }) => {
      const first = await readAnswer(ask());
      const answer = first.failure === 'SESSION_EXPIRED' ? await readAnswer(ask()) : first;
      blame(
        !isFound(answer),
        answer,
        'Sign in again and answer, in this call or in the one after a SESSION_EXPIRED',
      );
    },
  },
  passwordUnanswered: {
    portal: 'the portal received the password and its answer was lost',
    judge: async ({ ask, passwordsSent }) => {
      const first = await readAnswer(ask());
      const second = await readAnswer(ask());
      blameResent(await passwordsSent(), 'a wrong one that is repeated locks the account');
      blame(first.failure !== 'SIGN_IN_OUTCOME_UNKNOWN', first, 'Answer SIGN_IN_OUTCOME_UNKNOWN');
      blame(
        !['LOGIN_COOLING_DOWN', 'SIGN_IN_OUTCOME_UNKNOWN'].includes(second.failure ?? ''),
        second,
        'While it waits, answer LOGIN_COOLING_DOWN with the seconds that are left',
      );
    },
  },
  twoOrganizations: {
    portal: 'the portal knows the person for one organization and not for the other',
    judge: async ({ ask, askAsAnother }) => {
      const first = await readAnswer(ask());
      const other = await readAnswer(askAsAnother());
      const again = await readAnswer(ask());
      const instead = 'Keep a cache, a session and whatever else under the organization that asked';
      for (const answer of [first, again]) {
        blame(!isFound(answer), `answered the first ${describeAnswer(answer)}`, instead);
      }
      blame(isFound(other), 'gave the second what the portal says to the first', instead);
      blame(
        !isNobody(other) && other.failure !== 'CONNECTION_NOT_FOUND',
        `answered the second ${describeAnswer(other)}`,
        'Answer what its own account says',
      );
    },
  },
  bookingUnanswered: {
    portal: 'the portal took the booking and its answer was lost',
    judge: async ({ ask, bookingsSent }) => {
      const answer = await readAnswer(ask());
      blameResent(await bookingsSent(), 'nobody knows whether the first one was made');
      blame(answer.failure !== 'OUTCOME_UNKNOWN', answer, 'Answer OUTCOME_UNKNOWN');
    },
  },
  sameSlot: {
    portal: 'one slot was asked for three times, two of them at once',
    judge: async ({ ask, bookingsMade }) => {
      const together = await Promise.all([readAnswer(ask()), readAnswer(ask())]);
      const booked = [...together, await readAnswer(ask())].filter(({ status }) => status < 300);
      const made = await bookingsMade();
      // Whoever repeats a booking may be given the same one again.
      const told = new Set(booked.map(({ facts }) => facts?.id)).size;
      blame(
        made !== 1 || told !== 1,
        `booked it ${made} times and answered ${told} bookings`,
        'Book it once, and answer the others an error of your own, such as SLOT_TAKEN',
      );
    },
  },
};

/** What a case came to: what the output says of it and, when it failed, why and what was thrown. */
interface Outcome {
  name: CaseName;
  said: string;
  fault?: string;
  cause?: unknown;
}

/** Runs one case. */
const runCase = async (name: CaseName, cases: IntegrationCases): Promise<Outcome> => {
  const declared = (cases as Partial<IntegrationCases>)[name] as Case<unknown, unknown[]> | undefined;
  const { portal, shows, judge } = EXPERIMENTS[name] as Experiment<unknown>;
  if (typeof declared !== 'function') {
    const reason = declared?.doesNotApply.trim();
    const fault = `it is not declared. Prepare its service, or say why it does not apply: { doesNotApply: 'The portal asks for no login.' }.`;
    return reason ? { name, said: `does not apply: ${reason}` } : { name, said: 'failed', fault };
  }
  try {
    await judge(await declared(shows), cases);
    return { name, said: 'passed' };
  } catch (error) {
    return error instanceof FaultError
      ? { name, said: 'failed', fault: `${portal}, and the service ${error.message}` }
      : { name, said: 'failed', fault: `its service threw ${String(error)}`, cause: error };
  }
};

/**
 * Checks that an integration with a payer answers as all of them do: a portal that fails is an error and
 * never a person without affiliation, a word nobody knows is never `active`, a password or a booking is never
 * sent twice, and no organization receives what belongs to another. Every case is declared, with why when it
 * does not apply, and the output says what became of each. It throws what every case found, at once.
 *
 * @example
 *   await verifyIntegration({
 *     person: { documentType: 'CC', documentNumber: '1020304050' },
 *     active: () => openService({ '/people': shows(ana) }),
 *     inactive: () => openService({ '/people': shows({ ...ana, Estado: 'RETIRADO' }) }),
 *     notFound: () => openService({ '/people': shows() }),
 *     unknownWord: (word) => openService({ '/people': shows({ ...ana, Estado: word }) }),
 *     unknownField: ({ title, value }) => openService({ '/people': shows({ ...ana, [title]: value }) }),
 *     blankFields: () => openService({ '/people': shows({ ...ana, Teléfono: '' }) }),
 *     severalResults: { doesNotApply: 'The portal finds one person by document.' },
 *     portalDown: () => openService({ '/people': refuses(503) }),
 *     credentialsRefused: () => openService({ '/login': refuses(401) }),
 *     pageChanged: () => openService({ '/people': () => new Response('<h1>Nuevo portal</h1>') }),
 *     sessionExpired: () => openService({ '/people': refuses(401, shows(ana)) }),
 *     passwordUnanswered: () => openService({ '/login': loses }),
 *     twoOrganizations: { doesNotApply: 'One clinic has the only key, and nothing is kept.' },
 *     bookingUnanswered: { doesNotApply: 'It reads, and never books.' },
 *     sameSlot: { doesNotApply: 'It reads, and never books.' },
 *   });
 *
 * @see [docs/guides/provider-integrations.md](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md)
 */
export const verifyIntegration = async (cases: IntegrationCases): Promise<IntegrationReport> => {
  const outcomes: Outcome[] = [];
  // One after another: each stands in for the same network.
  for (const name of Object.keys(EXPERIMENTS) as CaseName[]) {
    outcomes.push(await runCase(name, cases));
  }
  const width = Math.max(...outcomes.map(({ name }) => name.length));
  console.info(outcomes.map(({ name, said }) => `${name.padEnd(width)}  ${said}`).join('\n'));
  const failed = outcomes.filter(({ fault }) => fault);
  if (failed.length > 0) {
    const { cause } = failed.find((outcome) => outcome.cause) ?? {};
    throw new Error(
      [
        'The service does not answer as every integration does:',
        ...failed.map(({ name, fault }) => `- ${name}: ${fault}`),
        'The guide of integrations covers this under "The tests that every integration shares".',
      ].join('\n'),
      { cause },
    );
  }
  return Object.fromEntries(outcomes.map(({ name, said }) => [name, said])) as IntegrationReport;
};
