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
/** What the service did wrong, and what to do instead. */
interface Fault {
  did: string;
  instead: string;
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
/** The fault of an answer that should have been another. */
const answered = (answer: Answer, instead: string): Fault => ({
  did: `answered ${describeAnswer(answer)}`,
  instead,
});

/** Each field of an answer that holds something, by its path, such as `patient.phone`. */
type Fields = readonly (readonly [path: string, held: unknown])[];
const fieldsIn = (held: unknown, path = ''): Fields =>
  typeof held === 'object' && held !== null
    ? Object.entries(held).flatMap(([name, inside]) => fieldsIn(inside, path ? `${path}.${name}` : name))
    : [[path, held]];
/** The path of each field that an answer names as blank: each object in it names its own. */
const blankIn = (fields: Fields): string[] =>
  fields.flatMap(([path, name]) => {
    const owner = /^(?<owner>.*)blankFields\.\d+$/v.exec(path)?.groups?.owner;
    return owner === undefined ? [] : [`${owner}${String(name)}`];
  });
/**
 * The path of each field that an answer names, as `blankFields` would. The word of the payer goes with the
 * code beside it, and what is under a title of the portal has another name when it is blank.
 */
const namedIn = (fields: Fields): string[] =>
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

/** The judge of a portal that fails: each answer is the error that says so, or another that is as true. */
const judgeFailure =
  (code: string, ...asTrue: readonly string[]) =>
  async ({ ask }: FailingService): Promise<Fault | undefined> => {
    const answers = await Promise.all([await ask()].flat().map(readAnswer));
    const wrong = answers.find(({ failure = '' }) => failure !== code && !asTrue.includes(failure));
    const instead = `Answer ${code}: a failure says what happened, and nothing of the person`;
    return answers.length === 0 ? { did: 'was asked nothing', instead } : wrong && answered(wrong, instead);
  };

/** What the portal does in a case, and who judges what the service did then. */
interface Experiment<Prepared> {
  /** What the portal did, for the sentence of a fault. */
  portal: string;
  /** What the portal is to show, which the case receives. */
  shows?: unknown;
  /** What the service did wrong, or nothing. */
  judge: (prepared: Prepared, cases: IntegrationCases) => Promise<Fault | undefined>;
}
const EXPERIMENTS: {
  readonly [Name in CaseName]: Experiment<Awaited<ReturnType<Exclude<IntegrationCases[Name], DoesNotApply>>>>;
} = {
  active: {
    portal: 'the portal said that the person is covered',
    judge: async ({ ask }) => {
      const answer = await readAnswer(ask());
      return answer.facts?.status === 'active' ? undefined : answered(answer, 'Answer "active"');
    },
  },
  inactive: {
    portal: 'the portal said that the person is not covered today',
    judge: async ({ ask }) => {
      const answer = await readAnswer(ask());
      return NOT_COVERED.has(answer.facts?.status)
        ? undefined
        : answered(answer, `Answer one of ${[...NOT_COVERED].join(', ')}`);
    },
  },
  notFound: {
    portal: 'the portal said that it knows nobody with the document',
    judge: async ({ ask }) => {
      const answer = await readAnswer(ask());
      if (!isNobody(answer)) {
        return answered(answer, 'Answer "not_found", or an empty list of authorizations');
      }
      return answer.facts?.patient === undefined
        ? undefined
        : { did: 'answered "not_found" with a person beside it', instead: 'Leave the person out' };
    },
  },
  unknownWord: {
    portal: `the portal said "${UNKNOWN_WORD}", which no payer says`,
    shows: UNKNOWN_WORD,
    judge: async ({ ask }) => {
      const answer = await readAnswer(ask());
      const instead = 'Answer "custom", with the word in payerStatus: the closest code is never chosen';
      if (answer.facts?.status !== 'custom') {
        return answered(answer, instead);
      }
      return answer.facts.payerStatus === UNKNOWN_WORD
        ? undefined
        : { did: 'answered "custom" without the word', instead };
    },
  },
  unknownField: {
    portal: `the portal showed one more field, "${UNKNOWN_FIELD.title}"`,
    shows: UNKNOWN_FIELD,
    judge: async ({ ask }) => {
      const answer = await readAnswer(ask());
      const instead = 'Answer it in customFields, under the title of the portal';
      if (!isFound(answer)) {
        return answered(answer, instead);
      }
      const { title, value } = UNKNOWN_FIELD;
      return fieldsIn(answer.facts).some(
        ([path, held]) => path.endsWith(`customFields.${title}`) && held === value,
      )
        ? undefined
        : { did: 'left it out without saying so', instead };
    },
  },
  blankFields: {
    portal: 'the portal left some fields blank',
    judge: async ({ ask }, { active }) => {
      const answer = await readAnswer(ask());
      const instead = 'Leave each one out, and name it in blankFields';
      if (!isFound(answer)) {
        return answered(answer, instead);
      }
      const fields = fieldsIn(answer.facts);
      const empty = fields.find(([, held]) => held === null || held === '' || held === '-');
      if (empty) {
        return { did: `answered ${JSON.stringify(empty[1])} in ${empty[0]}`, instead };
      }
      const blank = blankIn(fields);
      if (blank.length === 0) {
        return { did: 'named none of them', instead };
      }
      // What the same person has when nothing is blank.
      const whole = typeof active === 'function' ? await readAnswer((await active()).ask()) : answer;
      const named = new Set(namedIn(fields));
      const lost = namedIn(fieldsIn(whole.facts)).filter(
        (path) => !named.has(path) && !blank.some((name) => `${path}.`.startsWith(`${name}.`)),
      );
      return lost.length > 0 ? { did: `left out ${lost.join(', ')} without saying so`, instead } : undefined;
    },
  },
  severalResults: {
    portal: 'the portal listed several results',
    judge: async ({ ask }, { person }) => {
      const answer = await readAnswer(ask());
      const instead = 'Answer the one that has the document that was asked for, or AFFILIATION_UNRESOLVED';
      if (answer.failure === 'AFFILIATION_UNRESOLVED' || (isFound(answer) && isOfPerson(answer, person))) {
        return undefined;
      }
      return isFound(answer)
        ? { did: 'answered one that does not have the document that was asked for', instead }
        : answered(answer, instead);
    },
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
      return isFound(answer)
        ? undefined
        : answered(answer, 'Sign in again and answer, in this call or in the one after a SESSION_EXPIRED');
    },
  },
  passwordUnanswered: {
    portal: 'the portal received the password and its answer was lost',
    judge: async ({ ask, passwordsSent }) => {
      const first = await readAnswer(ask());
      const second = await readAnswer(ask());
      const sent = await passwordsSent();
      if (sent !== 1) {
        return {
          did: sent === 0 ? 'never sent it' : `sent it ${sent} times`,
          instead: 'Send it once: a wrong one that is repeated locks the account',
        };
      }
      if (first.failure !== 'SIGN_IN_OUTCOME_UNKNOWN') {
        return answered(first, 'Answer SIGN_IN_OUTCOME_UNKNOWN');
      }
      return ['LOGIN_COOLING_DOWN', 'SIGN_IN_OUTCOME_UNKNOWN'].includes(second.failure ?? '')
        ? undefined
        : answered(second, 'While it waits, answer LOGIN_COOLING_DOWN with the seconds that are left');
    },
  },
  twoOrganizations: {
    portal: 'the portal knows the person for one organization and not for the other',
    judge: async ({ ask, askAsAnother }) => {
      const [first, other, again] = [
        await readAnswer(ask()),
        await readAnswer(askAsAnother()),
        await readAnswer(ask()),
      ];
      const instead = 'Keep a cache, a session and whatever else under the organization that asked';
      const wrong = [first, again].find((answer) => !isFound(answer));
      if (wrong) {
        return { did: `answered the first ${describeAnswer(wrong)}`, instead };
      }
      if (isFound(other)) {
        return { did: 'gave the second what the portal says to the first', instead };
      }
      return isNobody(other) || other.failure === 'CONNECTION_NOT_FOUND'
        ? undefined
        : {
            did: `answered the second ${describeAnswer(other)}`,
            instead: 'Answer what its own account says',
          };
    },
  },
  bookingUnanswered: {
    portal: 'the portal took the booking and its answer was lost',
    judge: async ({ ask, bookingsSent }) => {
      const answer = await readAnswer(ask());
      const sent = await bookingsSent();
      if (sent !== 1) {
        return {
          did: sent === 0 ? 'never sent it' : `sent it ${sent} times`,
          instead: 'Send it once: nobody knows whether the first one was made',
        };
      }
      return answer.failure === 'OUTCOME_UNKNOWN' ? undefined : answered(answer, 'Answer OUTCOME_UNKNOWN');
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
      const instead = 'Book it once, and answer the others an error of your own, such as SLOT_TAKEN';
      return made === 1 && told === 1
        ? undefined
        : { did: `booked it ${made} times and answered ${told} bookings`, instead };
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
    const found = await judge(await declared(shows), cases);
    return found
      ? { name, said: 'failed', fault: `${portal}, and the service ${found.did}. ${found.instead}.` }
      : { name, said: 'passed' };
  } catch (error) {
    return { name, said: 'failed', fault: `its service threw ${String(error)}`, cause: error };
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
